import './worker-polyfills';
import * as tf from '@tensorflow/tfjs';
import * as blazeface from '@tensorflow-models/blazeface';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import type { VisionStatus } from '../types';
import { analyzeFacePose } from '../utils/facePose';

type WorkerRequest =
  | { type: 'init' }
  | { type: 'infer'; id: number; bitmap: ImageBitmap; checkPhone: boolean; previousHasPhone: boolean };

type WorkerResponse =
  | { type: 'ready'; stage: 'face' | 'all'; backend: string }
  | { type: 'error'; message: string }
  | { type: 'result'; id: number; status: VisionStatus; inferMs: number };

let faceModel: blazeface.BlazeFaceModel | null = null;
let objModel: cocoSsd.ObjectDetection | null = null;
let initStarted = false;
let canvas: OffscreenCanvas | null = null;
let ctx: OffscreenCanvasRenderingContext2D | null = null;

const post = (msg: WorkerResponse) => {
  self.postMessage(msg);
};

const initModels = async () => {
  if (initStarted) {
    if (faceModel && objModel) post({ type: 'ready', stage: 'all', backend: tf.getBackend() || 'unknown' });
    else if (faceModel) post({ type: 'ready', stage: 'face', backend: tf.getBackend() || 'unknown' });
    return;
  }
  initStarted = true;

  try {
    // Prefer WebGL inside worker if available, otherwise fall back cleanly to CPU (never blocks UI thread)
    try {
      await tf.setBackend('webgl');
      await tf.ready();
    } catch {
      await tf.setBackend('cpu');
      await tf.ready();
    }

    const backend = tf.getBackend() || 'cpu';

    // Stage 1: Load lightweight BlazeFace FIRST so monitoring starts quickly without double shader stalls
    faceModel = await blazeface.load();
    post({ type: 'ready', stage: 'face', backend });

    // Stage 2: Load heavier COCO-SSD in the background after a brief yield
    await new Promise((r) => setTimeout(r, 150));
    objModel = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
    post({ type: 'ready', stage: 'all', backend });
  } catch (err) {
    initStarted = false;
    post({
      type: 'error',
      message: err instanceof Error ? err.message : 'Failed to initialize vision models',
    });
  }
};

const runInference = async (
  id: number,
  bitmap: ImageBitmap,
  checkPhone: boolean,
  previousHasPhone: boolean
) => {
  const startMs = performance.now();
  const status: VisionStatus = {
    isPresent: false,
    hasPhone: checkPhone && objModel ? false : previousHasPhone,
    isSlouching: false,
    isFacingAway: false,
  };

  let tensor: tf.Tensor3D | null = null;

  try {
    if (!faceModel) {
      post({ type: 'result', id, status, inferMs: performance.now() - startMs });
      return;
    }

    const width = bitmap.width;
    const height = bitmap.height;

    if (!canvas || canvas.width !== width || canvas.height !== height) {
      canvas = new OffscreenCanvas(width, height);
      ctx = canvas.getContext('2d', { willReadFrequently: true });
    }

    if (!ctx) {
      post({ type: 'result', id, status, inferMs: performance.now() - startMs });
      return;
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    tensor = tf.browser.fromPixels(imageData);

    // 1. Face Detection (Presence, Posture, Orientation)
    const faces = await faceModel.estimateFaces(tensor, false);
    if (faces.length > 0) {
      status.isPresent = true;

      const face = faces[0];
      const start = face.topLeft as [number, number];
      const end = face.bottomRight as [number, number];
      const landmarks = face.landmarks as number[][] | undefined;

      const pose = analyzeFacePose({
        topLeft: start,
        bottomRight: end,
        landmarks,
        frameHeight: height,
      });

      status.isSlouching = pose.isSlouching;
      status.isFacingAway = pose.isFacingAway;
    }

    // 2. Phone Detection (only on scheduled cadence & once COCO-SSD is ready)
    if (checkPhone && objModel) {
      const objects = await objModel.detect(tensor);
      status.hasPhone = objects.some((obj) => obj.class === 'cell phone' && obj.score > 0.5);
    }
  } catch (err) {
    console.warn('Worker inference error:', err);
  } finally {
    if (tensor) tensor.dispose();
    bitmap.close();
  }

  post({ type: 'result', id, status, inferMs: Math.round(performance.now() - startMs) });
};

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'init') {
    void initModels();
  } else if (msg.type === 'infer') {
    void runInference(msg.id, msg.bitmap, msg.checkPhone, msg.previousHasPhone);
  }
};
