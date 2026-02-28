/* ═══════════════════════════════════════════════════════
   StatusPicker – presence status picker
   ═══════════════════════════════════════════════════════ */

import React, { useEffect, useRef } from 'react';
import clsx from 'clsx';
import type { PresenceStatus } from '@/types';
import { StatusIcon } from '../ui/StatusIcon';

const STATUS_OPTIONS: { value: PresenceStatus; label: string; description: string; color: string }[] = [
  { value: 'online',  label: 'Online',    description: '',                        color: 'var(--status-online)' },
  { value: 'idle',    label: 'Idle',      description: '',                        color: 'var(--status-idle)' },
  { value: 'dnd',     label: 'Do Not Disturb', description: 'You will not receive desktop notifications.', color: 'var(--status-dnd)' },
  { value: 'offline', label: 'Invisible', description: 'You will not appear online, but will have full access.', color: 'var(--status-offline)' },
];

interface StatusPickerProps {
  current: PresenceStatus;
  onSelect: (status: PresenceStatus) => void;
  onClose: () => void;
  /** Optional: show custom status editor at the top */
  customStatus?: string;
  onCustomStatusClick?: () => void;
}

export const StatusPicker: React.FC<StatusPickerProps> = ({ current, onSelect, onClose, customStatus, onCustomStatusClick }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="w-[300px] rounded-lg shadow-xl overflow-hidden animate-fade-in"
      style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
    >
      {/* Custom status shortcut */}
      {onCustomStatusClick && (
        <button
          onClick={onCustomStatusClick}
          className="w-full px-3 py-2.5 text-left text-sm text-dc-primary hover:bg-dc-hover transition-colors border-b border-dc"
        >
          <div className="font-medium">{customStatus ? '✏️ Edit Custom Status' : '😀 Set Custom Status'}</div>
          {customStatus && <div className="text-xs text-dc-muted mt-0.5 truncate">{customStatus}</div>}
        </button>
      )}

      {/* Status options */}
      <div className="p-1.5">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => { onSelect(opt.value); onClose(); }}
            className={clsx(
              'w-full flex items-center gap-3 px-2.5 py-2 rounded text-sm transition-colors',
              current === opt.value ? 'bg-dc-selected' : 'hover:bg-dc-hover'
            )}
          >
            {/* Status dot */}
            <StatusIcon status={opt.value} size={10} bgColor="var(--bg-floating)" />

            <div className="text-left">
              <div className="text-dc-primary font-medium">{opt.label}</div>
              {opt.description && (
                <div className="text-[11px] text-dc-muted leading-tight mt-0.5">{opt.description}</div>
              )}
            </div>

            {/* Check mark for current */}
            {current === opt.value && (
              <div className="ml-auto text-dc-primary">✓</div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
