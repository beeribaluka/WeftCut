// Freeze frame: a still of one source frame, placed as an image layer that
// carries the clip's framing and effects frozen at that moment. `insert` opens
// room for it (cutting the clip and its linked members at the point and pushing
// everything that starts there or later); `overlay` lays it on a new track
// above and moves nothing. The source clip and its media are never rewritten.
import type { Animated, Layer, Project, Uuid, VideoClipParams } from '../model'
import { CommandFailure } from '../errors'
import type { IdGen } from '../ids'
import { frameGrid, snapOnGrid, timeUsAtGridIndex } from '../snap'
import { contentAtUs } from '../../../renderer/layerTiming'
import { resolveAnimated } from '../../../renderer/render/animated'
import { evaluatePosition } from '../../../renderer/render/position'
import { requireLayer } from './helpers'
import { applyAddLayer, applyAddTrack } from './add'
import { applySplitLayer } from './split'
import { applyShiftLayersFrom } from './shift'

export const FREEZE_MODES = ['insert', 'overlay'] as const
export type FreezeMode = typeof FREEZE_MODES[number]
export const FREEZE_DEFAULT_US = 2_000_000
export const FREEZE_MAX_US = 600_000_000

function refuse(field: string, detail: string): never {
  throw new CommandFailure({ error: 'InvalidArgument', field, detail })
}

/** Where the freeze lands and which instant of the clip it shows. `atUs` may be
 *  the clip's end, which freezes its last frame and places the still after it. */
export function freezePoint(p: Project, layerId: Uuid, atUs: number): { atUs: number; localUs: number; srcUs: number } {
  const { comp, layer } = requireLayer(p, layerId)
  if (layer.params.kind !== 'VideoClip') refuse('layer_id', `freeze frame takes a video clip; ${layerId} is ${layer.params.kind}`)
  const grid = frameGrid(comp.fps)
  const at = snapOnGrid(atUs, grid)
  if (at < layer.t_start_us || at > layer.t_end_us) refuse('at_t_us', `${atUs} µs is outside the clip (${layer.t_start_us}..${layer.t_end_us})`)
  const frame = timeUsAtGridIndex(1, grid)
  const localUs = Math.max(0, Math.min(at - layer.t_start_us, layer.t_end_us - layer.t_start_us - frame))
  return { atUs: at, localUs, srcUs: Math.round(contentAtUs(layer.params, localUs)) }
}

const hold = (a: Animated<number>, tUs: number, fallback: number): Animated<number> =>
  ({ mode: 'Static', value: resolveAnimated(a, tUs, fallback) })

function stillOf(clip: Layer, localUs: number, mediaId: Uuid): Layer['params'] {
  const v = clip.params as VideoClipParams
  const t = v.transform
  const at = evaluatePosition(t.position, localUs)
  return {
    kind: 'ImageOverlay', media: mediaId,
    transform: {
      position: { mode: 'XY', x: { mode: 'Static', value: at.x }, y: { mode: 'Static', value: at.y } },
      scale_x: hold(t.scale_x, localUs, 1), scale_y: hold(t.scale_y, localUs, 1),
      rotation_deg: hold(t.rotation_deg, localUs, 0),
      anchor_x: hold(t.anchor_x, localUs, 0.5), anchor_y: hold(t.anchor_y, localUs, 0.5),
      scale_linked: t.scale_linked,
    },
    opacity: hold(v.opacity, localUs, 1), blend_mode: v.blend_mode,
    fade_in_us: 0, fade_out_us: 0,
    crop: v.crop ? { ...v.crop } : null, flip_h: v.flip_h, flip_v: v.flip_v,
    graphic_role: null,
  }
}

export function applyFreezeFrame(
  p: Project, idGen: IdGen, layerId: Uuid, atUsRaw: number, durationUs: number, mode: FreezeMode, mediaId: Uuid,
): { layer_id: Uuid; track_id: Uuid; t_start_us: number; t_end_us: number } {
  if (!FREEZE_MODES.includes(mode)) refuse('mode', `mode must be one of ${FREEZE_MODES.join(', ')}`)
  if (!(durationUs > 0 && durationUs <= FREEZE_MAX_US)) refuse('duration_us', `duration_us must be in 1..${FREEZE_MAX_US}`)
  const { atUs, localUs } = freezePoint(p, layerId, atUsRaw)
  const { comp, track, layer } = requireLayer(p, layerId)
  if (track.locked) throw new CommandFailure({ error: 'TrackLocked', track: track.id })
  const grid = frameGrid(comp.fps)
  const duration = Math.max(timeUsAtGridIndex(1, grid), snapOnGrid(durationUs, grid))
  // Read before the cut: the split re-bases the right half's keyframes.
  const params = stillOf(layer, localUs, mediaId)
  const effects = layer.effects.map((e) => ({
    id: idGen(), kind: e.kind, enabled: e.enabled,
    params: Object.fromEntries(Object.entries(e.params).map(([k, a]) => [k, hold(a, localUs, 0)])),
  }))
  const trackId = track.id
  let target = trackId
  if (mode === 'overlay') {
    const above = comp.tracks.findIndex((t) => t.id === trackId) + 1
    target = applyAddTrack(p, idGen, null, above, comp.id)
  } else {
    if (atUs > layer.t_start_us && atUs < layer.t_end_us) applySplitLayer(p, idGen, layerId, atUs, false)
    const later = comp.tracks.some((t) => t.layers.some((l) => l.t_start_us >= atUs))
    if (later) applyShiftLayersFrom(p, comp.id, null, atUs, duration)
  }
  const id = applyAddLayer(p, idGen, target, params, atUs, atUs + duration)
  const made = requireLayer(p, id).layer
  made.effects = effects
  return { layer_id: id, track_id: target, t_start_us: made.t_start_us, t_end_us: made.t_end_us }
}
