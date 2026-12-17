import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface GeminiWarningBannerProps {
  onDismiss: () => void;
  className?: string;
}

export const GeminiWarningBanner: React.FC<GeminiWarningBannerProps> = React.memo(
  ({ onDismiss, className = '' }) => (
    <div
      role="status"
      className={`glass-panel border-amber-400/35 bg-amber-500/10 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-main shadow-md shadow-black/20 animate-fade-in ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <AlertTriangle size={15} className="text-amber-400 shrink-0" />
        <p className="text-main/85 leading-snug">
          <span className="font-semibold text-amber-300">Gemini API not connected</span>
          <span className="text-main/65">
            {' '}
            — AI features auto-disabled. Timer &amp; local vision still work normally.
          </span>
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss Gemini API warning"
        className="h-7 w-7 rounded-lg hover:bg-white/10 text-main/55 hover:text-main flex items-center justify-center shrink-0 transition-colors cursor-pointer"
      >
        <X size={14} />
      </button>
    </div>
  )
);
