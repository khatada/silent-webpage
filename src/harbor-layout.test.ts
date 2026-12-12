import { describe, expect, it } from 'vitest';
import { harborArt, harborBoatState, harborLayout, harborReflectionShade } from './harbor-layout';
import { initialScene } from './scene-choice';

describe('moonlit harbor', () => {
  it('keeps the lighthouse and moon inside representative PC and mobile crops', () => {
    for (const [width, height] of [[800, 600], [1440, 900], [320, 568], [390, 844], [844, 390], [2560, 1080]]) {
      const { x, y, scale, span, waterline } = harborLayout(width, height);
      expect(Number.isInteger(scale)).toBe(true);
      expect(Math.max(0, x)).toBeLessThanOrEqual(span * 0.225);
      for (const [a, b] of [[172, 87], [204, 48]]) {
        expect(x + a * scale).toBeGreaterThan(0);
        expect(x + a * scale).toBeLessThan(width);
        expect(y + b * scale).toBeGreaterThanOrEqual(0);
        expect(y + b * scale).toBeLessThan(height);
      }
      expect(waterline).toBeGreaterThan(y + 158 * scale);
      expect(waterline).toBeLessThan(height);
    }
  });
  it('lets the boat travel and leave the screen before resting', () => {
    const boatWidth = harborArt.boatWidth;
    const state = (s: number) => harborBoatState(s, 320, boatWidth);
    expect(state(0)).toEqual({ visible: true, x: 18 });
    expect(state(8).x).toBeGreaterThan(state(0).x);
    expect(state(17).visible).toBe(false);
    expect(state(25).visible).toBe(false);
    expect(state(34)).toEqual(state(0));
  });
  it('keeps reflection motion bounded and out of phase', () => {
    for (let i = 0; i < 12; i++) for (let t = 0; t <= 40; t += 0.1) {
      expect(harborReflectionShade(t, i)).toBeGreaterThanOrEqual(0);
      expect(harborReflectionShade(t, i)).toBeLessThanOrEqual(0.35);
    }
    expect(harborReflectionShade(1, 0)).not.toBe(harborReflectionShade(1, 1));
  });
});

describe('scene selection', () => {
  it('defaults to Tokyo, remembers a valid preference and honors direct links', () => {
    expect(initialScene('', null)).toBe('tokyo');
    expect(initialScene('?scene=invalid', 'harbor')).toBe('harbor');
    expect(initialScene('?scene=tokyo', 'harbor')).toBe('tokyo');
    expect(initialScene('?scene=harbor', 'tokyo')).toBe('harbor');
    expect(initialScene('', 'other')).toBe('tokyo');
  });
});
