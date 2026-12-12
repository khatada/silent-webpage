import { eventRandom } from './event-random';

const eventSpacing = 8;
const eventJitter = 2;
const firstChange = (index: number, composition: number) =>
  0.4 + eventRandom(index, composition, 0, 20) * 2.4;
const eventStart = (event: number, index: number, composition: number) =>
  firstChange(index, composition) + event * eventSpacing
    + (event === 0 ? 0 : eventRandom(index, composition, event, 21) * eventJitter);

const startsLit = (index: number, composition: number) =>
  eventRandom(index, composition, 0, 23) >= 0.45;

/** A light coming on reads as a switch; a light going out lingers softly. */
export function residentialLightCycle(index: number, composition: number, event = 0) {
  const start = eventStart(event, index, composition);
  const turningOn = startsLit(index, composition) !== (event % 2 === 0);
  const variation = eventRandom(index, composition, event, 22);
  return {
    start,
    period: eventStart(event + 1, index, composition) - start,
    fade: turningOn ? 0.22 + variation * 0.16 : 1.2 + variation * 0.45,
  };
}

/** Stable timestamp-based light level: pauses, frame rate and resize never redraw the schedule. */
export function residentialLightBrightness(seconds: number, index: number, composition: number): number {
  const initial = startsLit(index, composition) ? 1 : 0;
  const first = firstChange(index, composition);
  if (!Number.isFinite(seconds) || seconds <= first) return initial;
  let event = Math.floor((seconds - first) / eventSpacing);
  if (seconds < eventStart(event, index, composition)) event--;
  const { start, fade } = residentialLightCycle(index, composition, event);
  const before = event % 2 === 0 ? initial : 1 - initial;
  const after = 1 - before;
  const amount = Math.max(0, Math.min(1, (seconds - start) / fade));
  const smooth = amount * amount * (3 - 2 * amount);
  return before + (after - before) * smooth;
}
