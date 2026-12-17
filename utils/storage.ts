import { DEFAULT_CONFIG, MAX_ATTENTION_HISTORY, MAX_SESSION_HISTORY, THEME_PRESETS } from '../constants';
import { AppMode, AttentionSample, SessionConfig, SessionData, SessionState, ThemeConfig, UserProfile } from '../types';

const KEYS = {
  LEGACY_DATA: 'lock_in_data',
  LEGACY_HEARTBEAT: 'lock_in_heartbeat',
  PROFILE: 'lock_in_profile',
  CONFIG: 'lock_in_config',
  THEME: 'lock_in_theme',
  HISTORY: 'lock_in_history',
  ATTENTION: 'lock_in_attention',
  PREFS: 'lock_in_prefs',
  SESSION: 'lock_in_session',
  ACTIVE_FOCUS: 'lock_in_active_focus',
} as const;

const safeGet = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeRemove = (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors (e.g. private mode / blocked storage)
  }
};

const safeParse = <T>(raw: string | null): T | null => {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

const safeSet = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`Failed to persist ${key}:`, e);
  }
};

export const sanitizeConfig = (raw?: Partial<SessionConfig> | null): SessionConfig => {
  const safeRaw = raw && typeof raw === 'object' ? raw : {};
  const merged = { ...DEFAULT_CONFIG, ...safeRaw };
  const clamp = (val: unknown, min: number, max: number, fallback: number) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.min(max, Math.max(min, Math.round(val))) : fallback;

  return {
    ...merged,
    focusDuration: clamp(merged.focusDuration, 1, 180, DEFAULT_CONFIG.focusDuration),
    shortBreakDuration: clamp(merged.shortBreakDuration, 1, 60, DEFAULT_CONFIG.shortBreakDuration),
    longBreakDuration: clamp(merged.longBreakDuration, 1, 120, DEFAULT_CONFIG.longBreakDuration),
    sessionsBeforeLongBreak: clamp(merged.sessionsBeforeLongBreak, 1, 12, DEFAULT_CONFIG.sessionsBeforeLongBreak),
    maxPauses: clamp(merged.maxPauses, 0, 20, DEFAULT_CONFIG.maxPauses),
    pauseDuration: clamp(merged.pauseDuration, 1, 30, DEFAULT_CONFIG.pauseDuration),
    sirenVolume: clamp(merged.sirenVolume, 0, 100, DEFAULT_CONFIG.sirenVolume),
    modeStyle: merged.modeStyle === 'EVIL' ? 'EVIL' : 'HAPPY',
    powerMode: merged.powerMode === 'STANDARD' ? 'STANDARD' : 'ECO',
    enableCameraMonitoring: typeof merged.enableCameraMonitoring === 'boolean' ? merged.enableCameraMonitoring : true,
    enableGemini: typeof merged.enableGemini === 'boolean' ? merged.enableGemini : true,
    enableInsults: typeof merged.enableInsults === 'boolean' ? merged.enableInsults : true,
    enableTabPunishment: typeof merged.enableTabPunishment === 'boolean' ? merged.enableTabPunishment : true,
  };
};

const sanitizeProfile = (raw: unknown): UserProfile | null => {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;
  return {
    name: obj.name,
    major: typeof obj.major === 'string' ? obj.major : '',
    weakness: typeof obj.weakness === 'string' ? obj.weakness : '',
    ambition: typeof obj.ambition === 'string' ? obj.ambition : '',
    enemy: typeof obj.enemy === 'string' ? obj.enemy : '',
    additionalInfo: typeof obj.additionalInfo === 'string' ? obj.additionalInfo : '',
  };
};

const sanitizeTheme = (raw: unknown): ThemeConfig => {
  if (!raw || typeof raw !== 'object') return THEME_PRESETS.VOID;
  const obj = raw as Partial<ThemeConfig>;
  if (
    !obj.colors ||
    typeof obj.colors.accent !== 'string' ||
    typeof obj.colors.bg !== 'string' ||
    typeof obj.colors.dim !== 'string' ||
    typeof obj.colors.text !== 'string' ||
    typeof obj.font !== 'string'
  ) {
    return THEME_PRESETS.VOID;
  }
  return {
    id: typeof obj.id === 'string' ? obj.id : 'custom',
    name: typeof obj.name === 'string' ? obj.name : 'Custom',
    colors: {
      accent: obj.colors.accent,
      bg: obj.colors.bg,
      dim: obj.colors.dim,
      text: obj.colors.text,
    },
    font: obj.font,
  };
};

const sanitizeSessionState = (raw: unknown): SessionState | null => {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<SessionState>;
  if (obj.mode !== AppMode.FOCUS) return null;
  if (typeof obj.timeLeft !== 'number' || !Number.isFinite(obj.timeLeft) || obj.timeLeft <= 0) return null;
  return {
    mode: AppMode.FOCUS,
    timeLeft: Math.round(obj.timeLeft),
    currentTask: typeof obj.currentTask === 'string' ? obj.currentTask : '',
    sessionCount: typeof obj.sessionCount === 'number' && Number.isFinite(obj.sessionCount) ? Math.max(0, Math.round(obj.sessionCount)) : 0,
    pausesLeft: typeof obj.pausesLeft === 'number' && Number.isFinite(obj.pausesLeft) ? Math.max(0, Math.round(obj.pausesLeft)) : DEFAULT_CONFIG.maxPauses,
  };
};

