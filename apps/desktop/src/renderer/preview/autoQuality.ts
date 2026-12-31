// "Auto" preview quality: when playback falls behind, the next play decodes at
// half, then at a quarter. Turning it on, like picking a level by hand, starts
// again from there. The export never reads any of this.

import { create } from "zustand";
import { setAppSettings, useAppSettingsStore } from "../settings/appSettingsStore";

const KEY = "blink.preview.autoQuality";
const LOWER = { full: "half", half: "quarter", quarter: null } as const;
/** A skipped frame or two at the start of playing is the decoder warming up. */
const BEHIND = 5;

export const useAutoQuality = create<{ on: boolean }>(() => ({ on: globalThis.localStorage?.getItem(KEY) === "on" }));

export function setAutoQuality(on: boolean): void {
  globalThis.localStorage?.setItem(KEY, on ? "on" : "off");
  useAutoQuality.setState({ on });
  if (on) void setAppSettings({ playback_resolution: "full" }).catch(console.warn);
}

/** Told how a stretch of playing went, once it stops. */
export function playbackWent(framesBehind: number): void {
  if (!useAutoQuality.getState().on || framesBehind < BEHIND) return;
  const lower = LOWER[useAppSettingsStore.getState().settings.playback_resolution];
  if (lower) void setAppSettings({ playback_resolution: lower }).catch(console.warn);
}
