// Geometry of a sound clip's volume line and fade handles.

/** The loudest and quietest the line reaches; the bottom is as good as silent. */
export const MAX_GAIN_DB = 20;
export const MIN_GAIN_DB = -60;
/** The longest fade a handle drags to. The details panel takes longer ones. */
export const MAX_FADE_US = 10_000_000;

// (dB, height from the bottom 0..1): most of the travel is where volume is
// usually set, with 0 dB a little above the middle.
const SCALE: readonly (readonly [number, number])[] = [
  [MIN_GAIN_DB, 0], [-30, 0.2], [0, 0.62], [MAX_GAIN_DB, 1],
];

function interpolate(value: number, from: 0 | 1): number {
  const to = from === 0 ? 1 : 0;
  const first = SCALE[0]!;
  const last = SCALE[SCALE.length - 1]!;
  if (value <= first[from]) return first[to];
  for (let i = 1; i < SCALE.length; i++) {
    const a = SCALE[i - 1]!;
    const b = SCALE[i]!;
    if (value <= b[from]) return a[to] + ((value - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
  }
  return last[to];
}

export const fractionOfGain = (db: number): number => interpolate(db, 0);

/** A dragged height as a volume: tenths of a dB, holding at 0 dB nearby. */
export function gainAtFraction(fraction: number): number {
  const db = Math.round(interpolate(fraction, 1) * 10) / 10;
  return Math.abs(db) < 0.8 ? 0 : db;
}

export const clampGain = (db: number): number => Math.min(MAX_GAIN_DB, Math.max(MIN_GAIN_DB, db));

/** A dragged fade length: never past the other fade or the clip, on a frame. */
export function fadeFromDrag(us: number, clipUs: number, otherFadeUs: number, fpsNum: number, fpsDen: number): number {
  const limit = Math.max(0, Math.min(MAX_FADE_US, clipUs - otherFadeUs));
  const frameUs = (1_000_000 * fpsDen) / fpsNum;
  const snapped = Math.round(Math.round(us / frameUs) * frameUs);
  return Math.max(0, Math.min(limit, snapped));
}
