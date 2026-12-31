// Whether moving the pointer over the timeline shows that moment in the player.
// A preference of this computer.

import { create } from "zustand";

const KEY = "blink.timeline.hoverScrub";

export const useHoverScrub = create<{ on: boolean }>(() => ({ on: globalThis.localStorage?.getItem(KEY) === "on" }));

export const hoverScrubOn = (): boolean => useHoverScrub.getState().on;
export function toggleHoverScrub(): void {
  const on = !hoverScrubOn();
  globalThis.localStorage?.setItem(KEY, on ? "on" : "off");
  useHoverScrub.setState({ on });
}
