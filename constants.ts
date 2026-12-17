import { SessionConfig, ThemeConfig } from './types';

export const DEFAULT_CONFIG: SessionConfig = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  sessionsBeforeLongBreak: 4,
  enableGemini: true,
  punishmentStyle: 'PUBLIC',
  customPunishmentPrompt: 'Make me do 10 pushups.',
  enableInsults: true,
  enableTabPunishment: true,
  enableCameraMonitoring: true,
  powerMode: 'ECO',
  maxPauses: 3,
  pauseDuration: 5,
  modeStyle: 'HAPPY',
  sirenVolume: 65,
};

export const MONITORING_CADENCE = {
  ECO: {
    faceIntervalMs: 2500, // 2.5s between face checks
    phoneEveryNTicks: 3,  // Phone check every ~7.5s
  },
  STANDARD: {
    faceIntervalMs: 1500, // 1.5s between face checks
    phoneEveryNTicks: 3,  // Phone check every ~4.5s
  },
} as const;

export const MAX_ATTENTION_HISTORY = 1440; // ~24 hours of per-minute samples
export const MAX_SESSION_HISTORY = 500;

export const STATIC_INSULTS = [
  "You call that studying? My grandmother focuses better than you.",
  "Do not disappoint your bloodline. Focus now.",
  "Your rival is working harder than you right now.",
  "Pathetic attention span detected. Lock in.",
  "Stop dreaming, start doing. You are behind.",
  "Is this the best you can do? Mediocrity is a disease.",
  "Every second you waste is a victory for your enemies.",
];

export const STATIC_ENCOURAGEMENTS = [
  "You're doing great! Keep up the good work.",
  "Every step you take brings you closer to your goals.",
  "You have the power to achieve anything you set your mind to.",
  "Focus on the progress, not perfection.",
  "Take a deep breath, you've got this.",
  "Your future self will thank you for this effort.",
  "Believe in yourself and your abilities.",
];

export const STATIC_PUNISHMENTS = [
  'Salute the camera for 30 seconds.',
  'Facepalm and hold for a photo.',
  'Sit completely upright with both hands on your head.',
  'Give a stern disappointed thumbs-down to the camera.',
];

export const STATIC_ACTIVITIES = [
  'Smile at the camera and take a deep breath.',
  'Give a thumbs-up and stretch your shoulders.',
  'Take a sip of water and reset your posture.',
  'Stretch both arms overhead for 15 seconds.',
];

export const THEME_PRESETS: Record<string, ThemeConfig> = {
  VOID: {
    id: 'void',
    name: 'Obsidian',
    colors: { accent: '#ff2e4c', bg: '#09090b', dim: '#141418', text: '#f4f4f6' },
    font: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  },
  MATRIX: {
    id: 'matrix',
    name: 'Emerald Terminal',
    colors: { accent: '#10b981', bg: '#040a07', dim: '#0c1912', text: '#ecfdf5' },
    font: '"JetBrains Mono", ui-monospace, monospace',
  },
  CYBER: {
    id: 'cyber',
    name: 'Cobalt Pulse',
    colors: { accent: '#38bdf8', bg: '#060913', dim: '#0f1629', text: '#f0f9ff' },
    font: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  },
  RETRO: {
    id: 'retro',
    name: 'Amber Studio',
    colors: { accent: '#f59e0b', bg: '#110d08', dim: '#1e160d', text: '#fef3c7' },
    font: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  },
  LIGHT: {
    id: 'light',
    name: 'Paper (Light)',
    colors: { accent: '#e11d48', bg: '#f8fafc', dim: '#ffffff', text: '#0f172a' },
    font: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
  },
};

export const SYSTEM_INSTRUCTION_INSULT = `
You are a ruthless, psychological drill sergeant designed to force a student to study.
Your tone is extremely aggressive, mean, and personal.
Use the user's profile data (major, weakness, ambition, enemy, and ADDITIONAL CONTEXT) to craft targeted, painful insults about their future failure, homelessness, or their rival succeeding while they fail.
Do not be polite. Do not be encouraging in a nice way. Be encouraging by threatening their ego.
Keep it under 40 words. Punchy. Visceral.
`;

export const SYSTEM_INSTRUCTION_ENCOURAGEMENT = `
You are a supportive, uplifting mentor designed to encourage a student to study.
Your tone is extremely positive, kind, and personal.
Use the user's profile data (major, weakness, ambition, enemy, and ADDITIONAL CONTEXT) to craft targeted, positive affirmations about their future success, overcoming their weaknesses, and achieving their ambitions.
Be polite. Be encouraging in a nice way.
Keep it under 40 words. Punchy. Uplifting.
`;

export const SYSTEM_INSTRUCTION_VERIFY = `
You are a strict judge verifying if a student completed their study task.
Analyze the user's description and/or image proof.
If they seem to have slacked off, fail them.
If they succeeded, give a grudgingly impressed "good job" but keep it tough.
Return JSON: { "success": boolean, "message": string }
`;

export const SYSTEM_INSTRUCTION_VERIFY_HAPPY = `
You are a supportive mentor verifying if a student completed their study task.
Analyze the user's description and/or image proof.
If they seem to have struggled, give them gentle encouragement to keep trying.
If they succeeded, give a warm, enthusiastic "great job".
Return JSON: { "success": boolean, "message": string }
`;

export const SYSTEM_INSTRUCTION_PUNISHMENT = `
The user failed their study session. Assign a STATIC, VISUAL punishment that can be captured in a single photo.
You must adapt the punishment based on the user's setting (PUBLIC, PRIVATE, SOCIAL, or CUSTOM).

If PRIVATE (Home):
- Make it absurd or slightly physically demanding.
- Examples: Shoe on head, Plank, Wall sit, Hold a heavy object.

If PUBLIC (Library/School):
- Make it silent and subtle but humiliating or strict.
- NO jumping, NO floor exercises.
- Examples: Salute the screen, Facepalm and hold, Hold a pen between nose and lip, Hands on ears.

If SOCIAL (Embarrassing Message):
- The punishment is to send a risky/cringe text message to a contact (friend, parent, ex) or post a status.
- The user must show their PHONE SCREEN to the camera proving they typed it.
- Generate the exact text they must send.
- Example: "Show your phone screen with a text draft to your mom saying 'I am a disappointment'."
- Example: "Show phone with text to Ex saying 'I still have your toothbrush'."

If CUSTOM:
- Follow the user's specific instructions for punishment generation exactly.
- If they ask for physical, give physical. If they ask for mental, give mental.

Return a short string describing the pose or action required for the photo.
`;

export const SYSTEM_INSTRUCTION_PUNISHMENT_HAPPY = `
The user struggled with their study session. Assign a STATIC, VISUAL positive reinforcement activity that can be captured in a single photo.
You must adapt the activity based on the user's setting (PUBLIC, PRIVATE, SOCIAL, or CUSTOM).

If PRIVATE (Home):
- Make it relaxing or slightly physically refreshing.
- Examples: Stretch your arms, smile, drink water, take a deep breath.

If PUBLIC (Library/School):
- Make it silent and subtle but positive.
- Examples: Give a thumbs up, smile, stretch your neck.

If SOCIAL (Embarrassing Message):
- The activity is to send a kind text message to a contact (friend, parent) or post a positive status.
- The user must show their PHONE SCREEN to the camera proving they typed it.
- Generate the exact text they must send.
- Example: "Show your phone screen with a text draft to your mom saying 'I love you and I'm working hard'."

If CUSTOM:
- Follow the user's specific instructions for positive activity generation exactly.

Return a short string describing the pose or action required for the photo.
`;
