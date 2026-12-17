import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = React.memo(({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 right-5 z-[120] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'error' ? (
            <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
          ) : toast.tone === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <Info size={16} className="text-sky-400 shrink-0 mt-0.5" />
          );

        const accentBorder =
          toast.tone === 'error'
            ? 'border-red-500/40'
            : toast.tone === 'success'
            ? 'border-emerald-500/40'
            : 'border-border-strong';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto glass-panel ${accentBorder} rounded-2xl px-4 py-3 shadow-xl shadow-black/30 flex items-start gap-3 text-xs sm:text-sm text-main animate-fade-in`}
          >
            {icon}
            <span className="leading-snug flex-1 font-medium">{toast.text}</span>
            <button
              onClick={() => onDismiss(toast.id)}
              className="text-main/45 hover:text-main shrink-0 p-0.5 transition-colors cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
});
