/* ═══════════════════════════════════════════════════════
   SetCustomStatusModal – quick status editor
   ═══════════════════════════════════════════════════════ */

import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { useStore } from '@/store/useStore';

interface SetCustomStatusModalProps {
  open: boolean;
  onClose: () => void;
}

export const SetCustomStatusModal: React.FC<SetCustomStatusModalProps> = ({ open, onClose }) => {
  const user = useStore((s) => s.users[s.currentUserId]);
  const updateProfile = useStore((s) => s.updateProfile);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (open && user) setStatus(user.customStatus ?? '');
  }, [open, user]);

  const handleSave = () => {
    updateProfile({ customStatus: status.trim() || undefined });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Set Custom Status">
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">😀</span>
          <input
            type="text"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
            maxLength={128}
            placeholder="What's going on?"
            className="flex-1 px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none placeholder:text-dc-muted"
            autoFocus
          />
        </div>
        <div className="flex justify-end gap-3 pt-1">
          {user?.customStatus && (
            <button
              onClick={() => { updateProfile({ customStatus: undefined }); onClose(); }}
              className="mr-auto px-4 py-2 rounded text-sm font-medium text-[var(--red)] hover:underline"
            >
              Clear Status
            </button>
          )}
          <button onClick={onClose} className="px-4 py-2 rounded text-sm font-medium text-dc-secondary hover:underline">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded text-sm font-medium text-white transition-colors bg-dc-brand hover:bg-dc-brand-hover"
          >
            Save
          </button>
        </div>
      </div>
    </Modal>
  );
};
