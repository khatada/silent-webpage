export const harborArt = {
  background: 'art/harbor-background.png',
  boat: 'art/harbor-boat.png',
  width: 384,
  height: 256,
  boatWidth: 44,
  boatHeight: 9,
} as const;

export function harborLayout(width: number, height: number) {
  // Wide screens can borrow the empty outer edges without repeating the central town.
  const scale = Math.max(1, Math.ceil(height / harborArt.height), Math.ceil(width / (harborArt.width * 1.45)));
  const span = harborArt.width * scale;
  const x = Math.floor((width - span) / 2) - (width / span < 0.56 ? 6 * scale : 0);
  // Favor the pier without clipping the moon when the viewport has room.
  const y = Math.min(0, Math.max(Math.floor((height - harborArt.height * scale) * 0.68), 12 - 38 * scale));
  const boatScale = Math.max(1, Math.min(2, Math.floor(width / 480) + 1));
  return { scale, span, x, y, boatScale, waterline: Math.min(height - 2, y + 187 * scale) };
}

export function harborBoatState(seconds: number, width: number, boatWidth: number) {
  const cruise = 20, period = 34, first = 3.4;
  const phase = ((seconds + first) % period + period) % period;
  return {
    visible: phase < cruise,
    x: Math.round(-boatWidth + (width + boatWidth) * phase / cruise),
  };
}

/** Each strip follows its own slow wave; no rectangular opacity changes outside the selected reflection. */
export function harborReflectionShade(seconds: number, index: number) {
  return 0.35 * (0.5 + 0.5 * Math.sin(seconds * (0.98 + index * 0.12) + index * 2.1));
}
