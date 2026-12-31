export const CANVAS_RATIOS = [
  [9, 16], [16, 9], [1, 1], [4, 5], [3, 4], [4, 3], [2, 1], [21, 9], [2.35, 1], [1.85, 1],
] as const;

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);

/** A canvas of the asked shape whose shorter side keeps the current one's
 *  shorter side, so switching there and back changes nothing. */
export function canvasForRatio(
  current: { width: number; height: number },
  [w, h]: readonly [number, number],
): { width: number; height: number } {
  const short = Math.min(current.width, current.height);
  return w >= h
    ? { width: even((short * w) / h), height: even(short) }
    : { width: even(short), height: even((short * h) / w) };
}

export function isRatio(size: { width: number; height: number }, [w, h]: readonly [number, number]): boolean {
  return Math.abs(size.width / size.height - w / h) < 0.01;
}
