import React, { useRef } from 'react';
import { Camera, CheckCircle2, FileText, Loader2, Target, Upload } from 'lucide-react';

interface VerifyTaskViewProps {
  currentTask: string;
  verifyText: string;
  verificationLoading: boolean;
  cameraActive: boolean;
  onVerifyTextChange: (value: string) => void;
  onVerifyWithImage: (imageData: string) => void;
  onCaptureWebcamAndVerify: () => void;
  onVerifyTextOnly: () => void;
}

export const VerifyTaskView: React.FC<VerifyTaskViewProps> = ({
  currentTask,
  verifyText,
  verificationLoading,
  cameraActive,
  onVerifyTextChange,
  onVerifyWithImage,
  onCaptureWebcamAndVerify,
  onVerifyTextOnly,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        onVerifyWithImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="w-full max-w-lg mx-auto glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/35 space-y-6 z-10 animate-scale-in">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/12 border border-emerald-400/30 text-emerald-400 text-xs font-semibold">
          <CheckCircle2 size={14} />
          <span>Cycle Complete</span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-main">
          Verify Your Work
        </h2>
        <p className="text-sm text-main/55">
          Share a quick summary or photo proof to unlock your long break.
        </p>
      </div>

      {/* Pinned Cycle Goal */}
      {currentTask && (
        <div className="bg-void-black/60 border border-border-subtle rounded-2xl p-4 flex items-start gap-3">
          <Target size={16} className="text-danger-red mt-0.5 shrink-0" />
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-main/45 block mb-0.5">
              Cycle Objective
            </span>
            <p className="text-sm text-main/85 leading-snug">{currentTask}</p>
          </div>
        </div>
      )}

      {/* Summary Textarea */}
      <div className="space-y-2">
        <label
          htmlFor="verify-summary"
          className="block text-xs font-semibold uppercase tracking-wider text-main/55"
        >
          Summary of Accomplishments
        </label>
        <textarea
          id="verify-summary"
          className="w-full bg-void-black/70 border border-border-subtle focus:border-danger-red/70 rounded-2xl p-4 text-sm text-main h-28 resize-none outline-none placeholder:text-main/30 transition-all focus:ring-2 focus:ring-danger-red/20"
          value={verifyText}
          onChange={(e) => onVerifyTextChange(e.target.value)}
          placeholder="Describe what you completed during this cycle..."
        />
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Visual Proof Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={verificationLoading}
          className="h-12 px-4 rounded-2xl bg-surface-2 hover:bg-border-strong border border-border-subtle disabled:opacity-50 flex items-center justify-center gap-2 text-xs sm:text-sm text-main font-semibold transition-all cursor-pointer"
        >
          <Upload size={15} />
          <span>Upload Photo</span>
        </button>

        <button
          onClick={onCaptureWebcamAndVerify}
          disabled={verificationLoading}
          className="h-12 px-4 rounded-2xl bg-surface-2 hover:bg-border-strong border border-border-subtle disabled:opacity-50 flex items-center justify-center gap-2 text-xs sm:text-sm text-main font-semibold transition-all cursor-pointer"
        >
          <Camera size={15} />
          <span>{cameraActive ? 'Capture Webcam' : 'Enable Webcam'}</span>
        </button>
      </div>

      {/* Primary Text-Only Submit */}
      <button
        onClick={onVerifyTextOnly}
        disabled={verificationLoading}
        className="w-full h-12 rounded-2xl bg-danger-red hover:brightness-110 disabled:opacity-50 text-on-accent font-display font-bold text-sm sm:text-base tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer"
        style={{ boxShadow: '0 8px 24px -6px var(--accent-glow)' }}
      >
        {verificationLoading ? (
          <>
            <Loader2 size={17} className="animate-spin" />
            <span>Evaluating Proof...</span>
          </>
        ) : (
          <>
            <FileText size={17} />
            <span>Verify with Text Only</span>
          </>
        )}
      </button>
    </div>
  );
};
