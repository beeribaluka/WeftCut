// Taller or shorter rows, all at once. A preference of this computer.

import { create } from "zustand";

export const ROW_SCALES = [0.6, 0.75, 0.9, 1, 1.2, 1.4, 1.7] as const;
const KEY = "blink.timeline.rowScale";

function stored(): number {
  const value = Number(globalThis.localStorage?.getItem(KEY));
  return ROW_SCALES.includes(value as (typeof ROW_SCALES)[number]) ? value : 1;
}

export const useRowScale = create<{ scale: number }>(() => ({ scale: stored() }));

export function stepRowScale(direction: 1 | -1): void {
  const at = ROW_SCALES.indexOf(useRowScale.getState().scale as (typeof ROW_SCALES)[number]);
  const scale = ROW_SCALES[Math.min(ROW_SCALES.length - 1, Math.max(0, at + direction))]!;
  globalThis.localStorage?.setItem(KEY, String(scale));
  useRowScale.setState({ scale });
}
