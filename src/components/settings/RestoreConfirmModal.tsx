import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';

export type PendingRestoreTarget =
  | { kind: 'cloud'; remoteFileId: string; fileName: string }
  | { kind: 'local'; rawJson: string; fileName: string }
  | null;

export function RestoreConfirmModal({
  target,
  busy,
  onClose,
  onConfirm,
}: {
  target: PendingRestoreTarget;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title="Validate &amp; Restore Backup?"
      subtitle={`Selected backup: ${target?.fileName ?? ''}`}
    >
      <div className="space-y-4 text-xs text-text-secondary">
        <p>
          StudyFlow will first verify the backup&apos;s JSON format, schema version, and SHA-256 integrity checksum. If validation fails, your current local database will remain completely untouched.
        </p>
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-300">
          Once validated, restoring will replace your current subjects, topics, tasks, study sessions, and examinations in a single atomic SQLite transaction.
        </p>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={busy} onClick={onConfirm}>
            {busy ? 'Restoring...' : 'Validate & Restore Now'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
