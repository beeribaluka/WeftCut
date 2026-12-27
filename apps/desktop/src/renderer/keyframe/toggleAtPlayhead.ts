// The toolbar's keyframe button: one press pins the selected clip's main
// properties at the playhead, the next removes those keys. One undo step.

import type { AnimTrack, LayerSummary } from "../ipc";
import { resolveAnimated } from "../render/animated";
import { keyTimeUs } from "../../shared/keyframe";
import { readLayerParamTrack } from "./channels";
import { removeKeyframe, upsertKeyframe } from "./edits";

const TRANSFORM: readonly [key: string, fallback: number][] = [
  ["x", 0], ["y", 0], ["scale_x", 1], ["scale_y", 1], ["rotation_deg", 0], ["opacity", 1],
];
const SOUND: readonly [key: string, fallback: number][] = [["gain_db", 0]];

type Entry = [layerId: string, paramKey: string, track: AnimTrack<number>];

/** The properties this clip can be keyed on here, with their current tracks. */
function tracksOf(layer: LayerSummary): { key: string; fallback: number; track: AnimTrack<number> }[] {
  const keys = layer.params.kind === "Audio" ? SOUND : layer.params.kind === "Color" ? [] : TRANSFORM;
  return keys.flatMap(([key, fallback]) => {
    const track = readLayerParamTrack(layer, key) as AnimTrack<number> | null;
    return track ? [{ key, fallback, track }] : [];
  });
}

const keyAt = (track: AnimTrack<number>, tInLayerUs: number) =>
  track.mode === "Keyframed" ? track.value.find((k) => keyTimeUs(k) === tInLayerUs) : undefined;

export function canKeyframe(layer: LayerSummary, playheadUs: number): boolean {
  return playheadUs >= layer.t_start_us && playheadUs < layer.t_end_us && tracksOf(layer).length > 0;
}

export function hasKeyframeAt(layer: LayerSummary, playheadUs: number): boolean {
  const tracks = tracksOf(layer);
  return tracks.length > 0 && tracks.every(({ track }) => keyAt(track, playheadUs - layer.t_start_us) !== undefined);
}

export function toggledKeyframes(layer: LayerSummary, playheadUs: number): Entry[] {
  const t = playheadUs - layer.t_start_us;
  const remove = hasKeyframeAt(layer, playheadUs);
  return tracksOf(layer).map(({ key, fallback, track }): Entry => {
    const existing = keyAt(track, t);
    if (remove) return [layer.id, key, existing ? removeKeyframe(track, existing.id, fallback) : track];
    return [layer.id, key, upsertKeyframe(track, t, resolveAnimated(track, t, fallback))];
  });
}
