import React from 'react';
import { Coffee, SkipForward } from 'lucide-react';
import { AppMode, ModeStyle } from '../types';
import { formatTime } from '../utils/time';

interface BreakViewProps {
  mode: AppMode.BREAK_SHORT | AppMode.BREAK_LONG;
  modeStyle: ModeStyle;
  timeLeft: number;
  totalDuration?: number;
  onSkip: () => void;
}

export const BreakView: React.FC<BreakViewProps> = ({
  mode,
  modeStyle,
  timeLeft,
  totalDuration = 5 * 60,
  onSkip,
}) => {
  const isLong = mode === AppMode.BREAK_LONG;
  const safeTotal = Math.max(totalDuration, timeLeft, 1);
  const progress = Math.min(1, Math.max(0, timeLeft / safeTotal));
  const radius = 136;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col items-center text-center gap-6 z-10 animate-fade-in">
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-emerald-400 text-xs font-semibold tracking-wide">
        <Coffee size={14} />
        <span>{isLong ? 'Long Break' : 'Short Break'}</span>
      </div>

      {/* Circular Break Timer */}
      <div className="relative flex items-center justify-center">
        <svg className="w-[270px] h-[270px] sm:w-[310px] sm:h-[310px] -rotate-90 select-none" viewBox="0 0 300 300">
          <circle cx="150" cy="150" r={radius} fill="none" stroke="var(--border-subtle)" strokeWidth="4" />
          <circle
            cx="150"
            cy="150"
            r={radius}
            fill="none"
            stroke="#10b981"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
            style={{ filter: 'drop-shadow(0 0 10px rgba(16, 185, 129, 0.35))' }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-emerald-400 mb-2">
            Rest Protocol
          </span>
          <div className="font-mono text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums text-main select-none">
            {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      <p className="text-sm sm:text-base text-main/60 max-w-md leading-relaxed">
        {modeStyle === 'HAPPY'
          ? isLong
            ? 'Great work finishing the cycle! Step away, stretch, and enjoy your long break.'
            : 'Take a quick breather, look away from the screen, and hydrate before the next session.'
          : isLong
          ? "Don't get comfortable. Enjoy your long break while it lasts."
          : "Don't get comfortable. Just a quick sip of water—the next session will be harder."}
      </p>

      <button
        onClick={onSkip}
        className="glass-panel hover:bg-surface-2 text-main px-6 py-3 rounded-2xl text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
      >
        <SkipForward size={16} />
        <span>
          {modeStyle === 'HAPPY' ? 'Skip Break & Resume' : 'Skip Break (Start Suffering)'}
        </span>
      </button>
    </div>
  );
};