export interface HydratedState {
  profile: UserProfile | null;
  config: SessionConfig;
  theme: ThemeConfig;
  history: SessionData[];
  attentionHistory: AttentionSample[];
  statsPinned: boolean;
  sessionState: SessionState | null;
  hadDirtyFocusExit: boolean;
}

export const loadPersistedState = (): HydratedState => {
  // Migrate legacy monolithic storage if present and new keys aren't set yet
  const legacyRaw = safeGet(KEYS.LEGACY_DATA);
  if (legacyRaw && !safeGet(KEYS.PROFILE)) {
    const legacy = safeParse<{
      profile?: unknown;
      config?: Partial<SessionConfig>;
      theme?: unknown;
      history?: unknown;
      attentionHistory?: unknown;
      statsPinned?: unknown;
      sessionState?: unknown;
    }>(legacyRaw);

    if (legacy && typeof legacy === 'object') {
      const migratedProfile = sanitizeProfile(legacy.profile);
      if (migratedProfile) safeSet(KEYS.PROFILE, migratedProfile);
      if (legacy.config) safeSet(KEYS.CONFIG, sanitizeConfig(legacy.config));
      if (legacy.theme) safeSet(KEYS.THEME, sanitizeTheme(legacy.theme));
      if (Array.isArray(legacy.history)) safeSet(KEYS.HISTORY, legacy.history.slice(-MAX_SESSION_HISTORY));
      if (Array.isArray(legacy.attentionHistory)) {
        safeSet(KEYS.ATTENTION, legacy.attentionHistory.slice(-MAX_ATTENTION_HISTORY));
      }
      if (typeof legacy.statsPinned === 'boolean') safeSet(KEYS.PREFS, { statsPinned: legacy.statsPinned });
      const migratedSession = sanitizeSessionState(legacy.sessionState);
      if (migratedSession) safeSet(KEYS.SESSION, migratedSession);
    }
    safeRemove(KEYS.LEGACY_DATA);
  }

  const legacyHeartbeat = safeParse<{ mode?: string }>(safeGet(KEYS.LEGACY_HEARTBEAT));
  const activeFocusFlag = safeGet(KEYS.ACTIVE_FOCUS) === '1';
  const hadDirtyFocusExit = activeFocusFlag || legacyHeartbeat?.mode === 'FOCUS';
  if (legacyHeartbeat) {
    safeRemove(KEYS.LEGACY_HEARTBEAT);
  }

  const profile = sanitizeProfile(safeParse<unknown>(safeGet(KEYS.PROFILE)));
  const config = sanitizeConfig(safeParse<Partial<SessionConfig>>(safeGet(KEYS.CONFIG)));
  const theme = sanitizeTheme(safeParse<unknown>(safeGet(KEYS.THEME)));
  const rawHistory = safeParse<unknown>(safeGet(KEYS.HISTORY));
  const history = Array.isArray(rawHistory) ? (rawHistory as SessionData[]) : [];
  const rawAttention = safeParse<unknown>(safeGet(KEYS.ATTENTION));
  const attentionHistory = Array.isArray(rawAttention) ? (rawAttention as AttentionSample[]) : [];
  const prefs = safeParse<{ statsPinned?: boolean }>(safeGet(KEYS.PREFS));
  const sessionState = sanitizeSessionState(safeParse<unknown>(safeGet(KEYS.SESSION)));

  return {
    profile,
    config,
    theme,
    history,
    attentionHistory,
    statsPinned: Boolean(prefs?.statsPinned),
    sessionState,
    hadDirtyFocusExit,
  };
};

export const saveProfile = (profile: UserProfile) => safeSet(KEYS.PROFILE, profile);
export const saveConfig = (config: SessionConfig) => safeSet(KEYS.CONFIG, sanitizeConfig(config));
export const saveTheme = (theme: ThemeConfig) => safeSet(KEYS.THEME, theme);
export const saveHistory = (history: SessionData[]) => safeSet(KEYS.HISTORY, history.slice(-MAX_SESSION_HISTORY));
export const saveAttentionHistory = (attention: AttentionSample[]) =>
  safeSet(KEYS.ATTENTION, attention.slice(-MAX_ATTENTION_HISTORY));
export const savePrefs = (prefs: { statsPinned: boolean }) => safeSet(KEYS.PREFS, prefs);

export const saveSessionState = (session: SessionState | null) => {
  if (session) {
    safeSet(KEYS.SESSION, session);
  } else {
    safeRemove(KEYS.SESSION);
  }
};

export const setActiveFocusFlag = (active: boolean) => {
  try {
    if (active) {
      localStorage.setItem(KEYS.ACTIVE_FOCUS, '1');
    } else {
      localStorage.removeItem(KEYS.ACTIVE_FOCUS);
    }
  } catch {
    // Ignore storage errors
  }
};

export const clearAllData = () => {
  Object.values(KEYS).forEach((key) => safeRemove(key));
};
