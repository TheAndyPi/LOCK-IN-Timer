import React, { useRef } from 'react';
import { BarChart3, Flame, Heart, Settings as SettingsIcon, Target, Volume1, Volume2, VolumeX } from 'lucide-react';
import { ModeStyle } from '../types';

interface HeaderProps {
  modeStyle: ModeStyle;
  sirenVolume: number;
  onChangeSirenVolume: (volume: number) => void;
  onToggleModeStyle: () => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
}

export const Header: React.FC<HeaderProps> = React.memo(
  ({ modeStyle, sirenVolume, onChangeSirenVolume, onToggleModeStyle, onOpenSettings, onOpenStats }) => {
    const isNice = modeStyle === 'HAPPY';
    const lastNonZeroVolumeRef = useRef(sirenVolume > 0 ? sirenVolume : 65);
    if (sirenVolume > 0) {
      lastNonZeroVolumeRef.current = sirenVolume;
    }

    const VolumeIcon = sirenVolume === 0 ? VolumeX : sirenVolume < 50 ? Volume1 : Volume2;

    const handleToggleMute = () => {
      if (sirenVolume > 0) {
        onChangeSirenVolume(0);
      } else {
        onChangeSirenVolume(lastNonZeroVolumeRef.current || 65);
      }
    };

    return (
      <header className="relative z-20 px-4 sm:px-6 pt-4 pb-2 shrink-0">
        <div className="max-w-6xl mx-auto glass-panel rounded-2xl px-4 sm:px-5 py-2.5 flex items-center justify-between shadow-lg shadow-black/20">
          {/* Brand Mark */}
          <div className="flex items-center gap-2.5 select-none">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center bg-danger-red text-on-accent shadow-sm"
              style={{ boxShadow: '0 0 18px var(--accent-glow)' }}
            >
              <Target size={17} strokeWidth={2.5} />
            </div>
            <div className="flex flex-col">
              <h1 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-main leading-none">
                LOCK IN
              </h1>
              <span className="text-[10px] font-medium tracking-wider uppercase text-main/45 mt-0.5 hidden sm:block">
                Focus Instrument
              </span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Siren Volume Control */}
            <div
              className="h-9 px-2.5 rounded-xl border border-border-subtle bg-surface-2/70 flex items-center gap-2"
              title={`Siren volume: ${sirenVolume}%`}
            >
              <button
                type="button"
                onClick={handleToggleMute}
                className={`flex items-center justify-center transition-colors cursor-pointer ${
                  sirenVolume === 0 ? 'text-main/40 hover:text-main/70' : 'text-main/75 hover:text-main'
                }`}
                aria-label={sirenVolume === 0 ? 'Unmute siren' : 'Mute siren'}
                title={sirenVolume === 0 ? 'Unmute siren' : 'Mute siren'}
              >
                <VolumeIcon size={15} />
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={sirenVolume}
                onChange={(e) => onChangeSirenVolume(Number(e.target.value))}
                aria-label="Siren volume"
                className="w-14 sm:w-20 h-1.5 accent-danger-red cursor-pointer"
              />
              <span className="hidden md:inline-block w-8 text-right text-[11px] font-mono text-main/60 tabular-nums select-none">
                {sirenVolume}%
              </span>
            </div>

            {/* Tactile Mode Pill */}
            <button
              onClick={onToggleModeStyle}
              className={`group relative h-9 px-3.5 rounded-xl text-xs font-semibold tracking-wide border flex items-center gap-2 transition-all duration-200 cursor-pointer ${
                isNice
                  ? 'border-sky-400/35 bg-sky-500/12 text-sky-400 hover:bg-sky-500/20 hover:border-sky-400/60'
                  : 'border-danger-red/40 bg-danger-red/12 text-danger-red hover:bg-danger-red/20 hover:border-danger-red/70'
              }`}
              title="Switch between Nice and Mean coaching mode"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isNice ? 'bg-sky-400' : 'bg-danger-red animate-pulse'
                }`}
              />
              {isNice ? <Heart size={14} /> : <Flame size={14} />}
              <span>{isNice ? 'Nice Mode' : 'Mean Mode'}</span>
            </button>

            <div className="w-px h-5 bg-border-subtle mx-0.5 hidden sm:block" />

            <button
              onClick={onOpenStats}
              className="h-9 px-3 rounded-xl border border-transparent hover:border-border-subtle hover:bg-surface-2 text-main/65 hover:text-main flex items-center gap-1.5 text-xs font-medium transition-all cursor-pointer"
              aria-label="Open performance stats"
              title="Performance Stats"
            >
              <BarChart3 size={17} />
              <span className="hidden sm:inline">Stats</span>
            </button>

            <button
              onClick={onOpenSettings}
              className="h-9 w-9 rounded-xl border border-transparent hover:border-border-subtle hover:bg-surface-2 text-main/65 hover:text-main flex items-center justify-center transition-all cursor-pointer"
              aria-label="Open settings"
              title="Settings"
            >
              <SettingsIcon size={17} />
            </button>
          </div>
        </div>
      </header>
    );
  }
);
