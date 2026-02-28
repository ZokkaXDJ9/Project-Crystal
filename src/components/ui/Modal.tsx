/* Modal wrapper */

import React, { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  wide?: boolean;
}

export const Modal: React.FC<ModalProps> = ({ open, onClose, title, children, wide }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in" onContextMenu={(e) => e.preventDefault()}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div
        ref={ref}
        className={clsx(
          'relative z-10 rounded-lg shadow-xl animate-slide-up overflow-hidden',
          'bg-dc-primary max-h-[85vh] flex flex-col',
          wide ? 'w-[800px] max-w-[90vw]' : 'w-[480px] max-w-[90vw]'
        )}
      >
        {title && (
          <div className="flex items-center justify-between px-4 py-3 border-b border-dc">
            <h2 className="text-lg font-semibold text-dc-primary">{title}</h2>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-dc-hover text-dc-muted hover:text-dc-primary transition-colors"
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>
        )}
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};
