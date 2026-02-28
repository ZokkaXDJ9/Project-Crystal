/* ═══════════════════════════════════════════════════════
   InputModal – replaces browser prompt() with a proper
   Styled modal dialog
   ═══════════════════════════════════════════════════════ */

import React, { useState, useRef, useEffect } from 'react';
import { Modal } from './Modal';

interface InputModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmText?: string;
  confirmColor?: 'brand' | 'red';
  onConfirm: (value: string) => void;
  /** Extra options rendered between input and buttons */
  children?: React.ReactNode;
}

export const InputModal: React.FC<InputModalProps> = ({
  open, onClose, title, label, placeholder, defaultValue = '', confirmText = 'Create',
  confirmColor = 'brand', onConfirm, children,
}) => {
  const [value, setValue] = useState(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset value when opening
  useEffect(() => {
    if (open) {
      setValue(defaultValue);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open, defaultValue]);

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
    onClose();
  };

  const bg = confirmColor === 'red'
    ? 'bg-[var(--red)] hover:bg-[#a12d2f]'
    : 'bg-dc-brand hover:bg-dc-brand-hover';

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="p-4 space-y-4">
        {label && (
          <label className="block text-xs font-semibold uppercase text-dc-muted tracking-wide">
            {label}
          </label>
        )}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
          placeholder={placeholder}
          className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none placeholder:text-dc-muted"
        />
        {children}
        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded text-sm font-medium text-dc-secondary hover:underline"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!value.trim()}
            className={`px-4 py-2 rounded text-sm font-medium text-white transition-colors disabled:opacity-50 ${bg}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};

/* ── ConfirmModal – yes/no confirmation dialog ────── */

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmText?: string;
  onConfirm: () => void;
  danger?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open, onClose, title, description, confirmText = 'Confirm', onConfirm, danger,
}) => {
  const bg = danger
    ? 'bg-[var(--red)] hover:bg-[#a12d2f]'
    : 'bg-dc-brand hover:bg-dc-brand-hover';

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="p-4 space-y-4">
        <p className="text-sm text-dc-secondary">{description}</p>
        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded text-sm font-medium text-dc-secondary hover:underline"
          >
            Cancel
          </button>
          <button
            onClick={() => { onConfirm(); onClose(); }}
            className={`px-4 py-2 rounded text-sm font-medium text-white transition-colors ${bg}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};
