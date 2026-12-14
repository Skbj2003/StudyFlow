import type { CloudProviderId } from '@/types/domain';

export {
  buildBackupBundle,
  computeSha256Hex,
  validateAndParseBackupBundle,
} from '@/services/backup/checksumValidator';
export { exportSessionsToCsv } from '@/services/backup/csvExporter';

export interface RemoteBackupFileMeta {
  remoteFileId: string;
  fileName: string;
  createdAt: string;
  sizeBytes: number;
}

export interface CloudAccountProfile {
  provider: CloudProviderId;
  email: string;
  displayName: string;
}

export interface CloudBackupProvider {
  readonly id: CloudProviderId;
  readonly displayName: string;
  isAuthenticated(): boolean;
  connectWithToken(accessToken: string): Promise<CloudAccountProfile>;
  startOAuthFlow(clientId: string): Promise<CloudAccountProfile>;
  disconnect(): Promise<void>;
  uploadBackup(fileName: string, jsonContent: string): Promise<RemoteBackupFileMeta>;
  listBackups(): Promise<RemoteBackupFileMeta[]>;
  downloadBackup(remoteFileId: string): Promise<string>;
}

const GDRIVE_TOKEN_KEY = 'studyflow_gdrive_token';

export class GoogleDriveBackupProvider implements CloudBackupProvider {
  public readonly id = 'google_drive' as const;
  public readonly displayName = 'Google Drive';
  private accessToken: string | null = null;

  constructor() {
    if (typeof localStorage !== 'undefined') {
      this.accessToken = localStorage.getItem(GDRIVE_TOKEN_KEY);
    }
  }

  isAuthenticated(): boolean {
    return Boolean(this.accessToken);
  }

  private setToken(token: string | null): void {
    this.accessToken = token;
    if (typeof localStorage !== 'undefined') {
      if (token) {
        localStorage.setItem(GDRIVE_TOKEN_KEY, token);
      } else {
        localStorage.removeItem(GDRIVE_TOKEN_KEY);
      }
    }
  }

