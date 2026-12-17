import React from 'react';
import { ArrowRight, Camera, Clock, Layers, Sparkles, Flame } from 'lucide-react';
import { ModeStyle } from '../types';

interface IdleViewProps {
  userName: string;
  modeStyle: ModeStyle;
  currentTask: string;
  focusDuration?: number;
  sessionsBeforeLongBreak?: number;
  enableCameraMonitoring?: boolean;
  onTaskChange: (value: string) => void;
  onStart: () => void;
}

export const IdleView: React.FC<IdleViewProps> = ({
  userName,
  modeStyle,
  currentTask,
  focusDuration = 25,
  sessionsBeforeLongBreak = 4,
  enableCameraMonitoring = true,
  onTaskChange,
  onStart,
}) => {
  const isNice = modeStyle === 'HAPPY';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onStart();
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto animate-fade-in">
      {/* Greeting Header */}
      <div className="text-center mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium glass-panel text-main/75">
          {isNice ? (
            <Sparkles size={13} className="text-sky-400" />
          ) : (
            <Flame size={13} className="text-danger-red" />
          )}
          <span>Ready to focus, {userName}</span>
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-main leading-tight">
          {isNice ? 'What are we accomplishing?' : 'Lock in. No excuses.'}
        </h2>

        <p className="text-sm text-main/55 max-w-md mx-auto">
          {isNice
            ? 'Define a clear, concrete objective for this cycle to stay grounded and energized.'
            : 'State your exact deliverable. You will be judged on it when the clock hits zero.'}
        </p>
      </div>

      {/* Main Command Card */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 shadow-2xl shadow-black/30 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="task-objective"
              className="text-xs font-semibold uppercase tracking-wider text-main/55"
            >
              Cycle Objective
            </label>
            <span className="text-[11px] text-main/40 font-mono">
              {currentTask.trim().length > 0 ? 'Ready' : 'Required'}
            </span>
          </div>

          <textarea
            id="task-objective"
            value={currentTask}
            onChange={(e) => onTaskChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. Finish problem set 4, outline chapter 3, and review flashcards..."
            className="w-full bg-void-black/70 border border-border-subtle focus:border-danger-red/70 rounded-2xl p-4 text-sm sm:text-base text-main outline-none min-h-[120px] resize-none placeholder:text-main/30 transition-all focus:ring-2 focus:ring-danger-red/20"
          />
        </div>

        {/* Session Configuration Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-2 border border-border-subtle text-xs text-main/70">
            <Clock size={13} className="text-main/50" />
            <span className="font-mono font-semibold text-main">{focusDuration}m</span>
            <span className="text-main/50">focus</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-2 border border-border-subtle text-xs text-main/70">
            <Layers size={13} className="text-main/50" />
            <span className="font-mono font-semibold text-main">{sessionsBeforeLongBreak}</span>
            <span className="text-main/50">sessions / cycle</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-2 border border-border-subtle text-xs text-main/70">
            <Camera size={13} className={enableCameraMonitoring ? 'text-emerald-400' : 'text-main/40'} />
            <span className="text-main/70">
              {enableCameraMonitoring ? 'Vision On' : 'Vision Off'}
            </span>
          </div>
        </div>

        {/* Primary CTA */}
        <button
          onClick={onStart}
          className="group w-full bg-danger-red hover:brightness-110 active:scale-[0.99] text-on-accent font-display font-bold py-4 px-6 rounded-2xl text-base sm:text-lg tracking-wide flex items-center justify-between transition-all cursor-pointer"
          style={{ boxShadow: '0 10px 30px -6px var(--accent-glow)' }}
        >
          <span className="w-12 hidden sm:block" />
          <span className="flex items-center gap-2.5 mx-auto">
            {isNice ? 'Start Focus Session' : 'Initiate Protocol'}
            <ArrowRight size={19} className="transition-transform group-hover:translate-x-1" />
          </span>
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-lg bg-black/20 text-[11px] font-mono font-medium opacity-85">
            ⌘↵
          </kbd>
        </button>
      </div>
    </div>
  );
};
