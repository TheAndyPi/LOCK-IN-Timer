import { GoogleGenAI, Type } from '@google/genai';
import { InsultContent, ModeStyle, PunishmentStyle, UserProfile, VerificationResult } from '../types';
import {
  SYSTEM_INSTRUCTION_ENCOURAGEMENT,
  SYSTEM_INSTRUCTION_INSULT,
  SYSTEM_INSTRUCTION_PUNISHMENT,
  SYSTEM_INSTRUCTION_PUNISHMENT_HAPPY,
  SYSTEM_INSTRUCTION_VERIFY,
  SYSTEM_INSTRUCTION_VERIFY_HAPPY,
} from '../constants';

const MODEL_NAME = 'gemini-2.5-flash-lite';

let cachedAI: GoogleGenAI | null = null;

export const isGeminiConfigured = (): boolean => {
  const key = (process.env.API_KEY || '').trim();
  if (!key) return false;
  const lower = key.toLowerCase();
  return lower !== 'your_api_key_here' && lower !== 'placeholder_api_key';
};

const getAI = (): GoogleGenAI => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is missing. Set GEMINI_API_KEY in .env.local.');
  }
  if (!cachedAI) {
    cachedAI = new GoogleGenAI({ apiKey });
  }
  return cachedAI;
};

const stripDataUrlPrefix = (base64: string): { mimeType: string; data: string } => {
  const match = base64.match(/^data:(image\/[\w.+-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { mimeType: 'image/jpeg', data: base64 };
};

export const generateInsult = async (
  profile: UserProfile,
  currentTask: string,
  modeStyle: ModeStyle
): Promise<InsultContent & { failed?: boolean }> => {
  try {
    const ai = getAI();

    const prompt = `
User Profile:
Name: ${profile.name}
Major/Field: ${profile.major}
Weakness: ${profile.weakness}
Ambition: ${profile.ambition}
Rival/Enemy: ${profile.enemy}
Additional Context (Use this to be specific!): ${profile.additionalInfo || 'None'}

Current Task they should be doing: ${currentTask}

Generate a ${modeStyle === 'HAPPY' ? 'positive, uplifting affirmation' : 'brutal, personalized insult/threat'}.
`.trim();

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction: modeStyle === 'HAPPY' ? SYSTEM_INSTRUCTION_ENCOURAGEMENT : SYSTEM_INSTRUCTION_INSULT,
        temperature: 1.1,
      },
    });

    const fallback =
      modeStyle === 'HAPPY' ? 'You are doing great. Keep it up.' : 'You are wasting space. Get to work.';
    return { text: response.text?.trim() || fallback };
  } catch (error) {
    console.error('Message generation failed:', error);
    return {
      text:
        modeStyle === 'HAPPY'
          ? 'Stay steady and focused—you have got this.'
          : 'Work harder. Stay locked in.',
      failed: true,
    };
  }
};

export const verifyTaskCompletion = async (
  task: string,
  proofDescription: string,
  modeStyle: ModeStyle,
  proofImageBase64?: string
): Promise<VerificationResult> => {
  const ai = getAI();

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: `Task: ${task}\nUser Description: ${proofDescription || '(No text provided)'}` },
  ];

  if (proofImageBase64) {
    const { mimeType, data } = stripDataUrlPrefix(proofImageBase64);
    parts.push({ inlineData: { mimeType, data } });
  }

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: { parts },
    config: {
      systemInstruction: modeStyle === 'HAPPY' ? SYSTEM_INSTRUCTION_VERIFY_HAPPY : SYSTEM_INSTRUCTION_VERIFY,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          success: { type: Type.BOOLEAN },
          message: { type: Type.STRING },
        },
        required: ['success', 'message'],
      },
    },
  });

  try {
    const parsed = JSON.parse(response.text || '') as Partial<VerificationResult>;
    return {
      success: Boolean(parsed.success),
      message: parsed.message || (parsed.success ? 'Verified.' : 'Verification failed.'),
    };
  } catch {
    return { success: false, message: 'Could not parse verification response.' };
  }
};

export const generatePunishment = async (
  style: PunishmentStyle,
  modeStyle: ModeStyle,
  customPrompt?: string
): Promise<string> => {
  const ai = getAI();
  let prompt = `Generate a ${modeStyle === 'HAPPY' ? 'positive activity' : 'punishment'} for the setting: ${style}. Keep it verifiable in a single static photo.`;

  if (style === 'CUSTOM' && customPrompt) {
    prompt += `\n\nUSER CUSTOM RULES: ${customPrompt}`;
  }

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: modeStyle === 'HAPPY' ? SYSTEM_INSTRUCTION_PUNISHMENT_HAPPY : SYSTEM_INSTRUCTION_PUNISHMENT,
    },
  });

  return response.text?.trim() || (modeStyle === 'HAPPY' ? 'Smile at the camera.' : 'Salute the camera.');
};

export const verifyPunishment = async (
  proofImageBase64: string,
  expectedPunishment: string,
  modeStyle: ModeStyle
): Promise<boolean> => {
  try {
    const ai = getAI();
    const { mimeType, data } = stripDataUrlPrefix(proofImageBase64);

    const prompt =
      modeStyle === 'HAPPY'
        ? `The user was asked to perform this positive activity for a photo: "${expectedPunishment}". Does this image reasonably show the person performing it? Answer YES or NO.`
        : `The user was assigned this punishment pose/action for a photo: "${expectedPunishment}". Does this image reasonably show the person performing it? Answer YES or NO.`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [{ inlineData: { mimeType, data } }, { text: prompt }],
      },
      config: { temperature: 0 },
    });

    const text = response.text?.trim().toUpperCase() ?? '';
    return text.startsWith('YES') || /\bYES\b/.test(text);
  } catch (error) {
    console.error('Punishment verification failed:', error);
    return true; // Fail open so user isn't trapped on network error
  }
};
