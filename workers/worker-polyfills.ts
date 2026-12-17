// TensorFlow.js checks `window.atob` / `window` in some browser utilities even inside Web Workers.
// Pointing `globalThis.window` to `globalThis` (which natively provides `atob`, `fetch`, `performance`, etc.)
// lets TFJS run cleanly inside a dedicated module Web Worker without touching the main thread.
const g = globalThis as Record<string, unknown>;
if (typeof g.window === 'undefined') {
  g.window = globalThis;
}
