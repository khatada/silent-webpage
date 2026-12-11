import { eventRandom } from './event-random';

export const meteorTiming = { first: 3, interval: 28, duration: 2, fade: 0.45, peakAlpha: 1, jitter: 4 } as const;

export function meteorEvent(index: number) {
  if (index === 0) return { start: meteorTiming.first, peakAlpha: meteorTiming.peakAlpha };
  return {
    start: meteorTiming.first + index * meteorTiming.interval
      + (2 * eventRandom(0, 0, index, 41) - 1) * meteorTiming.jitter,
    peakAlpha: 0.75 + 0.2 * eventRandom(0, 0, index, 42),
  };
}

/** An occasional event derives entirely from the shared, pausable scene clock. */
export function meteorState(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < meteorTiming.first) return { progress: 0, alpha: 0 };
  // A flight fits entirely inside its nearest nominal interval, even at either jitter limit.
  const index = Math.round((seconds - meteorTiming.first) / meteorTiming.interval);
  const { start, peakAlpha } = meteorEvent(index);
  const phase = seconds - start;
  if (phase < 0 || phase >= meteorTiming.duration) return { progress: 0, alpha: 0 };
  const fade = Math.max(0, Math.min(1, phase / meteorTiming.fade,
    (meteorTiming.duration - phase) / meteorTiming.fade));
  return { progress: phase / meteorTiming.duration, alpha: peakAlpha * (fade * fade * (3 - 2 * fade)) };
}
