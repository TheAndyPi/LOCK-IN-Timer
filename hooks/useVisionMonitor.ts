import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { MONITORING_CADENCE } from '../constants';
import { AttentionSample, PowerMode, VisionStatus } from '../types';
import * as VisionService from '../services/vision';
import { playAlarm, stopAlarm } from '../utils/audio';

const INITIAL_STATUS: VisionStatus = {
  isPresent: true,
  hasPhone: false,
  isSlouching: false,
  isFacingAway: false,
};

interface UseVisionMonitorOptions {
  active: boolean;
  cameraActive: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
  powerMode: PowerMode;
  onAttentionSample: (sample: AttentionSample) => void;
}

export const useVisionMonitor = ({
  active,
  cameraActive,
  videoRef,
  powerMode,
  onAttentionSample,
}: UseVisionMonitorOptions) => {
  const [isVisionReady, setIsVisionReady] = useState(() => VisionService.isVisionLoaded());
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [visionStatus, setVisionStatus] = useState<VisionStatus>(INITIAL_STATUS);
  const [integrity, setIntegrity] = useState(100);

  const integrityRef = useRef(100);
  const hasPhoneRef = useRef(false);
  const consecutiveMissingRef = useRef(0);
  const attentionBufferRef = useRef<number[]>([]);
  const lastSampleTimeRef = useRef<number>(Date.now());
  const onSampleRef = useRef(onAttentionSample);
  onSampleRef.current = onAttentionSample;

  const resetMonitor = useCallback(() => {
    integrityRef.current = 100;
    hasPhoneRef.current = false;
    consecutiveMissingRef.current = 0;
    attentionBufferRef.current = [];
    lastSampleTimeRef.current = Date.now();
    setIntegrity(100);
    setVisionStatus(INITIAL_STATUS);
    stopAlarm();
  }, []);

  // Lazy-load TFJS models in Web Worker only when monitoring actually becomes active
  useEffect(() => {
    if (!active || isVisionReady) return;
    let cancelled = false;
    setIsLoadingModels(true);
    setVisionError(null);

    VisionService.loadModels().then((loaded) => {
      if (!cancelled) {
        setIsVisionReady(loaded);
        setIsLoadingModels(false);
        if (!loaded) {
          setVisionError('AI monitoring unavailable');
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [active, isVisionReady]);

  // Non-overlapping, visibility-aware adaptive monitoring loop
  useEffect(() => {
    if (!active || !cameraActive || !isVisionReady) {
      stopAlarm();
      return;
    }

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let tickCount = 0;
    consecutiveMissingRef.current = 0;

    const { faceIntervalMs, phoneEveryNTicks } = MONITORING_CADENCE[powerMode];
    // Scale penalties relative to a 1s baseline so grace period stays consistent across power modes
    const scale = faceIntervalMs / 1000;

    const scheduleNext = () => {
      if (cancelled) return;
      timeoutId = setTimeout(runTick, faceIntervalMs);
    };

    const runTick = async () => {
      if (cancelled) return;

      // Pause GPU/CPU inference while tab is backgrounded
      if (document.hidden) {
        scheduleNext();
        return;
      }

      const video = videoRef.current;
      if (!video) {
        scheduleNext();
        return;
      }

      const checkPhone = tickCount % phoneEveryNTicks === 0;
      tickCount += 1;

      const status = await VisionService.monitorUser(video, {
        checkPhone,
        previousHasPhone: hasPhoneRef.current,
      });

      if (cancelled) return;

      hasPhoneRef.current = status.hasPhone;
      setVisionStatus(status);

      if (status.isPresent) {
        consecutiveMissingRef.current = 0;
      } else {
        consecutiveMissingRef.current += 1;
      }

      // Allow a single missed frame as grace (e.g. briefly tilting sharply down at desk notes)
      const isSustainedMissing = !status.isPresent && consecutiveMissingRef.current >= 2;
      const isGood = status.isPresent && !status.hasPhone && !status.isSlouching && !status.isFacingAway;
      let next = integrityRef.current;

      if (isGood) {
        next = Math.min(100, next + 2 * scale);
      } else {
        if (isSustainedMissing) next -= 10 * scale;
        if (status.isSlouching) next -= 12 * scale;
        if (status.isFacingAway) next -= 5 * scale;
        if (status.hasPhone) next -= 50; // Phone penalty is immediate
      }

      const finalIntegrity = Math.max(0, Math.round(next));
      integrityRef.current = finalIntegrity;
      setIntegrity(finalIntegrity);

      if (finalIntegrity <= 0) {
        playAlarm();
      } else {
        stopAlarm();
      }

      // Collect per-minute attention average
      attentionBufferRef.current.push(finalIntegrity);
      const now = Date.now();
      if (now - lastSampleTimeRef.current >= 60_000) {
        const buf = attentionBufferRef.current;
        const avg = Math.round(buf.reduce((sum, val) => sum + val, 0) / (buf.length || 1));
        onSampleRef.current({ timestamp: now, score: avg });
        attentionBufferRef.current = [];
        lastSampleTimeRef.current = now;
      }

      scheduleNext();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !cancelled) {
        if (timeoutId) clearTimeout(timeoutId);
        timeoutId = setTimeout(runTick, 300);
      }
    };

    // Start first check shortly after camera settles
    timeoutId = setTimeout(runTick, 500);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopAlarm();
    };
  }, [active, cameraActive, isVisionReady, powerMode, videoRef]);

  return {
    integrity,
    visionStatus,
    isVisionReady,
    isLoadingModels,
    visionError,
    resetMonitor,
  };
};
