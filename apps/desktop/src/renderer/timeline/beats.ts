// The beats of a music file, drawn on its clips and offered as places to snap
// to. Shown per file, on request: reading them takes a moment, and only music
// has any. The choice is kept on this computer; the beats are read again.

import { create } from "zustand";
import { musicBeats, type LayerSummary } from "../ipc";
import { sourceIn, layerRateNumber } from "../layerTiming";
import { approximateTime } from "../timeMapping";

const KEY = "blink.timeline.beats";
export type Beats = { status: "reading" } | { status: "ready"; beatsUs: readonly number[] } | { status: "failed" };

const kept = (): string[] => {
  try { return JSON.parse(globalThis.localStorage?.getItem(KEY) ?? "[]") as string[]; } catch { return []; }
};

export const useBeats = create<{ shown: readonly string[]; byMedia: Readonly<Record<string, Beats>> }>(() => ({ shown: kept(), byMedia: {} }));

export const beatsShown = (mediaId: string): boolean => useBeats.getState().shown.includes(mediaId);

/** Reads a file's beats once; a second ask while reading changes nothing. */
export async function readBeats(mediaId: string): Promise<void> {
  if (useBeats.getState().byMedia[mediaId]) return;
  const put = (beats: Beats) => useBeats.setState((s) => ({ byMedia: { ...s.byMedia, [mediaId]: beats } }));
  put({ status: "reading" });
  try {
    const { beats_us } = await musicBeats(mediaId);
    put({ status: "ready", beatsUs: beats_us });
  } catch (error) {
    put({ status: "failed" });
    throw error;
  }
}

/** Shows or hides them. Rejects when the file has no beat to show, and then
 *  leaves them off. */
export async function toggleBeats(mediaId: string): Promise<void> {
  const show = !beatsShown(mediaId);
  const shown = useBeats.getState().shown.filter((id) => id !== mediaId);
  const next = show ? [...shown, mediaId] : shown;
  useBeats.setState((s) => {
    const { [mediaId]: had, ...others } = s.byMedia;
    return { shown: next, byMedia: had?.status === "failed" ? others : s.byMedia };
  });
  if (show) {
    try { await readBeats(mediaId); } catch (error) { useBeats.setState({ shown }); throw error; }
  }
  // About the last hundred files: the list is a convenience, not a record.
  globalThis.localStorage?.setItem(KEY, JSON.stringify(next.slice(-100)));
}

/** Where a clip's beats fall on its timeline, inside the clip. */
export function clipBeatsUs(layer: LayerSummary, beatsUs: readonly number[]): number[] {
  const from = approximateTime(sourceIn(layer.params));
  const rate = layerRateNumber(layer.params);
  if (!(rate > 0)) return [];
  return beatsUs.map((beat) => layer.t_start_us + (beat - from) / rate).filter((at) => at >= layer.t_start_us && at < layer.t_end_us);
}

/** The beats every shown clip of these offers. */
export function shownBeatsUs(layers: readonly LayerSummary[]): number[] {
  const { shown, byMedia } = useBeats.getState();
  if (shown.length === 0) return [];
  return layers.flatMap((layer) => {
    if (layer.params.kind !== "Audio" || !shown.includes(layer.params.media_id)) return [];
    const beats = byMedia[layer.params.media_id];
    return beats?.status === "ready" ? clipBeatsUs(layer, beats.beatsUs) : [];
  });
}
