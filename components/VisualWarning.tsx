import React from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { ModeStyle } from '../types';

export const VisualWarning: React.FC<{ modeStyle: ModeStyle }> = React.memo(({ modeStyle }) => {
  if (modeStyle === 'HAPPY') {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-sky-500/20 backdrop-blur-[2px] animate-pulse" />
        <div className="relative z-10 glass-panel rounded-3xl px-10 py-8 text-center border-sky-400/50 shadow-2xl shadow-sky-500/25 animate-scale-in">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs font-semibold uppercase tracking-widest mb-3">
            <Sparkles size={14} /> Gentle Reminder
          </div>
          <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-main leading-none">
            Come Back to Focus
          </h1>
          <p className="text-sm sm:text-base text-main/70 mt-3">
            Eyes on your work — you&apos;ve got this.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none overflow-hidden">
      <div className="absolute inset-0 bg-danger-red animate-pulse opacity-45 mix-blend-overlay" />
      <div className="absolute inset-0 bg-void-black/75 animate-flash-panic backdrop-blur-[2px]" />
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/80 border border-danger-red text-danger-red text-xs font-bold uppercase tracking-[0.25em] mb-4">
          <AlertTriangle size={14} /> Integrity Critical
        </div>
        <h1 className="font-display text-[14vw] sm:text-[11vw] font-extrabold text-danger-red leading-[0.88] tracking-tighter drop-shadow-[0_8px_32px_rgba(0,0,0,0.9)]">
          LOOK
        </h1>
        <h1 className="font-display text-[14vw] sm:text-[11vw] font-extrabold text-white leading-[0.88] tracking-tighter drop-shadow-[0_0_32px_var(--accent-glow)]">
          AT ME
        </h1>
      </div>
    </div>
  );
});
