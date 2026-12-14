import { isTauriRuntime } from '@/services/database/sqliteClient';

const SYNC_EVENT = 'studyflow:data-changed';
const FOCUS_TASK_EVENT = 'studyflow:sticky-focus-task';

const broadcastChannel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('studyflow_window_sync') : null;

interface TauriInternalsWindow {
  __TAURI_INTERNALS__?: {
    metadata?: {
      currentWindow?: {
        label?: string;
      };
    };
  };
}

export function isStickyNoteWindow(): boolean {
  if (typeof window === 'undefined') return false;
  const label = (window as unknown as TauriInternalsWindow).__TAURI_INTERNALS__?.metadata
    ?.currentWindow?.label;
  if (label === 'sticky-note') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('window') === 'sticky';
}

export async function fetchInitialPinnedTaskId(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  if (isTauriRuntime()) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<string | null>('get_pinned_sticky_task');
    } catch {
      return null;
    }
  }
  const params = new URLSearchParams(window.location.search);
  return params.get('taskId');
}

export async function openDesktopStickyNote(taskId?: string): Promise<void> {
  if (isTauriRuntime()) {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('open_sticky_note', { taskId: taskId ?? null });
    return;
  }

  // Fallback popup window when running in a standard web browser
  const url = taskId ? `/?window=sticky&taskId=${encodeURIComponent(taskId)}` : '/?window=sticky';
  window.open(url, 'studyflow-sticky-note', 'width=320,height=420,resizable=yes');
}

export async function showMainStudyFlowWindow(): Promise<void> {
  if (isTauriRuntime()) {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('show_main_window');
    return;
  }
  if (window.opener && !window.opener.closed) {
    window.opener.focus();
  }
}

export async function notifyCrossWindowDataChanged(): Promise<void> {
  broadcastChannel?.postMessage({ type: SYNC_EVENT, ts: Date.now() });
  if (isTauriRuntime()) {
    try {
      const { emit } = await import('@tauri-apps/api/event');
      await emit(SYNC_EVENT, { ts: Date.now() });
    } catch {
      // ignore
    }
  }
}

export function subscribeCrossWindowSync(
  onDataChanged: () => void,
  onFocusTask?: (taskId: string) => void
): () => void {
  const cleanups: Array<() => void> = [];

  if (broadcastChannel) {
    const handler = (ev: MessageEvent) => {
      if (ev.data?.type === SYNC_EVENT) {
        onDataChanged();
      }
    };
    broadcastChannel.addEventListener('message', handler);
    cleanups.push(() => broadcastChannel.removeEventListener('message', handler));
  }

  if (isTauriRuntime()) {
    let active = true;
    void (async () => {
      const { listen } = await import('@tauri-apps/api/event');
      const unlistenSync = await listen(SYNC_EVENT, () => {
        if (active) onDataChanged();
      });
      cleanups.push(unlistenSync);

      if (onFocusTask) {
        const unlistenFocus = await listen<string>(FOCUS_TASK_EVENT, (event) => {
          if (active && event.payload) {
            onFocusTask(event.payload);
          }
        });
        cleanups.push(unlistenFocus);
      }
    })();
    cleanups.push(() => {
      active = false;
    });
  }

  return () => {
    for (const fn of cleanups) fn();
  };
}
