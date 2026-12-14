import { isTauriRuntime } from '@/services/database/sqliteClient';
import { playCompletionTriadChime } from '@/services/notifications/chimePlayer';

export async function sendStudyNotification(params: {
  title: string;
  body: string;
  playSound?: boolean;
  enabled?: boolean;
}): Promise<void> {
  if (params.enabled === false) return;

  if (params.playSound !== false) {
    playCompletionTriadChime();
  }

  try {
    if (isTauriRuntime()) {
      const notif = await import('@tauri-apps/plugin-notification');
      let granted = await notif.isPermissionGranted();
      if (!granted) {
        const perm = await notif.requestPermission();
        granted = perm === 'granted';
      }
      if (granted) {
        notif.sendNotification({ title: params.title, body: params.body });
      }
      return;
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(params.title, { body: params.body });
      } else if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          new Notification(params.title, { body: params.body });
        }
      }
    }
  } catch {
    // Notification API unavailable; UI toast banner still alerts the user
  }
}
