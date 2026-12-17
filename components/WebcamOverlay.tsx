import React, { useState } from 'react';
import { Eye, HelpCircle, Smartphone, User, VideoOff, X } from 'lucide-react';
import { PowerMode, VisionStatus } from '../types';

interface WebcamOverlayProps {
  visible: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  cameraActive: boolean;
  cameraError: string | null;
  isMonitoring: boolean;
  isLoadingModels: boolean;
  visionError?: string | null;
  integrity: number;
  visionStatus: VisionStatus;
  powerMode: PowerMode;
}

export const WebcamOverlay: React.FC<WebcamOverlayProps> = React.memo(
  ({
    visible,
    videoRef,
    cameraActive,
    cameraError,
    isMonitoring,
    isLoadingModels,
    visionError,
    integrity,
    visionStatus,
    powerMode,
  }) => {
    const [showExplain, setShowExplain] = useState(false);

    return (
      <div
        className={`fixed bottom-5 right-5 z-50 transition-all duration-300 ${
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6 pointer-events-none'
        }`}
      >
        <div className="relative group w-72 bg-void-black border border-border-strong rounded-2xl overflow-hidden shadow-2xl shadow-black/50">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`w-full h-44 object-cover transition-opacity duration-300 ${
              cameraActive ? 'opacity-75 group-hover:opacity-100' : 'opacity-0'
            }`}
          />

          {!cameraActive && visible && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-main/55 text-xs gap-2 bg-void-black/90">
              <VideoOff size={20} className="text-main/40" />
              <span>{cameraError || 'Starting camera...'}</span>
            </div>
          )}

          {/* Integrity Progress Bar */}
          {isMonitoring && (
            <div className="absolute bottom-0 left-0 w-full h-1.5 bg-black/60">
              <div
                className={`h-full transition-all duration-300 ${
                  integrity < 30
                    ? 'bg-red-500 animate-pulse-fast'
                    : integrity < 65
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${integrity}%` }}
              />
            </div>
          )}

          {/* Status HUD Badges */}
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 items-start">
            <div className="bg-black/65 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-full text-[10px] font-semibold tracking-wide flex items-center gap-2 text-white">
              <span
                className={`w-2 h-2 rounded-full ${
                  !cameraActive
                    ? 'bg-zinc-500'
                    : isLoadingModels
                    ? 'bg-amber-400 animate-pulse'
                    : integrity < 30
                    ? 'bg-red-500 animate-ping'
                    : 'bg-emerald-400'
                }`}
              />
              {!isMonitoring
                ? 'Camera Ready'
                : visionError
                ? 'Vision Error'
                : isLoadingModels
                ? 'Loading Vision...'
                : integrity < 30
                ? 'Integrity Critical'
                : `Monitoring · ${powerMode}`}
            </div>

            {isMonitoring && visionError && (
              <div className="bg-red-500/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] text-white font-semibold shadow-sm max-w-[230px] truncate">
                {visionError}
              </div>
            )}

            {isMonitoring && visionStatus.hasPhone && (
              <div className="bg-red-500/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] text-white font-semibold flex items-center gap-1 shadow-sm">
                <Smartphone size={10} /> Phone Detected
              </div>
            )}
            {isMonitoring && visionStatus.isSlouching && (
              <div className="bg-amber-500/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] text-black font-semibold flex items-center gap-1 shadow-sm">
                <User size={10} /> Sit Upright
              </div>
            )}
            {isMonitoring && visionStatus.isFacingAway && (
              <div className="bg-violet-500/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] text-white font-semibold flex items-center gap-1 shadow-sm">
                <Eye size={10} /> Eyes Forward
              </div>
            )}
            {isMonitoring && !visionStatus.isPresent && integrity < 90 && (
              <div className="bg-orange-500/90 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] text-white font-semibold flex items-center gap-1 shadow-sm">
                <Eye size={10} /> Face Missing
              </div>
            )}
          </div>

          {showExplain && (
            <div className="absolute inset-0 z-10 bg-black/90 backdrop-blur-md p-4 text-xs text-zinc-300 flex flex-col justify-center animate-fade-in">
              <strong className="text-white font-display text-sm mb-2 pr-7 block">
                Vision Rules
              </strong>
              <ul className="space-y-1.5 text-[11px]">
                <li className="text-red-400">
                  <strong>No Phones:</strong> Instant integrity penalty.
                </li>
                <li className="text-amber-300">
                  <strong>No Slouching:</strong> Keep upright posture.
                </li>
                <li className="text-zinc-300">
                  <strong>Face Visible:</strong> Stay in frame (looking down at desk notes is OK).
                </li>
              </ul>
            </div>
          )}

          {/* Rules Tooltip Toggle */}
          <button
            type="button"
            className={`absolute top-2.5 right-2.5 z-20 backdrop-blur-md border rounded-full p-1.5 transition-colors cursor-pointer ${
              showExplain
                ? 'bg-white/15 hover:bg-white/25 text-white border-white/25'
                : 'bg-black/55 hover:bg-black/75 text-white/80 hover:text-white border-white/15'
            }`}
            onClick={() => setShowExplain((prev) => !prev)}
            aria-label={showExplain ? 'Close monitoring rules' : 'Monitoring rules'}
          >
            {showExplain ? <X size={13} /> : <HelpCircle size={13} />}
          </button>
        </div>
      </div>
    );
  }
);
