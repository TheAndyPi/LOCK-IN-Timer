export enum AppMode {
  ONBOARDING = 'ONBOARDING',
  IDLE = 'IDLE',
  FOCUS = 'FOCUS',
  BREAK_SHORT = 'BREAK_SHORT',
  BREAK_LONG = 'BREAK_LONG',
  VERIFY_TASK = 'VERIFY_TASK',
  PUNISHMENT = 'PUNISHMENT',
}

export interface UserProfile {
  name: string;
  major: string;
  weakness: string;
  ambition: string;
  enemy: string;
  additionalInfo: string;
}

export type PunishmentStyle = 'PUBLIC' | 'PRIVATE' | 'SOCIAL' | 'CUSTOM';
export type ModeStyle = 'HAPPY' | 'EVIL';
export type PowerMode = 'ECO' | 'STANDARD';

export interface SessionConfig {
  focusDuration: number; // minutes
  shortBreakDuration: number; // minutes
  longBreakDuration: number; // minutes
  sessionsBeforeLongBreak: number;
  enableGemini: boolean;
  punishmentStyle: PunishmentStyle;
  customPunishmentPrompt?: string;
  enableInsults: boolean;
  enableTabPunishment: boolean;
  enableCameraMonitoring: boolean;
  powerMode: PowerMode;
  maxPauses: number;
  pauseDuration: number; // minutes
  modeStyle: ModeStyle;
  sirenVolume: number; // 0-100 percentage
}

export interface SessionState {
  mode: AppMode;
  timeLeft: number;
  currentTask: string;
  sessionCount: number;
  pausesLeft: number;
}

export interface SessionData {
  timestamp: number;
  duration: number; // seconds
  type: 'FOCUS' | 'BREAK';
  completed: boolean;
  task?: string;
}

export interface VerificationResult {
  success: boolean;
  message: string;
}

export interface InsultContent {
  text: string;
}

export interface VisionStatus {
  isPresent: boolean;
  hasPhone: boolean;
  isSlouching: boolean;
  isFacingAway: boolean;
}

export interface AttentionSample {
  timestamp: number;
  score: number;
}

export interface ThemeConfig {
  id: string;
  name: string;
  colors: {
    accent: string;
    bg: string;
    dim: string;
    text: string;
  };
  font: string;
}

export interface ToastMessage {
  id: number;
  key?: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}
