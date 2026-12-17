import React from 'react';
import { AlertTriangle, ArrowLeft, Camera, Check, Loader2, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import { ModeStyle } from '../types';

interface PunishmentViewProps {
  modeStyle: ModeStyle;
  punishment: string;
  snapshotPreview: string | null;
  verificationLoading: boolean;
  onCaptureSnapshot: () => void;
  onClearSnapshot: () => void;
  onSubmitProof: () => void;
  onRegenerate: () => void;
  onResumeSession: () => void;
}

export const PunishmentView: React.FC<PunishmentViewProps> = ({
  modeStyle,
  punishment,
  snapshotPreview,
  verificationLoading,
  onCaptureSnapshot,
  onClearSnapshot,
  onSubmitProof,
  onRegenerate,
  onResumeSession,
}) => {
  const isNice = modeStyle === 'HAPPY';

  return (
    <div
      className="w-full max-w-lg mx-auto glass-panel rounded-3xl p-6 sm:p-8 text-center z-10 shadow-2xl shadow-black/40 relative animate-scale-in space-y-6"
      style={{
        borderColor: isNice ? 'rgba(56, 189, 248, 0.35)' : 'color-mix(in srgb, var(--color-accent) 50%, transparent)',
        boxShadow: isNice
          ? '0 24px 60px -12px rgba(56, 189, 248, 0.18)'
          : '0 24px 60px -12px var(--accent-glow)',
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onResumeSession}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-main/55 hover:text-main transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Resume Session</span>
        </button>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
            isNice
              ? 'bg-sky-500/15 text-sky-400 border border-sky-400/30'
              : 'bg-danger-red/15 text-danger-red border border-danger-red/35'
          }`}
        >
          {isNice ? <Sparkles size={12} /> : <AlertTriangle size={12} />}
          {isNice ? 'Reset Activity' : 'Penalty Active'}
        </span>
      </div>

      {/* Heading */}
      <div className="space-y-2">
        <h2
          className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${
            isNice ? 'text-sky-400' : 'text-danger-red'
          }`}
        >
          {isNice ? "Let's Reset & Try Again" : 'Failure Detected'}
        </h2>
        <p className="text-xs text-main/50">
          {isNice
            ? 'Complete this quick reset activity in front of the camera to start fresh.'
            : 'Perform the assigned punishment and capture photographic proof.'}
        </p>
      </div>

      {/* Prompt Card */}
      <div className="bg-void-black/70 border border-border-subtle rounded-2xl p-5">
        <p className="font-display text-lg sm:text-xl font-bold text-main leading-snug">
          {punishment}
        </p>
      </div>

      {/* Camera / Snapshot Proof Box */}
      <div className="bg-void-black/60 border border-border-subtle rounded-2xl p-4 space-y-4">
        {snapshotPreview ? (
          <div className="space-y-4">
            <img
              src={snapshotPreview}
              alt="Proof snapshot"
              className="w-full rounded-xl border border-border-strong object-cover max-h-60"
            />
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={onClearSnapshot}
                disabled={verificationLoading}
                className="h-11 rounded-xl bg-surface-2 hover:bg-border-strong border border-border-subtle disabled:opacity-50 text-main font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw size={15} />
                <span>Retake</span>
              </button>
              <button
                onClick={onSubmitProof}
                disabled={verificationLoading}
                className="h-11 rounded-xl bg-danger-red hover:brightness-110 disabled:opacity-50 text-on-accent font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {verificationLoading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Check size={15} />
                    <span>Submit Proof</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={onCaptureSnapshot}
            disabled={verificationLoading}
            className="w-full h-12 rounded-xl bg-danger-red hover:brightness-110 disabled:opacity-50 text-on-accent font-display font-bold text-sm sm:text-base tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer"
            style={{ boxShadow: '0 8px 24px -6px var(--accent-glow)' }}
          >
            <Camera size={18} />
            <span>Capture Snapshot</span>
          </button>
        )}
      </div>

      {/* Regenerate Link */}
      <button
        onClick={onRegenerate}
        disabled={verificationLoading}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-main/50 hover:text-main transition-colors disabled:opacity-40 cursor-pointer"
      >
        <RefreshCw size={12} className={verificationLoading ? 'animate-spin' : ''} />
        <span>I can&apos;t do this — generate another</span>
      </button>
    </div>
  );
};
