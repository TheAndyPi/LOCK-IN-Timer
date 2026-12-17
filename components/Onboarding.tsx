import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Camera,
  Check,
  Eye,
  Flame,
  Heart,
  Lock,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  User,
} from 'lucide-react';
import { ModeStyle, UserProfile } from '../types';
import { GeminiWarningBanner } from './GeminiWarningBanner';

export interface OnboardingConfigSelection {
  modeStyle: ModeStyle;
  enableCameraMonitoring: boolean;
}

interface OnboardingProps {
  initialModeStyle: ModeStyle;
  initialCameraMonitoring: boolean;
  showGeminiWarning?: boolean;
  onDismissGeminiWarning?: () => void;
  onComplete: (profile: UserProfile, configSelection: OnboardingConfigSelection) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({
  initialModeStyle,
  initialCameraMonitoring,
  showGeminiWarning = false,
  onDismissGeminiWarning,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [modeStyle, setModeStyle] = useState<ModeStyle>(initialModeStyle);
  const [enableCameraMonitoring, setEnableCameraMonitoring] = useState<boolean>(initialCameraMonitoring);

  const [data, setData] = useState<UserProfile>({
    name: '',
    major: '',
    weakness: '',
    ambition: '',
    enemy: '',
    additionalInfo: '',
  });
  const [error, setError] = useState<string | null>(null);

  const isNice = modeStyle === 'HAPPY';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const requiredFields: Array<keyof UserProfile> = isNice
      ? ['name', 'major', 'ambition']
      : ['name', 'major', 'weakness', 'ambition', 'enemy'];

    const allFilled = requiredFields.every((key) => data[key].trim().length > 0);
    if (!allFilled) {
      setError(
        isNice
          ? 'Please fill in your name, field of study, and goal to get started.'
          : 'Fill out all required fields before initializing. No shortcuts.'
      );
      return;
    }

    setError(null);
    onComplete(
      {
        name: data.name.trim(),
        major: data.major.trim(),
        weakness: data.weakness.trim(),
        ambition: data.ambition.trim(),
        enemy: data.enemy.trim(),
        additionalInfo: data.additionalInfo.trim(),
      },
      { modeStyle, enableCameraMonitoring }
    );
  };

  const inputClasses =
    'w-full bg-void-black/70 border border-border-subtle focus:border-danger-red/70 rounded-xl px-4 py-3 text-sm text-main outline-none transition-all placeholder:text-main/30 focus:ring-2 focus:ring-danger-red/20';

  return (
    <div className="relative h-screen w-full overflow-y-auto bg-void-black bg-grid-pattern text-main flex flex-col items-center justify-center p-6">
      {/* Ambient Radial Spotlight */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-700"
        style={{
          background: isNice
            ? 'radial-gradient(600px circle at 50% 0%, rgba(56, 189, 248, 0.14), transparent 70%)'
            : 'radial-gradient(600px circle at 50% 0%, var(--accent-soft), transparent 70%)',
        }}
      />

      <div className="relative z-10 w-full max-w-2xl my-auto py-6">
        {/* Top Bar & Progress */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5 select-none">
            <div className="w-8 h-8 rounded-xl bg-danger-red text-on-accent flex items-center justify-center">
              <Target size={17} strokeWidth={2.5} />
            </div>
            <span className="font-display font-extrabold tracking-tight text-lg text-main">
              LOCK IN
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span
                className={`h-1.5 rounded-full transition-all ${
                  step === 1 ? 'w-6 bg-danger-red' : 'w-2 bg-danger-red/50'
                }`}
              />
              <span
                className={`h-1.5 rounded-full transition-all ${
                  step === 2 ? 'w-6 bg-danger-red' : 'w-2 bg-border-strong'
                }`}
              />
            </div>
            <span className="text-xs font-mono text-main/50 ml-1">Step {step}/2</span>
          </div>
        </div>

        {showGeminiWarning && onDismissGeminiWarning && (
          <GeminiWarningBanner onDismiss={onDismissGeminiWarning} className="mb-4" />
        )}

        <div className="glass-panel rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/35">
          {step === 1 ? (
            <div className="space-y-6 animate-fade-in">
              <div className="space-y-2">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-main">
                  Choose Your Coaching Style
                </h1>
                <p className="text-sm text-main/60 leading-relaxed">
                  Decide how LOCK IN keeps you accountable. You can switch between Nice and Mean mode anytime from the header.
                </p>
              </div>

              {/* Nice vs Mean Mode Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setModeStyle('HAPPY')}
                  className={`text-left p-5 rounded-2xl border transition-all flex flex-col gap-3 cursor-pointer ${
                    isNice
                      ? 'border-sky-400/70 bg-sky-500/10 shadow-lg shadow-sky-500/10'
                      : 'border-border-subtle bg-void-black/45 hover:border-border-strong'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sky-400 font-display font-bold text-base">
                      <Heart size={18} /> Nice Mode
                    </span>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                        isNice
                          ? 'bg-sky-400 border-sky-400 text-slate-950'
                          : 'border-border-strong text-transparent'
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                  </div>
                  <p className="text-xs text-main/70 leading-relaxed">
                    Supportive mentor. Uplifting affirmations, gentle focus reminders, and refreshing break activities.
                  </p>
                  <ul className="text-[11px] text-main/55 space-y-1.5 pt-1 border-t border-border-subtle">
                    <li className="flex items-center gap-1.5">
                      <Sparkles size={12} className="text-sky-400 shrink-0" /> Positive AI encouragement
                    </li>
                    <li className="flex items-center gap-1.5">
                      <ShieldCheck size={12} className="text-sky-400 shrink-0" /> Calm refocus prompts
                    </li>
                  </ul>
                </button>

                <button
                  type="button"
                  onClick={() => setModeStyle('EVIL')}
                  className={`text-left p-5 rounded-2xl border transition-all flex flex-col gap-3 cursor-pointer ${
                    !isNice
                      ? 'border-danger-red/70 bg-danger-red/10 shadow-lg'
                      : 'border-border-subtle bg-void-black/45 hover:border-border-strong'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-danger-red font-display font-bold text-base">
                      <Flame size={18} /> Mean Mode
                    </span>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
                        !isNice
                          ? 'bg-danger-red border-danger-red text-on-accent'
                          : 'border-border-strong text-transparent'
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                  </div>
                  <p className="text-xs text-main/70 leading-relaxed">
                    Ruthless drill sergeant. Personalized roasts, aggressive alarms, and strict photo punishments if you fail.
                  </p>
                  <ul className="text-[11px] text-main/55 space-y-1.5 pt-1 border-t border-border-subtle">
                    <li className="flex items-center gap-1.5">
                      <Flame size={12} className="text-danger-red shrink-0" /> Brutal ego-driven roasts
                    </li>
                    <li className="flex items-center gap-1.5">
                      <ShieldCheck size={12} className="text-danger-red shrink-0" /> High-intensity alerts
                    </li>
                  </ul>
                </button>
              </div>

              {/* Webcam Monitoring Switch & Tracking Infographic */}
              <div className="rounded-2xl border border-border-subtle bg-void-black/45 overflow-hidden">
                <div
                  onClick={() => setEnableCameraMonitoring((prev) => !prev)}
                  role="switch"
                  aria-checked={enableCameraMonitoring}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setEnableCameraMonitoring((prev) => !prev);
                    }
                  }}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-surface-2/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-surface-2 border border-border-subtle flex items-center justify-center shrink-0">
                      <Camera size={17} className="text-main/80" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-main">
                          Webcam Focus Tracking
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-400/25 text-[10px] font-semibold text-emerald-400">
                          <Lock size={9} /> Local Only
                        </span>
                      </div>
                      <p className="text-xs text-main/50 mt-0.5">
                        {enableCameraMonitoring
                          ? 'Active during focus sessions (Eco mode)'
                          : 'Off — timer will run without camera checks'}
                      </p>
                    </div>
                  </div>
                  <div
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      enableCameraMonitoring ? 'bg-danger-red' : 'bg-border-strong'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        enableCameraMonitoring ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </div>
                </div>

                {/* Short How-Tracking-Works Infographic */}
                <div
                  className={`px-4 pb-4 pt-3 border-t border-border-subtle space-y-3 transition-opacity duration-200 ${
                    enableCameraMonitoring ? 'opacity-100' : 'opacity-60'
                  }`}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-main/45">
                    How Tracking Works
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Step 1: On-Device Signals */}
                    <div className="rounded-xl bg-surface-1/70 border border-border-subtle p-3 space-y-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-md bg-red-500/15 text-red-400 flex items-center justify-center">
                          <Smartphone size={11} />
                        </span>
                        <span className="w-5 h-5 rounded-md bg-amber-500/15 text-amber-400 flex items-center justify-center">
                          <User size={11} />
                        </span>
                        <span className="w-5 h-5 rounded-md bg-sky-500/15 text-sky-400 flex items-center justify-center">
                          <Eye size={11} />
                        </span>
                        <span className="text-[10px] font-mono text-main/40 ml-auto">01</span>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-main">On-Device Scan</div>
                        <p className="text-[11px] text-main/55 leading-snug mt-0.5">
                          Watches for phones, slouching &amp; looking away (desk notes are OK).
                        </p>
                      </div>
                    </div>

                    {/* Step 2: Integrity Bar */}
                    <div className="rounded-xl bg-surface-1/70 border border-border-subtle p-3 space-y-2">
                      <div className="flex items-center gap-2 h-5">
                        <div className="flex-1 h-2 rounded-full bg-void-black/80 overflow-hidden flex gap-0.5 p-0.5 border border-border-subtle">
                          <span className="h-full w-1/2 rounded-full bg-emerald-400" />
                          <span className="h-full w-1/4 rounded-full bg-amber-400" />
                          <span className="h-full w-1/4 rounded-full bg-red-500/45" />
                        </div>
                        <span className="text-[10px] font-mono text-main/40">02</span>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-main">Integrity Meter</div>
                        <p className="text-[11px] text-main/55 leading-snug mt-0.5">
                          Drains on distractions and refills automatically when you lock back in.
                        </p>
                      </div>
                    </div>

                    {/* Step 3: Refocus Alert */}
                    <div className="rounded-xl bg-surface-1/70 border border-border-subtle p-3 space-y-2">
                      <div className="flex items-center justify-between h-5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                            isNice
                              ? 'bg-sky-500/15 text-sky-400'
                              : 'bg-danger-red/15 text-danger-red'
                          }`}
                        >
                          <BellRing size={10} /> 0% Alert
                        </span>
                        <span className="text-[10px] font-mono text-main/40">03</span>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-main">Refocus Cue</div>
                        <p className="text-[11px] text-main/55 leading-snug mt-0.5">
                          {isNice
                            ? 'Triggers a gentle visual & audio reminder to bring you back.'
                            : 'Triggers a high-intensity alarm until your attention returns.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Privacy + Settings Note */}
                  <div className="flex items-center gap-2 text-[11px] text-main/55 pt-0.5">
                    <Settings size={12} className="text-main/45 shrink-0" />
                    <span>
                      Video never leaves your browser. You can turn tracking off or change power mode anytime in{' '}
                      <strong className="text-main/80 font-semibold">Settings</strong>.
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep(2);
                }}
                className="w-full h-12 rounded-2xl bg-danger-red hover:brightness-110 text-on-accent font-display font-bold text-base tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer"
                style={{ boxShadow: '0 8px 24px -6px var(--accent-glow)' }}
              >
                <span>Continue to Profile</span>
                <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 animate-fade-in">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep(1);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-main/55 hover:text-main transition-colors cursor-pointer"
              >
                <ArrowLeft size={14} /> Back to Mode Selection
              </button>

              <div className="space-y-1 pb-1">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-main">
                  {isNice ? 'Tell Us About Yourself' : 'Identity Interrogation'}
                </h1>
                <p className="text-xs sm:text-sm text-main/55">
                  {isNice
                    ? 'Used to personalize your encouragement messages.'
                    : 'Used to craft deeply personal psychological warfare.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-main/60 block">Your Name *</label>
                  <input
                    placeholder="Alex"
                    value={data.name}
                    className={inputClasses}
                    onChange={(e) => setData({ ...data, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-main/60 block">Major / Field *</label>
                  <input
                    placeholder="Computer Science"
                    value={data.major}
                    className={inputClasses}
                    onChange={(e) => setData({ ...data, major: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-main/60 block">
                  What do you want to achieve? *
                </label>
                <input
                  placeholder="Ace finals and land a summer internship"
                  value={data.ambition}
                  className={inputClasses}
                  onChange={(e) => setData({ ...data, ambition: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-main/60 block">
                    {isNice ? 'Habit to improve (optional)' : 'Biggest Weakness *'}
                  </label>
                  <input
                    placeholder={isNice ? 'Checking phone too often' : 'Procrastination / scrolling'}
                    value={data.weakness}
                    className={inputClasses}
                    onChange={(e) => setData({ ...data, weakness: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-main/60 block">
                    {isNice ? 'Role model / rival (optional)' : 'Rival / Enemy *'}
                  </label>
                  <input
                    placeholder={isNice ? 'Optional' : 'Name of your rival'}
                    value={data.enemy}
                    className={inputClasses}
                    onChange={(e) => setData({ ...data, enemy: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-main/60 block">
                  Additional Context (optional)
                </label>
                <textarea
                  placeholder="Upcoming exams, deadlines, or extra details..."
                  value={data.additionalInfo}
                  className={`${inputClasses} h-20 resize-none`}
                  onChange={(e) => setData({ ...data, additionalInfo: e.target.value })}
                />
              </div>

              {error && (
                <p className="text-xs text-red-400 font-semibold text-center bg-red-500/10 border border-red-500/25 rounded-xl py-2 px-3">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-12 rounded-2xl bg-danger-red hover:brightness-110 text-on-accent font-display font-bold text-base tracking-wide mt-2 transition-all cursor-pointer"
                style={{ boxShadow: '0 8px 24px -6px var(--accent-glow)' }}
              >
                {isNice ? 'Start Focusing' : 'Initialize Protocol'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
