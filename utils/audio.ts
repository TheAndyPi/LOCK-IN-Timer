// Energy-efficient Web Audio engine:
// - Lazily initializes AudioContext on demand
// - Properly tracks and disconnects all nodes (no leaks)
// - Suspends AudioContext when idle so OS audio hardware can sleep

interface AlarmNodes {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  mod: OscillatorNode;
  modGain: GainNode;
  masterGain: GainNode;
}

let audioContext: AudioContext | null = null;
let activeAlarm: AlarmNodes | null = null;
let suspendTimer: ReturnType<typeof setTimeout> | null = null;
let alarmVolume = 0.65;

export const setAlarmVolume = (volumePercent: number) => {
  const clamped = Number.isFinite(volumePercent) ? Math.min(100, Math.max(0, volumePercent)) : 65;
  alarmVolume = clamped / 100;
  if (activeAlarm && audioContext) {
    if (audioContext.state === 'running') {
      activeAlarm.masterGain.gain.setTargetAtTime(alarmVolume, audioContext.currentTime, 0.015);
    } else {
      activeAlarm.masterGain.gain.value = alarmVolume;
    }
  }
};

const getAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioContext = new AudioCtx();
  }
  if (suspendTimer) {
    clearTimeout(suspendTimer);
    suspendTimer = null;
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {
      // Autoplay policy may block until user gesture; fail gracefully
    });
  }
  return audioContext;
};

const scheduleIdleSuspend = (delayMs: number) => {
  if (suspendTimer) clearTimeout(suspendTimer);
  suspendTimer = setTimeout(() => {
    if (!activeAlarm && audioContext && audioContext.state === 'running') {
      audioContext.suspend().catch(() => {});
    }
    suspendTimer = null;
  }, delayMs);
};

export const playAlarm = () => {
  if (activeAlarm) return; // Already playing
  const ctx = getAudioContext();
  if (!ctx) return;

  const masterGain = ctx.createGain();
  masterGain.gain.value = alarmVolume;
  masterGain.connect(ctx.destination);

  const osc1 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc1.frequency.value = 800;

  const osc2 = ctx.createOscillator();
  osc2.type = 'square';
  osc2.frequency.value = 1200;

  const mod = ctx.createOscillator();
  mod.type = 'sawtooth';
  mod.frequency.value = 8;

  const modGain = ctx.createGain();
  modGain.gain.value = 500;

  mod.connect(modGain);
  modGain.connect(osc1.frequency);
  modGain.connect(osc2.frequency);

  osc1.connect(masterGain);
  osc2.connect(masterGain);

  mod.start();
  osc1.start();
  osc2.start();

  activeAlarm = { osc1, osc2, mod, modGain, masterGain };
};

export const stopAlarm = () => {
  if (!activeAlarm) return;
  const { osc1, osc2, mod, modGain, masterGain } = activeAlarm;
  activeAlarm = null;

  for (const osc of [mod, osc1, osc2]) {
    try {
      osc.stop();
      osc.disconnect();
    } catch {
      // Ignore already-stopped oscillator errors
    }
  }
  try {
    modGain.disconnect();
    masterGain.disconnect();
  } catch {
    // Ignore disconnect errors
  }

  scheduleIdleSuspend(1500);
};

export const playSuccessChime = () => {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + i * 0.15;

    osc.type = 'sine';
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.2, start + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 1.5);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + 1.55);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  });

  scheduleIdleSuspend(2500);
};

export const playBreakEndChime = () => {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [440, 880]; // A4 -> A5

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + i * 0.2;

    osc.type = 'triangle';
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.2, start + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.8);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + 0.85);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  });

  scheduleIdleSuspend(1800);
};
