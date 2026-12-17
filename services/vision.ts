import type { VisionStatus } from '../types';

type WorkerResponse =
  | { type: 'ready'; stage: 'face' | 'all'; backend: string }
  | { type: 'error'; message: string }
  | { type: 'result'; id: number; status: VisionStatus; inferMs: number };

let worker: Worker | null = null;
let faceReady = false;
let initPromise: Promise<boolean> | null = null;
let requestCounter = 0;

const pending = new Map<number, (status: VisionStatus) => void>();

const DEFAULT_STATUS: VisionStatus = {
  isPresent: false,
  hasPhone: false,
  isSlouching: false,
  isFacingAway: false,
};

export const isVisionLoaded = (): boolean => faceReady;

const getOrCreateWorker = (): Worker => {
  if (!worker) {
    worker = new Worker(new URL('../workers/vision.worker.ts', import.meta.url), {
      type: 'module',
    });
  }
  return worker;
};

export const loadModels = async (): Promise<boolean> => {
  if (faceReady) return true;
  if (initPromise) return initPromise;

  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
    console.warn('Web Worker / OffscreenCanvas unavailable; vision monitoring disabled.');
    return false;
  }

  initPromise = new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (!ok) initPromise = null;
      resolve(ok);
    };

    try {
      const w = getOrCreateWorker();

      w.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data;
        if (msg.type === 'ready') {
          if (msg.stage === 'face' || msg.stage === 'all') {
            faceReady = true;
            finish(true);
          }
        } else if (msg.type === 'error') {
          console.error('Vision worker error:', msg.message);
          finish(false);
        } else if (msg.type === 'result') {
          const cb = pending.get(msg.id);
          if (cb) {
            pending.delete(msg.id);
            cb(msg.status);
          }
        }
      };

      w.onerror = (err) => {
        console.error('Vision worker crashed:', err);
        disposeVision();
        finish(false);
      };

      w.postMessage({ type: 'init' });

      // Safety timeout so UI never hangs indefinitely if network/CDN stalls
      setTimeout(() => {
        if (!settled) {
          console.warn('Vision model initialization timed out.');
          finish(false);
        }
      }, 30_000);
    } catch (err) {
      console.error('Failed to spawn vision worker:', err);
      finish(false);
    }
  });

  return initPromise;
};

export const disposeVision = () => {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  faceReady = false;
  initPromise = null;
  pending.forEach((cb) => cb(DEFAULT_STATUS));
  pending.clear();
};

export interface MonitorOptions {
  checkPhone: boolean;
  previousHasPhone: boolean;
}

export const monitorUser = async (
  video: HTMLVideoElement,
  options: MonitorOptions
): Promise<VisionStatus> => {
  const fallback: VisionStatus = {
    isPresent: false,
    hasPhone: options.checkPhone ? false : options.previousHasPhone,
    isSlouching: false,
    isFacingAway: false,
  };

  if (!faceReady || !worker) return fallback;
  if (
    video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
    video.videoWidth === 0 ||
    video.videoHeight === 0
  ) {
    return fallback;
  }

  try {
    // Capture a compact 256x192 ImageBitmap and transfer ownership zero-copy to the worker
    const bitmap = await createImageBitmap(video, {
      resizeWidth: 256,
      resizeHeight: 192,
      resizeQuality: 'low',
    });

    const id = ++requestCounter;

    return await new Promise<VisionStatus>((resolve) => {
      const timeout = setTimeout(() => {
        pending.delete(id);
        resolve(fallback);
      }, 8_000);

      pending.set(id, (status) => {
        clearTimeout(timeout);
        resolve(status);
      });

      worker!.postMessage(
        {
          type: 'infer',
          id,
          bitmap,
          checkPhone: options.checkPhone,
          previousHasPhone: options.previousHasPhone,
        },
        [bitmap]
      );
    });
  } catch (error) {
    console.warn('Frame capture for vision worker failed:', error);
    return fallback;
  }
};