  async connectWithToken(accessToken: string): Promise<CloudAccountProfile> {
    const trimmed = accessToken.trim();
    if (!trimmed) {
      throw new Error('Access token cannot be empty.');
    }

    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${trimmed}` },
    });

    if (!res.ok) {
      throw new Error(
        res.status === 401
          ? 'Google authentication failed: token is invalid or expired.'
          : `Failed verifying Google account (HTTP ${res.status}).`
      );
    }

    const info = (await res.json()) as { email?: string; name?: string };
    this.setToken(trimmed);
    return {
      provider: 'google_drive',
      email: info.email ?? 'connected-google-user',
      displayName: info.name ?? info.email ?? 'Google User',
    };
  }

  async startOAuthFlow(clientId: string): Promise<CloudAccountProfile> {
    const trimmedClientId = clientId.trim();
    if (!trimmedClientId) {
      throw new Error('Enter your Google OAuth Client ID first, or connect with an OAuth access token.');
    }
    if (typeof window === 'undefined') {
      throw new Error('Interactive OAuth requires a browser/webview window.');
    }

    const redirectUri = window.location.origin + window.location.pathname;
    const scope = encodeURIComponent(
      'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email'
    );
    const state = crypto.randomUUID();
    const authUrl =
      `https://accounts.google.com/o/oauth2/v2/auth` +
      `?client_id=${encodeURIComponent(trimmedClientId)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=token` +
      `&scope=${scope}` +
      `&state=${encodeURIComponent(state)}` +
      `&prompt=consent`;

    const popup = window.open(authUrl, 'studyflow-google-oauth', 'width=520,height=640');
    if (!popup) {
      throw new Error('Popup window was blocked. Allow popups or connect using an access token.');
    }

    const token = await new Promise<string>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        window.clearInterval(poller);
        try {
          popup.close();
        } catch {
          // ignore
        }
        reject(new Error('Google sign-in timed out.'));
      }, 120_000);

      const poller = window.setInterval(() => {
        try {
          if (popup.closed) {
            window.clearInterval(poller);
            window.clearTimeout(timeout);
            reject(new Error('Google sign-in window was closed before completing.'));
            return;
          }
          if (popup.location.origin === window.location.origin && popup.location.hash) {
            const params = new URLSearchParams(popup.location.hash.slice(1));
            const returnedState = params.get('state');
            const accessToken = params.get('access_token');
            const err = params.get('error');
            window.clearInterval(poller);
            window.clearTimeout(timeout);
            popup.close();

            if (err) {
              reject(new Error(`Google OAuth error: ${err}`));
              return;
            }
            if (!accessToken || returnedState !== state) {
              reject(new Error('Invalid OAuth callback response.'));
              return;
            }
            resolve(accessToken);
          }
        } catch {
          // Cross-origin while user is on accounts.google.com; continue polling
        }
      }, 450);
    });

    return this.connectWithToken(token);
  }

  async disconnect(): Promise<void> {
    this.setToken(null);
  }

  private requireAuthHeader(): Record<string, string> {
    if (!this.accessToken) {
      throw new Error('Google Drive is not connected. Connect your account in Settings first.');
    }
    return { Authorization: `Bearer ${this.accessToken}` };
  }

  async uploadBackup(fileName: string, jsonContent: string): Promise<RemoteBackupFileMeta> {
    const headers = this.requireAuthHeader();
    const boundary = `studyflow_boundary_${crypto.randomUUID().replace(/-/g, '')}`;
    const metadata = {
      name: fileName,
      mimeType: 'application/json',
      description: 'StudyFlow versioned offline-first study database backup',
      appProperties: { app: 'StudyFlow', format: 'studyflow-backup' },
    };

    const multipartBody =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${jsonContent}\r\n` +
      `--${boundary}--`;

    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,createdTime,size',
      {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );

    if (!res.ok) {
      if (res.status === 401) {
        throw new Error('Google Drive session expired. Please reconnect your Google account.');
      }
      throw new Error(`Google Drive upload failed (HTTP ${res.status}).`);
    }

    const data = (await res.json()) as {
      id: string;
      name: string;
      createdTime?: string;
      size?: string;
    };

    return {
      remoteFileId: data.id,
      fileName: data.name,
      createdAt: data.createdTime ?? new Date().toISOString(),
      sizeBytes: Number(data.size ?? new TextEncoder().encode(jsonContent).byteLength),
    };
  }

  async listBackups(): Promise<RemoteBackupFileMeta[]> {
    const headers = this.requireAuthHeader();
    const q = encodeURIComponent(
      "trashed = false and mimeType = 'application/json' and name contains 'studyflow-backup-'"
    );
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime desc&pageSize=25&fields=files(id,name,createdTime,size)`,
      { headers }
    );

    if (!res.ok) {
      if (res.status === 401) {
        throw new Error('Google Drive session expired. Please reconnect your Google account.');
      }
      throw new Error(`Failed listing Google Drive backups (HTTP ${res.status}).`);
    }

    const data = (await res.json()) as {
      files?: Array<{ id: string; name: string; createdTime?: string; size?: string }>;
    };

    return (data.files ?? []).map((f) => ({
      remoteFileId: f.id,
      fileName: f.name,
      createdAt: f.createdTime ?? new Date().toISOString(),
      sizeBytes: Number(f.size ?? 0),
    }));
  }

  async downloadBackup(remoteFileId: string): Promise<string> {
    const headers = this.requireAuthHeader();
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(remoteFileId)}?alt=media`,
      { headers }
    );
    if (!res.ok) {
      if (res.status === 401) {
        throw new Error('Google Drive session expired. Please reconnect your Google account.');
      }
      throw new Error(`Failed downloading backup from Google Drive (HTTP ${res.status}).`);
    }
    return res.text();
  }
}

class CloudProviderRegistry {
  private providers = new Map<CloudProviderId, CloudBackupProvider>();

  constructor() {
    this.register(new GoogleDriveBackupProvider());
  }

  register(provider: CloudBackupProvider): void {
    this.providers.set(provider.id, provider);
  }

  get(id: CloudProviderId): CloudBackupProvider {
    const found = this.providers.get(id);
    if (!found) {
      throw new Error(`Cloud backup provider "${id}" is not registered yet.`);
    }
    return found;
  }
}

export const cloudProviders = new CloudProviderRegistry();
