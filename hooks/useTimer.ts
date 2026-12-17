import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';

interface UseCountdownTimerOptions {
  /** Whether the countdown is actively ticking. */
  active: boolean;
  /** Current remaining seconds (state managed by caller). */
  timeLeft: number;
  /** State setter for remaining seconds. */
  setTimeLeft: Dispatch<SetStateAction<number>>;
  /** Called once when countdown reaches 0. */
  onComplete: () => void;
  /** Key that changes when a brand new timer phase starts (e.g. mode). */
  phaseKey: string;
}

/**
 * Energy-efficient, drift-corrected countdown timer:
 * - Wakes up once per second (aligned to the exact next second boundary) instead of 200ms polling
 * - Immediately re-syncs on tab visibilitychange so background throttling never causes drift
 */
export const useCountdownTimer = ({
  active,
  timeLeft,
  setTimeLeft,
  onComplete,
  phaseKey,
}: UseCountdownTimerOptions) => {
  const endTimeRef = useRef<number>(0);
  const completedRef = useRef<boolean>(false);
  const onCompleteRef = useRef(onComplete);
  const latestTimeLeftRef = useRef(timeLeft);

  onCompleteRef.current = onComplete;
  latestTimeLeftRef.current = timeLeft;

  useEffect(() => {
    if (!active) return;

    completedRef.current = false;
    endTimeRef.current = Date.now() + latestTimeLeftRef.current * 1000;

    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const tick = () => {
      const remainingMs = endTimeRef.current - Date.now();
      const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));

      if (remainingSec <= 0) {
        setTimeLeft(0);
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
        return;
      }

      setTimeLeft((prev) => (prev === remainingSec ? prev : remainingSec));

      // Schedule next wakeup right after the next whole-second boundary (+20ms margin)
      const msToNextBoundary = (remainingMs % 1000) || 1000;
      timeoutId = setTimeout(tick, msToNextBoundary + 20);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !completedRef.current) {
        if (timeoutId) clearTimeout(timeoutId);
        tick();
      }
    };

    tick();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [active, phaseKey, setTimeLeft]);

  const adjustTime = useCallback(
    (deltaSeconds: number) => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev + deltaSeconds);
        if (active) {
          endTimeRef.current = Date.now() + next * 1000;
        }
        return next;
      });
    },
    [active, setTimeLeft]
  );

  return { adjustTime };
};
