import React from 'react';
import { Flame, Heart, Minus, Pause, Play, Plus, RefreshCw, SkipForward, Target } from 'lucide-react';
import { InsultContent, ModeStyle } from '../types';
import { formatTime } from '../utils/time';

interface FocusViewProps {
  timeLeft: number;
  totalDuration?: number;
  currentTask?: string;
  sessionCount: number;
  sessionsBeforeLongBreak: number;
  isPaused: boolean;
  pauseTimeLeft: number;
  pausesLeft: number;
  enableInsults: boolean;
  modeStyle: ModeStyle;
  insult: InsultContent | null;
  loadingMessage: boolean;
  onAdjustTime: (deltaSeconds: number) => void;
  onTogglePause: () => void;
  onSkip: () => void;
  onRefreshInsult: () => void;
}

export const FocusView: React.FC<FocusViewProps> = ({
  timeLeft,
  totalDuration = 25 * 60,
  currentTask,
  sessionCount,
  sessionsBeforeLongBreak,
  isPaused,
  pauseTimeLeft,
  pausesLeft,
  enableInsults,
  modeStyle,
  insult,
  loadingMessage,
  onAdjustTime,
  onTogglePause,
  onSkip,
  onRefreshInsult,
}) => {
  const isNice = modeStyle === 'HAPPY';
  const safeTotal = Math.max(totalDuration, timeLeft, 1);
  const progress = Math.min(1, Math.max(0, timeLeft / safeTotal));
  const radius = 148;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col items-center justify-center gap-6 sm:gap-7 animate-fade-in">
      {/* Active Task & Session Stepper */}
      <div className="flex flex-col items-center gap-3">
        {currentTask && (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel max-w-md">
            <Target size={13} className="text-danger-red shrink-0" />
            <span className="text-xs font-medium text-main/80 truncate">{currentTask}</span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {Array.from({ length: sessionsBeforeLongBreak }).map((_, idx) => {
            const isCompleted = idx < sessionCount;
            const isCurrent = idx === sessionCount;
            return (
              <div
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'w-8 bg-danger-red'
                    : isCompleted
                    ? 'w-3 bg-danger-red/50'
                    : 'w-3 bg-border-strong'
                }`}
                title={`Session ${idx + 1} of ${sessionsBeforeLongBreak}`}
              />
            );
          })}
          <span className="text-[11px] font-mono text-main/45 ml-1.5">
            {sessionCount + 1}/{sessionsBeforeLongBreak}
          </span>
        </div>
      </div>

      {/* Precision Circular Timer Instrument */}
      <div className="relative group flex items-center justify-center">
        <svg
          className="w-[290px] h-[290px] sm:w-[340px] sm:h-[340px] -rotate-90 select-none"
          viewBox="0 0 320 320"
        >
          {/* Outer subtle track */}
          <circle
            cx="160"
            cy="160"
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="4"
          />
          {/* Progress arc */}
          <circle
            cx="160"
            cy="160"
            r={radius}
            fill="none"
            stroke={isPaused ? '#38bdf8' : 'var(--color-accent)'}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset,stroke] duration-500 ease-out"
            style={{
              filter: isPaused
                ? 'drop-shadow(0 0 8px rgba(56, 189, 248, 0.5))'
                : 'drop-shadow(0 0 10px var(--accent-glow))',
            }}
          />
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className={`text-[11px] font-semibold uppercase tracking-[0.25em] mb-2 ${
              isPaused ? 'text-sky-400' : 'text-danger-red'
            }`}
          >
            {isPaused ? 'Paused' : 'Deep Focus'}
          </span>

          <div
            className={`font-mono text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums text-main select-none transition-all duration-300 ${
              isPaused ? 'opacity-25 blur-[2px] scale-95' : 'opacity-100'
            }`}
          >
            {formatTime(timeLeft)}
          </div>

          {isPaused ? (
            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-xs font-mono text-sky-300">
              <span>Auto-resume in</span>
              <span className="font-bold tabular-nums">{formatTime(pauseTimeLeft)}</span>
            </div>
          ) : (
            <div className="mt-3 flex items-center gap-1.5 opacity-60 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
              <button
                onClick={() => onAdjustTime(-60)}
                className="h-7 px-2.5 rounded-lg bg-surface-2 hover:bg-border-strong border border-border-subtle text-main/70 hover:text-main text-xs font-mono flex items-center gap-1 transition-colors cursor-pointer"
                aria-label="Subtract 1 minute"
                title="-1 min"
              >
                <Minus size={12} /> 1m
              </button>
              <button
                onClick={() => onAdjustTime(60)}
                className="h-7 px-2.5 rounded-lg bg-surface-2 hover:bg-border-strong border border-border-subtle text-main/70 hover:text-main text-xs font-mono flex items-center gap-1 transition-colors cursor-pointer"
                aria-label="Add 1 minute"
                title="+1 min"
              >
                <Plus size={12} /> 1m
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tactile Control Dock */}
      <div className="glass-panel rounded-2xl p-1.5 flex items-center gap-1.5 shadow-lg shadow-black/20">
        <button
          onClick={onTogglePause}
          disabled={pausesLeft <= 0 && !isPaused}
          className={`h-11 px-5 rounded-xl text-xs sm:text-sm font-semibold tracking-wide flex items-center gap-2 transition-all cursor-pointer ${
            isPaused
              ? 'bg-sky-500 hover:bg-sky-400 text-white shadow-md shadow-sky-500/25'
              : pausesLeft > 0
              ? 'bg-surface-2 hover:bg-border-strong text-main'
              : 'bg-transparent text-main/30 cursor-not-allowed'
          }`}
        >
          {isPaused ? <Play size={16} /> : <Pause size={16} />}
          <span>{isPaused ? 'Resume' : 'Pause'}</span>
          {!isPaused && (
            <span className="px-1.5 py-0.5 rounded-md bg-void-black/50 text-[11px] font-mono text-main/70">
              {pausesLeft}
            </span>
          )}
        </button>

        <button
          onClick={onSkip}
          className="h-11 px-5 rounded-xl text-xs sm:text-sm font-semibold tracking-wide text-main/65 hover:text-main hover:bg-surface-2 flex items-center gap-2 transition-all cursor-pointer"
        >
          <SkipForward size={16} />
          <span>Skip</span>
        </button>
      </div>

      {/* Coaching / Motivation Banner */}
      {enableInsults && (
        <div className="w-full max-w-2xl glass-panel rounded-2xl p-5 sm:p-6 relative overflow-hidden shadow-xl shadow-black/20">
          <div
            className={`absolute left-0 top-0 bottom-0 w-1 ${
              isNice ? 'bg-sky-400' : 'bg-danger-red'
            }`}
          />

          <div className="flex items-center justify-between mb-2.5 pl-2">
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                isNice ? 'text-sky-400' : 'text-danger-red'
              }`}
            >
              {isNice ? <Heart size={12} /> : <Flame size={12} />}
              {isNice ? 'Mentor Note' : 'Drill Sergeant'}
            </span>

            <button
              onClick={onRefreshInsult}
              disabled={loadingMessage}
              className="h-7 w-7 rounded-lg hover:bg-surface-2 text-main/45 hover:text-main flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
              title="Get new message"
              aria-label="Refresh message"
            >
              <RefreshCw size={14} className={loadingMessage ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="pl-2 min-h-[52px] flex items-center">
            {insult ? (
              <p className="font-display text-lg sm:text-xl font-bold text-main leading-snug">
                &ldquo;{insult.text}&rdquo;
              </p>
            ) : (
              <p className="text-sm text-main/45 animate-pulse">
                {isNice ? 'Crafting a personalized note...' : 'Preparing psychological pressure...'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
