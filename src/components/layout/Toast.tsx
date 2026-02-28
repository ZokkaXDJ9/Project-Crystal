/* Toast notification system */

import React from 'react';
import clsx from 'clsx';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useStore } from '@/store/useStore';

const ICONS = {
  info: Info,
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
};

const COLORS = {
  info: 'border-l-[var(--brand)]',
  success: 'border-l-[var(--green)]',
  error: 'border-l-[var(--red)]',
  warning: 'border-l-[var(--yellow)]',
};

export const ToastContainer: React.FC = () => {
  const toasts = useStore((s) => s.toasts);
  const removeToast = useStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.type];
        return (
          <div
            key={toast.id}
            className={clsx(
              'flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg animate-slide-up border-l-4',
              'bg-dc-floating',
              COLORS[toast.type]
            )}
          >
            <Icon size={18} style={{ color: `var(--${toast.type === 'info' ? 'brand' : toast.type === 'success' ? 'green' : toast.type === 'error' ? 'red' : 'yellow'})` }} />
            <span className="text-sm text-dc-primary flex-1">{toast.message}</span>
            <button onClick={() => removeToast(toast.id)} className="text-dc-muted hover:text-dc-primary">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
