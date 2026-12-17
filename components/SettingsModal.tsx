import React, { useState } from 'react';
import {
  BatteryCharging,
  BrainCircuit,
  Camera,
  Edit3,
  Home,
  Library,
  MessageCircle,
  Palette,
  ShieldAlert,
  Sliders,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { THEME_PRESETS } from '../constants';
import { ModeStyle, PowerMode, SessionConfig, ThemeConfig, UserProfile } from '../types';
import { clearAllData, sanitizeConfig } from '../utils/storage';

interface SettingsModalProps {
  config: SessionConfig;
  profile: UserProfile;
  currentTheme: ThemeConfig;
  geminiConnected: boolean;
  geminiConfigured: boolean;
  onSave: (config: SessionConfig, theme: ThemeConfig, profile: UserProfile) => void;
  onClose: () => void;
}

const ToggleSwitch: React.FC<{
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}> = ({ checked, disabled = false, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => {
      if (!disabled) onChange(!checked);
    }}
    className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
      disabled
        ? 'bg-border-subtle opacity-50 cursor-not-allowed'
        : checked
        ? 'bg-danger-red cursor-pointer'
        : 'bg-border-strong cursor-pointer'
    }`}
  >
    <div
      className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-4' : 'translate-x-0'
      }`}
    />
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  config,
  profile,
  currentTheme,
  geminiConnected,
  geminiConfigured,
  onSave,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'protocol' | 'identity' | 'appearance'>('protocol');
  const [localConfig, setLocalConfig] = useState<SessionConfig>(() => ({
    ...config,
    enableGemini: config.enableGemini && geminiConnected,
  }));
  const [localTheme, setLocalTheme] = useState<ThemeConfig>(currentTheme);
  const [localProfile, setLocalProfile] = useState<UserProfile>(profile);
  const [confirmReset, setConfirmReset] = useState(false);

  const updateNumberField = (field: keyof SessionConfig, raw: string) => {
    const parsed = raw === '' ? 0 : Number(raw);
    if (!Number.isNaN(parsed)) {
      setLocalConfig((prev) => ({ ...prev, [field]: parsed }));
    }
  };

  const handleApply = () => {
    const cleanConfig = sanitizeConfig(localConfig);
    onSave(cleanConfig, localTheme, localProfile);
    onClose();
  };

  const handleFactoryReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    clearAllData();
    window.location.reload();
  };

  const inputClasses =
    'w-full bg-void-black/70 border border-border-subtle focus:border-danger-red/70 rounded-xl px-3.5 py-2.5 text-sm text-main outline-none transition-all focus:ring-2 focus:ring-danger-red/20';

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel rounded-3xl p-6 w-full max-w-lg shadow-2xl shadow-black/50 flex flex-col max-h-[88vh] animate-scale-in">
        {/* Header */}
        <div className="flex justify-between items-center mb-5">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-main">Settings</h2>
            <p className="text-xs text-main/50">Customize your timer, coaching style, and theme</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="h-9 w-9 rounded-xl hover:bg-surface-2 text-main/55 hover:text-main flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Segmented Tab Bar */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-void-black/60 border border-border-subtle mb-5">
          {(
            [
              { id: 'protocol', label: 'Protocol', Icon: Sliders },
              { id: 'identity', label: 'Identity', Icon: User },
              { id: 'appearance', label: 'Appearance', Icon: Palette },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`h-9 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === id
                  ? 'bg-surface-2 text-main shadow-sm border border-border-subtle'
                  : 'text-main/50 hover:text-main/80'
              }`}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="overflow-y-auto flex-1 pr-1 space-y-6">
          {activeTab === 'protocol' && (
            <div className="space-y-5">
              {/* Timer Configuration */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-main/45">
                  Timer Intervals
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-main/60 block mb-1">Focus (min)</label>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={localConfig.focusDuration || ''}
                      onChange={(e) => updateNumberField('focusDuration', e.target.value)}
                      className={`${inputClasses} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-main/60 block mb-1">Sessions / Cycle</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={localConfig.sessionsBeforeLongBreak || ''}
                      onChange={(e) => updateNumberField('sessionsBeforeLongBreak', e.target.value)}
                      className={`${inputClasses} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-main/60 block mb-1">Short Break (min)</label>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={localConfig.shortBreakDuration || ''}
                      onChange={(e) => updateNumberField('shortBreakDuration', e.target.value)}
                      className={`${inputClasses} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-main/60 block mb-1">Long Break (min)</label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={localConfig.longBreakDuration || ''}
                      onChange={(e) => updateNumberField('longBreakDuration', e.target.value)}
                      className={`${inputClasses} font-mono`}
                    />
                  </div>
                </div>
              </div>

              {/* Pause Logic */}
              <div className="space-y-3 pt-2 border-t border-border-subtle">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-main/45">
                  Pause Allowance
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-main/60 block mb-1">Max Pauses</label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={localConfig.maxPauses}
                      onChange={(e) => updateNumberField('maxPauses', e.target.value)}
                      className={`${inputClasses} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-main/60 block mb-1">Pause Duration (min)</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={localConfig.pauseDuration || ''}
                      onChange={(e) => updateNumberField('pauseDuration', e.target.value)}
                      className={`${inputClasses} font-mono`}
                    />
                  </div>
                </div>
              </div>

              {/* Punishment Style */}
              <div className="space-y-2.5 pt-2 border-t border-border-subtle">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-main/45">
                  {localConfig.modeStyle === 'HAPPY' ? 'Activity Context' : 'Punishment Context'}
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'PUBLIC', label: 'Library', sub: 'Subtle, silent', Icon: Library },
                      { id: 'PRIVATE', label: 'Home', sub: 'Physical, active', Icon: Home },
                      { id: 'SOCIAL', label: 'Social', sub: 'Text message', Icon: MessageCircle },
                      { id: 'CUSTOM', label: 'Custom', sub: 'User defined', Icon: Edit3 },
                    ] as const
                  ).map(({ id, label, sub, Icon }) => {
                    const active = localConfig.punishmentStyle === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setLocalConfig({ ...localConfig, punishmentStyle: id })}
                        className={`p-3 rounded-2xl border flex items-center gap-3 text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-danger-red/12 border-danger-red/70 text-main'
                            : 'bg-void-black/45 border-border-subtle text-main/65 hover:border-border-strong'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            active ? 'bg-danger-red text-on-accent' : 'bg-surface-2 text-main/60'
                          }`}
                        >
                          <Icon size={15} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-semibold block text-main">{label}</span>
                          <span className="text-[11px] text-main/45 block truncate">{sub}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {localConfig.punishmentStyle === 'CUSTOM' && (
                  <div className="mt-2 animate-fade-in">
                    <textarea
                      value={localConfig.customPunishmentPrompt || ''}
                      onChange={(e) =>
                        setLocalConfig({ ...localConfig, customPunishmentPrompt: e.target.value })
                      }
                      placeholder="E.g. Make me do 10 pushups..."
                      className={`${inputClasses} h-16 resize-none text-xs`}
                    />
                  </div>
                )}
              </div>

              {/* Toggles */}
              <div className="pt-3 border-t border-border-subtle space-y-3">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-main/45">
                  Features &amp; Safeguards
                </h3>

                <div className="flex items-center justify-between gap-3 py-1">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-main/85">
                    <Palette size={16} className="text-main/55" /> Coaching Tone
                  </span>
                  <select
                    value={localConfig.modeStyle}
                    onChange={(e) =>
                      setLocalConfig({ ...localConfig, modeStyle: e.target.value as ModeStyle })
                    }
                    className="bg-void-black/70 border border-border-subtle rounded-xl px-3 py-1.5 text-xs font-medium text-main outline-none focus:border-danger-red"
                  >
                    <option value="HAPPY">Nice (Supportive)</option>
                    <option value="EVIL">Mean (Aggressive)</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-3 py-1">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-main/85">
                    <Camera size={16} className="text-main/55" /> Webcam AI Monitoring
                  </span>
                  <ToggleSwitch
                    checked={localConfig.enableCameraMonitoring}
                    onChange={(checked) =>
                      setLocalConfig({ ...localConfig, enableCameraMonitoring: checked })
                    }
                  />
                </div>

                {localConfig.enableCameraMonitoring && (
                  <div className="flex items-center justify-between gap-3 py-1 pl-6">
                    <span className="flex items-center gap-2 text-xs font-medium text-main/65">
                      <BatteryCharging size={15} className="text-main/50" /> Vision Power Mode
                    </span>
                    <select
                      value={localConfig.powerMode}
                      onChange={(e) =>
                        setLocalConfig({ ...localConfig, powerMode: e.target.value as PowerMode })
                      }
                      className="bg-void-black/70 border border-border-subtle rounded-xl px-3 py-1.5 text-xs text-main outline-none focus:border-danger-red"
                    >
                      <option value="ECO">Eco (Low Battery)</option>
                      <option value="STANDARD">Standard (Faster)</option>
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 py-1">
                  <div className="min-w-0">
                    <span className="flex items-center gap-2.5 text-sm font-medium text-main/85">
                      <BrainCircuit size={16} className="text-main/55 shrink-0" /> Gemini AI Features
                    </span>
                    {!geminiConfigured ? (
                      <span className="text-[11px] text-amber-400/85 block pl-6.5 mt-0.5">
                        API not connected — auto-disabled
                      </span>
                    ) : !geminiConnected ? (
                      <span className="text-[11px] text-amber-400/85 block pl-6.5 mt-0.5">
                        Connection failed — auto-disabled (toggle to retry)
                      </span>
                    ) : null}
                  </div>
                  <ToggleSwitch
                    checked={geminiConfigured && localConfig.enableGemini}
                    disabled={!geminiConfigured}
                    onChange={(checked) => setLocalConfig({ ...localConfig, enableGemini: checked })}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 py-1">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-main/85">
                    <MessageCircle size={16} className="text-main/55" />
                    {localConfig.modeStyle === 'HAPPY' ? 'Encouragements' : 'Insults'}
                  </span>
                  <ToggleSwitch
                    checked={localConfig.enableInsults}
                    onChange={(checked) => setLocalConfig({ ...localConfig, enableInsults: checked })}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 py-1">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-main/85">
                    {localConfig.sirenVolume === 0 ? (
                      <VolumeX size={16} className="text-main/45" />
                    ) : (
                      <Volume2 size={16} className="text-main/55" />
                    )}
                    Siren Volume
                  </span>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={localConfig.sirenVolume}
                      onChange={(e) =>
                        setLocalConfig({ ...localConfig, sirenVolume: Number(e.target.value) })
                      }
                      aria-label="Siren volume"
                      className="w-28 h-1.5 accent-danger-red cursor-pointer"
                    />
                    <span className="w-9 text-right text-xs font-mono text-main/70 tabular-nums">
                      {localConfig.sirenVolume}%
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 py-1">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-main/85">
                    <ShieldAlert size={16} className="text-main/55" /> Tab Closure{' '}
                    {localConfig.modeStyle === 'HAPPY' ? 'Activity' : 'Punishment'}
                  </span>
                  <ToggleSwitch
                    checked={localConfig.enableTabPunishment}
                    onChange={(checked) =>
                      setLocalConfig({ ...localConfig, enableTabPunishment: checked })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'identity' && (
            <div className="space-y-3.5">
              {(
                [
                  { key: 'name', label: 'Name' },
                  { key: 'major', label: 'Major / Field' },
                  { key: 'ambition', label: 'Ambition / Goal' },
                  { key: 'weakness', label: 'Weakness' },
                  { key: 'enemy', label: 'Rival / Enemy' },
                ] as const
              ).map(({ key, label }) => (
                <div key={key}>
                  <label className="text-xs font-medium text-main/60 block mb-1">{label}</label>
                  <input
                    className={inputClasses}
                    value={localProfile[key]}
                    onChange={(e) => setLocalProfile({ ...localProfile, [key]: e.target.value })}
                  />
                </div>
              ))}
              <div>
                <label className="text-xs font-medium text-main/60 block mb-1">
                  Additional Context
                </label>
                <textarea
                  className={`${inputClasses} h-24 resize-none`}
                  value={localProfile.additionalInfo}
                  onChange={(e) =>
                    setLocalProfile({ ...localProfile, additionalInfo: e.target.value })
                  }
                />
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6">
              {/* Visual Theme Swatches */}
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-main/45 block mb-2.5">
                  Theme Presets
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {Object.values(THEME_PRESETS).map((preset) => {
                    const active = localTheme.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setLocalTheme(preset)}
                        className={`p-3 rounded-2xl text-left border transition-all flex items-center gap-3 cursor-pointer ${
                          active
                            ? 'border-danger-red bg-danger-red/10 text-main'
                            : 'border-border-subtle bg-void-black/45 text-main/70 hover:border-border-strong'
                        }`}
                      >
                        {/* Swatch Preview */}
                        <div
                          className="w-8 h-8 rounded-xl border border-white/15 flex items-center justify-center shrink-0 shadow-inner"
                          style={{ backgroundColor: preset.colors.bg }}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full"
                            style={{ backgroundColor: preset.colors.accent }}
                          />
                        </div>
                        <span className="text-xs font-semibold truncate">{preset.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Colors & Font */}
              <div className="space-y-3 pt-4 border-t border-border-subtle">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-main/45 block">
                  Custom Palette
                </label>

                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { key: 'accent', label: 'Accent' },
                      { key: 'bg', label: 'Background' },
                      { key: 'text', label: 'Text' },
                    ] as const
                  ).map(({ key, label }) => (
                    <label
                      key={key}
                      className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-void-black/45 border border-border-subtle cursor-pointer hover:border-border-strong transition-colors"
                    >
                      <input
                        type="color"
                        value={localTheme.colors[key]}
                        onChange={(e) =>
                          setLocalTheme({
                            ...localTheme,
                            id: 'custom',
                            colors: { ...localTheme.colors, [key]: e.target.value },
                          })
                        }
                        className="w-8 h-8 rounded-lg bg-transparent border-0 cursor-pointer"
                      />
                      <span className="text-[11px] font-medium text-main/70">{label}</span>
                    </label>
                  ))}
                </div>

                <div className="pt-2">
                  <label className="text-xs font-medium text-main/60 block mb-1.5">
                    Typography
                  </label>
                  <select
                    value={localTheme.font}
                    onChange={(e) =>
                      setLocalTheme({
                        ...localTheme,
                        id: 'custom',
                        font: e.target.value,
                      })
                    }
                    className={inputClasses}
                  >
                    <option value='"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif'>
                      Plus Jakarta Sans (Modern Default)
                    </option>
                    <option value='"JetBrains Mono", ui-monospace, monospace'>
                      JetBrains Mono (Technical)
                    </option>
                    <option value='ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'>
                      System Monospace
                    </option>
                    <option value="Georgia, serif">Editorial Serif</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-5 pt-4 border-t border-border-subtle space-y-2.5">
          <button
            onClick={handleApply}
            className="w-full h-11 rounded-2xl bg-danger-red hover:brightness-110 text-on-accent font-display font-bold text-sm tracking-wide transition-all cursor-pointer"
            style={{ boxShadow: '0 8px 20px -6px var(--accent-glow)' }}
          >
            Save Changes
          </button>

          <button
            onClick={handleFactoryReset}
            className={`w-full h-9 rounded-xl flex items-center justify-center gap-2 font-semibold text-xs border transition-colors cursor-pointer ${
              confirmReset
                ? 'bg-red-600 text-white border-red-500'
                : 'bg-red-500/8 hover:bg-red-500/15 text-red-400 border-red-500/20'
            }`}
          >
            <Trash2 size={13} />
            {confirmReset ? 'Click Again to Permanently Wipe All Data' : 'Factory Reset Data'}
          </button>
        </div>
      </div>
    </div>
  );
};
