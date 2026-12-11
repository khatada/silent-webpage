import { describe, expect, it } from 'vitest';
import { meteorEvent, meteorState, meteorTiming } from './meteor-timing';

describe('occasional meteor scene timing', () => {
  it('preserves the first flight and has no light between passes', () => {
    for (const seconds of [-10, 0, 2.999, 5, 20, NaN, Infinity, -Infinity]) {
      expect(meteorState(seconds)).toEqual({ progress: 0, alpha: 0 });
    }
    expect(meteorState(3)).toEqual({ progress: 0, alpha: 0 });
    expect(meteorState(4)).toEqual({ progress: 0.5, alpha: 1 });
  });

  it('varies both the gap and brightness after the first flight without crowding the sky', () => {
    const gaps = new Set<number>();
    const peaks = new Set<number>();
    for (let index = 1; index <= 128; index++) {
      const { start, peakAlpha } = meteorEvent(index);
      const gap = start - meteorEvent(index - 1).start;
      gaps.add(Math.round(gap));
      peaks.add(Math.round(peakAlpha * 100));
      expect(gap).toBeGreaterThanOrEqual(20);
      expect(gap).toBeLessThanOrEqual(36);
      expect(peakAlpha).toBeGreaterThanOrEqual(0.75);
      expect(peakAlpha).toBeLessThanOrEqual(0.95);
      expect(meteorState(start - 0.001)).toEqual({ progress: 0, alpha: 0 });
      expect(meteorState(start + 1)).toEqual({ progress: 0.5, alpha: peakAlpha });
      expect(meteorState(start + meteorTiming.duration)).toEqual({ progress: 0, alpha: 0 });
    }
    expect(gaps.size).toBeGreaterThan(5);
    expect(peaks.size).toBeGreaterThan(5);
  });

  it('gently fades both endpoints without a bright flash, including later flights', () => {
    for (const index of [0, 1, 100_000]) {
      const { start, peakAlpha } = meteorEvent(index);
      expect(meteorState(start + 0.225).alpha).toBeCloseTo(peakAlpha / 2);
      expect(meteorState(start + 1.775).alpha).toBeCloseTo(peakAlpha / 2);
      expect(meteorState(start + 1.99999).alpha).toBeLessThan(0.000001);
      for (let phase = 0; phase < 2; phase += 0.01) {
        const state = meteorState(start + phase);
        expect(state.alpha).toBeGreaterThanOrEqual(0);
        expect(state.alpha).toBeLessThanOrEqual(peakAlpha);
        expect(state.progress).toBeCloseTo(phase / 2);
      }
    }
  });

  it('is deterministic when paused, resized or advanced by a large time jump', () => {
    const { start, peakAlpha } = meteorEvent(100_000);
    const frozen = meteorState(start + 1);
    expect(frozen).toEqual({ progress: 0.5, alpha: peakAlpha });
    expect(meteorState(4)).toEqual({ progress: 0.5, alpha: 1 });
    for (let update = 0; update < 20; update++) expect(meteorState(start + 1)).toEqual(frozen);
  });
});
