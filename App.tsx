import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  STATIC_ACTIVITIES,
  STATIC_ENCOURAGEMENTS,
  STATIC_INSULTS,
  STATIC_PUNISHMENTS,
} from './constants';
import {
  AppMode,
  AttentionSample,
  InsultContent,
  SessionConfig,
  SessionData,
  ThemeConfig,
  ToastMessage,
  UserProfile,
} from './types';
import * as GeminiService from './services/gemini';
import { playBreakEndChime, playSuccessChime, setAlarmVolume, stopAlarm } from './utils/audio';
import {
  loadPersistedState,
  saveAttentionHistory,
  saveConfig,
  saveHistory,
  savePrefs,
  saveProfile,
  saveSessionState,
  saveTheme,
  setActiveFocusFlag,
} from './utils/storage';
import { formatTime, getContrastColor } from './utils/time';
import { useCamera } from './hooks/useCamera';
import { useCountdownTimer } from './hooks/useTimer';
import { useVisionMonitor } from './hooks/useVisionMonitor';
import { BreakView } from './components/BreakView';
import { FocusView } from './components/FocusView';
import { GeminiWarningBanner } from './components/GeminiWarningBanner';
import { Header } from './components/Header';
import { IdleView } from './components/IdleView';
import { Onboarding } from './components/Onboarding';
import { PunishmentView } from './components/PunishmentView';
import { SettingsModal } from './components/SettingsModal';
import { ToastContainer } from './components/Toast';

const Stats = lazy(() => import('./components/Stats').then((m) => ({ default: m.Stats })));
import { VerifyTaskView } from './components/VerifyTaskView';
import { VisualWarning } from './components/VisualWarning';
import { WebcamOverlay } from './components/WebcamOverlay';

