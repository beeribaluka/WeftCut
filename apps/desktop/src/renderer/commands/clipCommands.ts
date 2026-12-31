// The quick operations on selected clips that a key, the tool row, the menus and
// the palette share. Each reads the stores it needs when it runs and commits
// through IPC; `project:changed` refreshes every view.

import {
  copyLayers, deleteLayers, extractAudio, frameLayers, freezeFrame, linksCreate, linksDissolve,
  placeCopies, reverseClip, setLayersEnabled, updateLayerParams, type LayerSummary,
} from "../ipc";
import { snapFrameRound } from "../frames";
import { keyTimeUs } from "../../shared/keyframe";
import { copyClips } from "../keyframe/clipboard";
import { keyframedParams, readLayerParamTrack } from "../keyframe/channels";
import { focusedPlayheadUs, focusedRootUs } from "../state/playheadProjection";
import { currentOpenComposition } from "../state/projectStore";
import { currentSelection, layerIdsOf, primaryLayerIdOf, setLayerSelection } from "../state/selectionStore";
import { seekToClamped, selectLayers } from "../state/navigation";
import { enclosingLink, linkFanoutActive, linkToggleForSelection } from "../timeline/linkEligibility";
import { selectableLayerIds } from "../timeline/selectionCommands";
import { resolveSplitTargets } from "./splitAtPlayhead";
import { splitLayersLinked } from "../ipc";
import { toggleBeats } from "../timeline/beats";

type Picture = Extract<LayerSummary["params"], { kind: "VideoClip" | "ImageOverlay" }>;
/** How long a freeze from the tool row holds. */
const FREEZE_US = 2_000_000;

const layers = (): LayerSummary[] => currentOpenComposition()?.tracks.flatMap((track) => track.layers) ?? [];
function selected(): LayerSummary[] {
  const ids = layerIdsOf(currentSelection());
  return ids.size === 0 ? [] : layers().filter((layer) => ids.has(layer.id));
}
function primary(): LayerSummary | null {
  const id = primaryLayerIdOf(currentSelection());
  return id === null ? null : layers().find((layer) => layer.id === id) ?? null;
}
const isPicture = (layer: LayerSummary) => layer.params.kind === "VideoClip" || layer.params.kind === "ImageOverlay";
const mirrorable = () => selected().filter(isPicture);
const rotatable = () => selected().filter((layer) => isPicture(layer) || layer.params.kind === "CompositionRef");
const video = () => { const layer = primary(); return layer?.params.kind === "VideoClip" ? layer : null; };

export const hasSelectedClips = (): boolean => layerIdsOf(currentSelection()).size > 0;
export const canMirror = (): boolean => mirrorable().length > 0;
export const canRotate = (): boolean => rotatable().length > 0;
export const hasPrimaryVideo = (): boolean => video() !== null;
export function canFreeze(): boolean {
  const layer = video();
  const at = focusedPlayheadUs();
  return layer !== null && at >= layer.t_start_us && at <= layer.t_end_us;
}
export const canLink = (): boolean => linkToggleForSelection() === "link";
export const canUnlink = (): boolean => linkToggleForSelection() === "unlink";

export async function copySelectedClips(): Promise<void> {
  const ids = selected().map((layer) => layer.id);
  if (ids.length === 0) return;
  await copyLayers(ids);
  copyClips();
}

export async function cutSelectedClips(): Promise<void> {
  const ids = selected().map((layer) => layer.id);
  if (ids.length === 0) return;
  await copySelectedClips();
  await deleteLayers(ids);
}

/** Copies right after the selection, on the same lanes when there is room. */
export async function duplicateSelected(): Promise<void> {
  const clips = selected();
  if (clips.length === 0) return;
  const composition = currentOpenComposition()!;
  const { layer_ids } = await placeCopies({
    layerIds: clips.map((layer) => layer.id),
    tStartUs: Math.max(...clips.map((layer) => layer.t_end_us)),
    compositionId: composition.id,
  });
  selectLayers(layer_ids);
}