const App: React.FC = () => {
  // Hydrate persisted state synchronously once on first render (no Onboarding flash)
  const initial = useMemo(() => loadPersistedState(), []);

  const initialMode: AppMode = (() => {
    if (!initial.profile) return AppMode.ONBOARDING;
    if (initial.hadDirtyFocusExit && initial.config.enableTabPunishment) {
      return AppMode.PUNISHMENT;
    }
    if (initial.sessionState?.mode === AppMode.FOCUS) {
      return AppMode.FOCUS;
    }
    return AppMode.IDLE;
  })();

  const restoredFocus = initial.sessionState?.mode === AppMode.FOCUS ? initial.sessionState : null;

  // Core state
  const [mode, setMode] = useState<AppMode>(initialMode);
  const [profile, setProfile] = useState<UserProfile | null>(initial.profile);
  const [config, setConfig] = useState<SessionConfig>(initial.config);
  const [theme, setTheme] = useState<ThemeConfig>(initial.theme);
  const [history, setHistory] = useState<SessionData[]>(initial.history);
  const [attentionHistory, setAttentionHistory] = useState<AttentionSample[]>(initial.attentionHistory);

  // Session & timer state
  const [timeLeft, setTimeLeft] = useState<number>(
    restoredFocus ? restoredFocus.timeLeft : initial.config.focusDuration * 60
  );
  const [isRunning, setIsRunning] = useState<boolean>(initialMode === AppMode.FOCUS);
  const [sessionCount, setSessionCount] = useState<number>(restoredFocus ? restoredFocus.sessionCount : 0);
  const [currentTask, setCurrentTask] = useState<string>(restoredFocus ? restoredFocus.currentTask : '');

  // Pause state
  const [isPaused, setIsPaused] = useState<boolean>(initialMode === AppMode.FOCUS);
  const [pausesLeft, setPausesLeft] = useState<number>(
    restoredFocus ? restoredFocus.pausesLeft : initial.config.maxPauses
  );
  const [pauseTimeLeft, setPauseTimeLeft] = useState<number>(initial.config.pauseDuration * 60);

  // UI state
  const [showSettings, setShowSettings] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statsPinned, setStatsPinned] = useState(initial.statsPinned);
  const [verifyCameraRequested, setVerifyCameraRequested] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Gemini connectivity state (auto-disables Gemini features when unavailable)
  const geminiConfigured = GeminiService.isGeminiConfigured();
  const [geminiDisconnected, setGeminiDisconnected] = useState<boolean>(() => !geminiConfigured);
  const [geminiWarningDismissed, setGeminiWarningDismissed] = useState<boolean>(false);
  const geminiEnabled = config.enableGemini && !geminiDisconnected;

  const markGeminiDisconnected = useCallback(() => {
    setGeminiDisconnected(true);
    setGeminiWarningDismissed(false);
  }, []);

  // Content & verification state
  const [insult, setInsult] = useState<InsultContent | null>(null);
  const [loadingMessage, setLoadingMessage] = useState(false);
  const [punishment, setPunishment] = useState<string>(
    initialMode === AppMode.PUNISHMENT ? 'YOU TRIED TO RUN. GENERATING PUNISHMENT...' : ''
  );
  const [snapshotPreview, setSnapshotPreview] = useState<string | null>(null);
  const [verifyText, setVerifyText] = useState('');
  const [verificationLoading, setVerificationLoading] = useState(false);

  // Ref for latest session state (used by beforeunload/pagehide without triggering effects every second)
  const latestSessionRef = useRef({ mode, timeLeft, currentTask, sessionCount, pausesLeft });
  latestSessionRef.current = { mode, timeLeft, currentTask, sessionCount, pausesLeft };

  // --- Toast helper ---
  const toastIdRef = useRef(0);
  const toastTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const lastModeToastRef = useRef<number>(0);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const pushToast = useCallback(
    (
      text: string,
      tone: ToastMessage['tone'] = 'info',
      options?: { key?: string; durationMs?: number }
    ) => {
      const id = ++toastIdRef.current;
      const durationMs = options?.durationMs ?? 4500;
      const key = options?.key;

      setToasts((prev) => {
        const filtered = key
          ? prev.filter((t) => {
              if (t.key === key) {
                const existingTimer = toastTimersRef.current.get(t.id);
                if (existingTimer) {
                  clearTimeout(existingTimer);
                  toastTimersRef.current.delete(t.id);
                }
                return false;
              }
              return true;
            })
          : prev;
        return [...filtered.slice(-3), { id, key, text, tone }];
      });

      const timer = setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissToastByKey = useCallback((key: string) => {
    setToasts((prev) =>
      prev.filter((t) => {
        if (t.key === key) {
          const timer = toastTimersRef.current.get(t.id);
          if (timer) {
            clearTimeout(timer);
            toastTimersRef.current.delete(t.id);
          }
          return false;
        }
        return true;
      })
    );
  }, []);

  // --- Camera & Vision (Energy-efficient: active ONLY when needed) ---
  const isMonitoringActive =
    mode === AppMode.FOCUS && isRunning && !isPaused && config.enableCameraMonitoring;

  const shouldCameraBeActive =
    isMonitoringActive ||
    mode === AppMode.PUNISHMENT ||
    (mode === AppMode.VERIFY_TASK && verifyCameraRequested);

  const { videoRef, cameraActive, cameraError, captureSnapshot } = useCamera(shouldCameraBeActive);

  const handleAttentionSample = useCallback((sample: AttentionSample) => {
    setAttentionHistory((prev) => [...prev, sample]);
  }, []);

  const { integrity, visionStatus, isLoadingModels, visionError, resetMonitor } = useVisionMonitor({
    active: isMonitoringActive,
    cameraActive,
    videoRef,
    powerMode: config.powerMode,
    onAttentionSample: handleAttentionSample,
  });

  // --- Motivation / Insult Generator ---
  const generateNewInsult = useCallback(async () => {
    if (!profile || !config.enableInsults) return;

    if (!geminiEnabled) {
      const pool = config.modeStyle === 'HAPPY' ? STATIC_ENCOURAGEMENTS : STATIC_INSULTS;
      setInsult({ text: pool[Math.floor(Math.random() * pool.length)] });
      return;
    }

    setLoadingMessage(true);
    const content = await GeminiService.generateInsult(profile, currentTask, config.modeStyle);
    if (content.failed) {
      markGeminiDisconnected();
    }
    setInsult({ text: content.text });
    setLoadingMessage(false);
  }, [profile, config.enableInsults, geminiEnabled, config.modeStyle, currentTask, markGeminiDisconnected]);

  // Trigger punishment generation if booted into PUNISHMENT from dirty exit
  useEffect(() => {
    if (initialMode !== AppMode.PUNISHMENT) return;

    const fallback =
      initial.config.modeStyle === 'HAPPY'
        ? STATIC_ACTIVITIES[0]
        : STATIC_PUNISHMENTS[0];

    if (initial.config.enableGemini && GeminiService.isGeminiConfigured()) {
      GeminiService.generatePunishment(
        initial.config.punishmentStyle,
        initial.config.modeStyle,
        initial.config.customPunishmentPrompt
      )
        .then(setPunishment)
        .catch(() => {
          markGeminiDisconnected();
          setPunishment(fallback);
        });
    } else {
      setPunishment(fallback);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Granular, low-frequency persistence (never writes on every timer tick!) ---
  useEffect(() => {
    if (profile) saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveConfig(config);
  }, [config]);

  useEffect(() => {
    setAlarmVolume(config.sirenVolume);
  }, [config.sirenVolume]);

  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveAttentionHistory(attentionHistory);
  }, [attentionHistory]);

  useEffect(() => {
    savePrefs({ statsPinned });
  }, [statsPinned]);

  // Persist session state only on state transitions and page unload/hide
  useEffect(() => {
    if (mode === AppMode.FOCUS) {
      saveSessionState({
        mode: AppMode.FOCUS,
        timeLeft: latestSessionRef.current.timeLeft,
        currentTask,
        sessionCount,
        pausesLeft,
      });
    } else if (mode !== AppMode.PUNISHMENT) {
      saveSessionState(null);
    }
  }, [mode, isPaused, currentTask, sessionCount, pausesLeft]);

  useEffect(() => {
    const flushSession = () => {
      const s = latestSessionRef.current;
      if (s.mode === AppMode.FOCUS) {
        saveSessionState(s);
      }
    };
    const onVisibility = () => {
      if (document.hidden) flushSession();
    };
    window.addEventListener('pagehide', flushSession);
    window.addEventListener('beforeunload', flushSession);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flushSession);
      window.removeEventListener('beforeunload', flushSession);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Anti-cheat flag (zero polling — just a boolean flag on state transition!)
  useEffect(() => {
    if (mode === AppMode.FOCUS && isRunning && !isPaused && config.enableTabPunishment) {
      setActiveFocusFlag(true);
    } else if (mode !== AppMode.PUNISHMENT) {
      setActiveFocusFlag(false);
    }
  }, [mode, isRunning, isPaused, config.enableTabPunishment]);

  // Apply Theme CSS variables
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--color-accent', theme.colors.accent);
    root.style.setProperty('--color-bg', theme.colors.bg);
    root.style.setProperty('--color-dim', theme.colors.dim);
    root.style.setProperty('--color-text', theme.colors.text);
    root.style.setProperty('--font-main', theme.font);
    root.style.setProperty('--color-accent-text', getContrastColor(theme.colors.accent));
  }, [theme]);

  // Update browser tab title during active sessions
  useEffect(() => {
    if (mode === AppMode.FOCUS || mode === AppMode.BREAK_SHORT || mode === AppMode.BREAK_LONG) {
      const prefix = mode === AppMode.FOCUS ? (isPaused ? 'PAUSED' : 'FOCUS') : 'BREAK';
      document.title = `[${formatTime(timeLeft)}] ${prefix} — LOCK IN`;
    } else {
      document.title = 'LOCK IN';
    }
  }, [mode, isPaused, timeLeft]);

  // Initial motivation message when starting a focus session
  useEffect(() => {
    if (mode === AppMode.FOCUS && isRunning && !isPaused && profile && !insult && config.enableInsults) {
      generateNewInsult();
    }
  }, [mode, isRunning, isPaused, profile, insult, config.enableInsults, generateNewInsult]);

  // --- Timer Completion ---
  const handleTimerComplete = useCallback(() => {
    setIsRunning(false);
    stopAlarm();
    setActiveFocusFlag(false);

    if (mode === AppMode.FOCUS) {
      playSuccessChime();
      const nextSessionCount = sessionCount + 1;
      setSessionCount(nextSessionCount);

      setHistory((prev) => [
        ...prev,
        {
          timestamp: Date.now(),
          duration: config.focusDuration * 60,
          type: 'FOCUS',
          completed: true,
          task: currentTask,
        },
      ]);

      if (nextSessionCount >= config.sessionsBeforeLongBreak) {
        setMode(AppMode.VERIFY_TASK);
        setVerifyCameraRequested(false);
        setSessionCount(0);
      } else {
        setMode(AppMode.BREAK_SHORT);
        setTimeLeft(config.shortBreakDuration * 60);
        setIsRunning(true);
      }
    } else if (mode === AppMode.BREAK_SHORT) {
      playBreakEndChime();
      resetMonitor();
      setMode(AppMode.FOCUS);
      setTimeLeft(config.focusDuration * 60);
      setIsRunning(true);
      setIsPaused(false);
      setPausesLeft(config.maxPauses);
      setInsult(null);
    } else if (mode === AppMode.BREAK_LONG) {
      playBreakEndChime();
      setMode(AppMode.IDLE);
      setCurrentTask('');
      setVerifyText('');
    }
  }, [mode, sessionCount, config, currentTask, resetMonitor]);

  // Main countdown timer (1 wakeup/sec, drift-corrected)
  const { adjustTime } = useCountdownTimer({
    active: isRunning && !isPaused,
    timeLeft,
    setTimeLeft,
    onComplete: handleTimerComplete,
    phaseKey: `${mode}-${sessionCount}`,
  });

  // Pause auto-resume countdown timer
  const handlePauseAutoResume = useCallback(() => {
    setIsPaused(false);
  }, []);

  useCountdownTimer({
    active: mode === AppMode.FOCUS && isRunning && isPaused,
    timeLeft: pauseTimeLeft,
    setTimeLeft: setPauseTimeLeft,
    onComplete: handlePauseAutoResume,
    phaseKey: `pause-${pausesLeft}`,
  });

  // --- Handlers ---
  const handleStartSession = () => {
    if (!currentTask.trim()) {
      pushToast("State your task first. Don't hide.", 'error');
      return;
    }

    resetMonitor();
    setMode(AppMode.FOCUS);
    setTimeLeft(config.focusDuration * 60);
    setIsRunning(true);
    setIsPaused(false);
    setSnapshotPreview(null);
    setInsult(null);
    setPausesLeft(config.maxPauses);
  };

  const handleTogglePause = () => {
    if (!isPaused && pausesLeft > 0) {
      setIsPaused(true);
      setPausesLeft((prev) => prev - 1);
      setPauseTimeLeft(config.pauseDuration * 60);
      stopAlarm();
    } else if (isPaused) {
      setIsPaused(false);
    }
  };

  const handleVerification = async (imageData?: string) => {
    if (!geminiEnabled) {
      setMode(AppMode.BREAK_LONG);
      setTimeLeft(config.longBreakDuration * 60);
      setIsRunning(true);
      setVerifyCameraRequested(false);
      return;
    }

    setVerificationLoading(true);
    try {
      const result = await GeminiService.verifyTaskCompletion(
        currentTask,
        verifyText,
        config.modeStyle,
        imageData
      );
      if (result.success) {
        pushToast(result.message, 'success');
        setMode(AppMode.BREAK_LONG);
        setTimeLeft(config.longBreakDuration * 60);
        setIsRunning(true);
        setVerifyCameraRequested(false);
      } else {
        pushToast(result.message, 'error');
        const punishmentTask = await GeminiService.generatePunishment(
          config.punishmentStyle,
          config.modeStyle,
          config.customPunishmentPrompt
        );
        setPunishment(punishmentTask);
        setMode(AppMode.PUNISHMENT);
        setVerifyCameraRequested(false);
      }
    } catch {
      markGeminiDisconnected();
      pushToast('Verification service unavailable—granting break.', 'info');
      setMode(AppMode.BREAK_LONG);
      setTimeLeft(config.longBreakDuration * 60);
      setIsRunning(true);
      setVerifyCameraRequested(false);
    } finally {
      setVerificationLoading(false);
      setSnapshotPreview(null);
    }
  };

  const handleCaptureWebcamForVerify = () => {
    if (!cameraActive) {
      setVerifyCameraRequested(true);
      pushToast('Camera enabled. Click Capture Webcam once ready.', 'info');
      return;
    }
    const img = captureSnapshot();
    if (!img) {
      pushToast('Camera frame not ready yet. Try again in a moment.', 'error');
      return;
    }
    handleVerification(img);
  };

  const handleRegeneratePunishment = async () => {
    const pool = config.modeStyle === 'HAPPY' ? STATIC_ACTIVITIES : STATIC_PUNISHMENTS;
    if (!geminiEnabled) {
      const alternatives = pool.filter((item) => item !== punishment);
      const next = alternatives[Math.floor(Math.random() * alternatives.length)] ?? pool[0];
      setPunishment(next);
      return;
    }

    setVerificationLoading(true);
    try {
      const next = await GeminiService.generatePunishment(
        config.punishmentStyle,
        config.modeStyle,
        config.customPunishmentPrompt
      );
      setPunishment(next);
    } catch {
      markGeminiDisconnected();
      const alternatives = pool.filter((item) => item !== punishment);
      setPunishment(alternatives[Math.floor(Math.random() * alternatives.length)] ?? pool[0]);
    } finally {
      setVerificationLoading(false);
    }
  };

  const handleResumeFromPunishment = () => {
    setMode(AppMode.FOCUS);
    setIsRunning(true);
    setIsPaused(true);
    setPauseTimeLeft(config.pauseDuration * 60);
    setPunishment('');
    setSnapshotPreview(null);
    setActiveFocusFlag(false);
  };

  const handlePunishmentVerify = async () => {
    if (!snapshotPreview) {
      const img = captureSnapshot();
      if (img) setSnapshotPreview(img);
      else pushToast('Camera not ready. Wait a second and try again.', 'error');
      return;
    }

    const completePunishment = () => {
      setHistory((prev) => [
        ...prev,
        {
          timestamp: Date.now(),
          duration: config.focusDuration * 60,
          type: 'FOCUS',
          completed: false,
          task: currentTask,
        },
      ]);
      setActiveFocusFlag(false);
      setMode(AppMode.IDLE);
      setSessionCount(0);
      setSnapshotPreview(null);
    };

    if (!geminiEnabled) {
      completePunishment();
      return;
    }

    setVerificationLoading(true);
    const valid = await GeminiService.verifyPunishment(snapshotPreview, punishment, config.modeStyle);
    setVerificationLoading(false);

    if (valid) {
      completePunishment();
      pushToast(
        config.modeStyle === 'HAPPY'
          ? "Activity verified! You may start fresh—you've got this."
          : 'Punishment verified. You may start over. Do not fail again.',
        'success'
      );
    } else {
      pushToast(
        config.modeStyle === 'HAPPY'
          ? "That didn't look quite right. Please try again."
          : "That didn't look like the punishment. Do it again.",
        'error'
      );
      setSnapshotPreview(null);
    }
  };

  const handleSaveAllSettings = useCallback(
    (newConfig: SessionConfig, newTheme: ThemeConfig, newProfile: UserProfile) => {
      setConfig((prev) => ({
        ...newConfig,
        // Preserve stored preference if API key isn't configured yet so adding a key later works seamlessly
        enableGemini: geminiConfigured ? newConfig.enableGemini : prev.enableGemini,
      }));
      if (geminiConfigured && newConfig.enableGemini) {
        setGeminiDisconnected(false);
      }
      setTheme(newTheme);
      setProfile(newProfile);
      if (mode === AppMode.IDLE) {
        setTimeLeft(newConfig.focusDuration * 60);
        setPausesLeft(newConfig.maxPauses);
      }
      pushToast('Settings applied.', 'success');
    },
    [geminiConfigured, mode, pushToast]
  );

  const toggleStatsPin = useCallback(() => {
    setStatsPinned((prev) => !prev);
    setShowStats(false);
  }, []);

  const handleSirenVolumeChange = useCallback((volume: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(volume)));
    setConfig((prev) => ({ ...prev, sirenVolume: clamped }));
  }, []);

  const toggleModeStyle = useCallback(() => {
    const nextStyle = config.modeStyle === 'HAPPY' ? 'EVIL' : 'HAPPY';
    setConfig((prev) => ({ ...prev, modeStyle: nextStyle }));
    setInsult(null);

    const now = Date.now();
    if (now - lastModeToastRef.current >= 30_000) {
      lastModeToastRef.current = now;
      pushToast(
        nextStyle === 'HAPPY' ? 'Switched to Nice Mode.' : 'Switched to Mean Mode.',
        'info',
        { key: 'mode-switch', durationMs: 2500 }
      );
    } else {
      dismissToastByKey('mode-switch');
    }
  }, [config.modeStyle, pushToast, dismissToastByKey]);

  // --- Views ---
  if (mode === AppMode.ONBOARDING) {
    return (
      <Onboarding
        initialModeStyle={config.modeStyle}
        initialCameraMonitoring={config.enableCameraMonitoring}
        showGeminiWarning={geminiDisconnected && !geminiWarningDismissed}
        onDismissGeminiWarning={() => setGeminiWarningDismissed(true)}
        onComplete={(p, selection) => {
          setProfile(p);
          setConfig((prev) => ({
            ...prev,
            modeStyle: selection.modeStyle,
            enableCameraMonitoring: selection.enableCameraMonitoring,
          }));
          setMode(AppMode.IDLE);
        }}
      />
    );
  }

  const ambientGradient =
    mode === AppMode.BREAK_SHORT || mode === AppMode.BREAK_LONG
      ? 'radial-gradient(700px circle at 50% 10%, rgba(16, 185, 129, 0.14), transparent 70%)'
      : config.modeStyle === 'HAPPY'
      ? 'radial-gradient(700px circle at 50% 0%, rgba(56, 189, 248, 0.12), transparent 70%)'
      : 'radial-gradient(700px circle at 50% 0%, var(--accent-soft), transparent 70%)';

  return (
    <div className="relative h-screen w-full flex flex-col bg-void-black bg-grid-pattern text-main transition-colors duration-300 overflow-hidden font-sans">
      {/* Subtle mode-aware ambient spotlight */}
      <div
        className="pointer-events-none fixed inset-0 transition-all duration-700"
        style={{ background: ambientGradient }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {integrity <= 0 && isMonitoringActive && <VisualWarning modeStyle={config.modeStyle} />}

      <WebcamOverlay
        visible={shouldCameraBeActive}
        videoRef={videoRef}
        cameraActive={cameraActive}
        cameraError={cameraError}
        isMonitoring={isMonitoringActive}
        isLoadingModels={isLoadingModels}
        visionError={visionError}
        integrity={integrity}
        visionStatus={visionStatus}
        powerMode={config.powerMode}
      />

      <Header
        modeStyle={config.modeStyle}
        sirenVolume={config.sirenVolume}
        onChangeSirenVolume={handleSirenVolumeChange}
        onToggleModeStyle={toggleModeStyle}
        onOpenSettings={() => setShowSettings(true)}
        onOpenStats={() => setShowStats(true)}
      />

      {geminiDisconnected && !geminiWarningDismissed && (
        <div className="relative z-20 px-4 sm:px-6 pt-1 shrink-0">
          <GeminiWarningBanner
            onDismiss={() => setGeminiWarningDismissed(true)}
            className="max-w-6xl mx-auto"
          />
        </div>
      )}

      {statsPinned && !showStats && (
        <div className="fixed top-22 left-5 z-40 animate-fade-in">
          <Suspense fallback={null}>
            <Stats
              history={history}
              attentionHistory={attentionHistory}
              isPinned
              onTogglePin={toggleStatsPin}
            />
          </Suspense>
        </div>
      )}

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-5 sm:p-6 overflow-y-auto">
        {mode === AppMode.IDLE && (
          <IdleView
            userName={profile?.name ?? 'User'}
            modeStyle={config.modeStyle}
            currentTask={currentTask}
            focusDuration={config.focusDuration}
            sessionsBeforeLongBreak={config.sessionsBeforeLongBreak}
            enableCameraMonitoring={config.enableCameraMonitoring}
            onTaskChange={setCurrentTask}
            onStart={handleStartSession}
          />
        )}

        {mode === AppMode.FOCUS && (
          <FocusView
            timeLeft={timeLeft}
            totalDuration={config.focusDuration * 60}
            currentTask={currentTask}
            sessionCount={sessionCount}
            sessionsBeforeLongBreak={config.sessionsBeforeLongBreak}
            isPaused={isPaused}
            pauseTimeLeft={pauseTimeLeft}
            pausesLeft={pausesLeft}
            enableInsults={config.enableInsults}
            modeStyle={config.modeStyle}
            insult={insult}
            loadingMessage={loadingMessage}
            onAdjustTime={adjustTime}
            onTogglePause={handleTogglePause}
            onSkip={handleTimerComplete}
            onRefreshInsult={generateNewInsult}
          />
        )}

        {(mode === AppMode.BREAK_SHORT || mode === AppMode.BREAK_LONG) && (
          <BreakView
            mode={mode}
            modeStyle={config.modeStyle}
            timeLeft={timeLeft}
            totalDuration={
              (mode === AppMode.BREAK_LONG ? config.longBreakDuration : config.shortBreakDuration) *
              60
            }
            onSkip={handleTimerComplete}
          />
        )}

        {mode === AppMode.VERIFY_TASK && (
          <VerifyTaskView
            currentTask={currentTask}
            verifyText={verifyText}
            verificationLoading={verificationLoading}
            cameraActive={cameraActive}
            onVerifyTextChange={setVerifyText}
            onVerifyWithImage={(img) => handleVerification(img)}
            onCaptureWebcamAndVerify={handleCaptureWebcamForVerify}
            onVerifyTextOnly={() => handleVerification()}
          />
        )}

        {mode === AppMode.PUNISHMENT && (
          <PunishmentView
            modeStyle={config.modeStyle}
            punishment={punishment}
            snapshotPreview={snapshotPreview}
            verificationLoading={verificationLoading}
            onCaptureSnapshot={() => {
              const img = captureSnapshot();
              if (img) setSnapshotPreview(img);
              else pushToast('Camera not ready yet. Try again in a second.', 'error');
            }}
            onClearSnapshot={() => setSnapshotPreview(null)}
            onSubmitProof={handlePunishmentVerify}
            onRegenerate={handleRegeneratePunishment}
            onResumeSession={handleResumeFromPunishment}
          />
        )}
      </main>

      {showSettings && profile && (
        <SettingsModal
          config={config}
          profile={profile}
          currentTheme={theme}
          geminiConnected={!geminiDisconnected}
          geminiConfigured={geminiConfigured}
          onSave={handleSaveAllSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showStats && (
        <Suspense fallback={null}>
          <Stats
            history={history}
            attentionHistory={attentionHistory}
            onClose={() => setShowStats(false)}
            onTogglePin={toggleStatsPin}
            isPinned={false}
          />
        </Suspense>
      )}
    </div>
  );
};

export default App;