/** Off when any of them is on, else on again. */
export async function toggleClipEnabled(): Promise<void> {
  const clips = selected();
  if (clips.length > 0) await setLayersEnabled(clips.map((layer) => layer.id), !clips.some((layer) => layer.enabled));
}

export async function linkSelected(): Promise<void> {
  if (canLink()) await linksCreate([...layerIdsOf(currentSelection())], false);
}
export async function unlinkSelected(): Promise<void> {
  const link = enclosingLink(layerIdsOf(currentSelection()), currentOpenComposition()?.links ?? []);
  if (link) await linksDissolve(link.id);
}

export async function mirrorSelected(): Promise<void> {
  await Promise.all(mirrorable().map((layer) => {
    const params = layer.params as Picture;
    return updateLayerParams(layer.id, { kind: params.kind, flip_h: !params.flip_h });
  }));
}
export const rotateSelected = (): Promise<void> => frameLayers(rotatable().map((layer) => layer.id), "rotate_90");

export async function freezeAtPlayhead(): Promise<void> {
  const layer = video();
  const composition = currentOpenComposition();
  if (!layer || !composition || !canFreeze()) return;
  const at = snapFrameRound(focusedPlayheadUs(), composition.fps_num, composition.fps_den);
  await freezeFrame(layer.id, Math.min(Math.max(at, layer.t_start_us), layer.t_end_us), FREEZE_US, "insert");
}
export async function reverseSelected(): Promise<void> {
  const layer = video();
  if (layer) await reverseClip(layer.id, !layer.reversed, "reverse");
}
export async function extractAudioSelected(): Promise<void> {
  const layer = video();
  if (layer) await extractAudio(layer.id);
}

/** Every clip under the playhead, on every unlocked track, selected or not. */
export async function splitAllAtPlayhead(): Promise<void> {
  const composition = currentOpenComposition();
  if (!composition) return;
  const at = focusedPlayheadUs();
  const fanout = linkFanoutActive();
  const targets = resolveSplitTargets(composition, at, new Set(), false, fanout);
  if (targets.length > 0) await splitLayersLinked(targets.map((target) => target.layerId), at, !fanout);
}

/** Every unlocked clip that touches the playhead or lies on that side of it. */
export function selectSideOfPlayhead(side: "before" | "after"): void {
  const composition = currentOpenComposition();
  if (!composition) return;
  const at = focusedPlayheadUs();
  const free = new Set(selectableLayerIds(composition.tracks));
  const ids = layers()
    .filter((layer) => free.has(layer.id) && (side === "before" ? layer.t_start_us < at : layer.t_end_us > at))
    .map((layer) => layer.id);
  if (ids.length > 0) setLayerSelection(null, ids);
}

/** The keyframe times of the selected clips, or of every clip with none
 *  selected, on the open timeline's clock. */
function keyframeTimes(): number[] {
  const clips = selected();
  const times = new Set<number>();
  for (const layer of clips.length > 0 ? clips : layers()) {
    for (const param of keyframedParams([layer])) {
      const track = readLayerParamTrack(layer, param);
      if (track?.mode !== "Keyframed") continue;
      for (const key of track.value) {
        const at = layer.t_start_us + keyTimeUs(key);
        if (at >= layer.t_start_us && at < layer.t_end_us) times.add(at);
      }
    }
  }
  return [...times].sort((a, b) => a - b);
}
export const hasKeyframes = (): boolean => keyframeTimes().length > 0;
export function seekKeyframe(direction: 1 | -1): void {
  const at = focusedPlayheadUs();
  const times = keyframeTimes();
  const next = direction === 1 ? times.find((t) => t > at) : times.filter((t) => t < at).at(-1);
  if (next !== undefined) seekToClamped(focusedRootUs(next));
}

/** The file of the selected sound clip, or null. */
export function musicMedia(): string | null {
  const id = primaryLayerIdOf(currentSelection());
  const layer = layers().find((candidate) => candidate.id === id);
  return layer?.params.kind === "Audio" ? layer.params.media_id : null;
}
export async function toggleBeatsSelected(): Promise<void> {
  const media = musicMedia();
  if (media) await toggleBeats(media);
}
