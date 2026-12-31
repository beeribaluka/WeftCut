// Quick framing of a visual layer: fit, fill, center, rotate 90°, reset, and
// one edge or centre line put on the frame's.
// The footprint math matches the preview's (crop and mirrors included, rotation
// about the anchor). A keyframed channel is offset, never flattened.
import type { Animated, Layer, Project, Uuid } from '../model'
import { CommandFailure } from '../errors'
import { requireLayer } from './helpers'
import { mediaExtent } from './media'

export const FRAME_ACTIONS = ['fit', 'fill', 'center', 'rotate_90', 'reset',
  'align_left', 'align_center_x', 'align_right', 'align_top', 'align_center_y', 'align_bottom'] as const
export type FrameAction = typeof FRAME_ACTIONS[number]

function refuse(field: string, detail: string): never {
  throw new CommandFailure({ error: 'InvalidArgument', field, detail })
}

/** Value at the layer's first key; these actions are framing, not animation. */
const first = (a: Animated<number>): number => a.mode === 'Static' ? a.value : (a.value[0]?.value ?? 0)

function offset(a: Animated<number>, delta: number): Animated<number> {
  if (a.mode === 'Static') return { mode: 'Static', value: a.value + delta }
  return { ...a, value: a.value.map((k) => ({ ...k, value: k.value + delta })) }
}

const stat = (value: number): Animated<number> => ({ mode: 'Static', value })

function sourceSize(p: Project, layer: Layer): { width: number; height: number } {
  const params = layer.params
  let size: { width: number; height: number } | undefined
  if (params.kind === 'VideoClip' || params.kind === 'ImageOverlay') size = mediaExtent(p.media_pool[params.media])
  else if (params.kind === 'CompositionRef') size = p.compositions[params.composition]
  else refuse('layer_ids', `frame_layers takes video, image and group layers; ${layer.id} is ${params.kind}`)
  if (!size) refuse('layer_ids', `the source size of ${layer.id} is unknown`)
  return size
}

function frameOne(p: Project, id: Uuid, action: FrameAction): void {
  const { comp: composition, layer } = requireLayer(p, id)
  const size = sourceSize(p, layer)
  const params = layer.params as Extract<Layer['params'], { kind: 'VideoClip' | 'ImageOverlay' | 'CompositionRef' }>
  const t = params.transform
  if (action === 'rotate_90') {
    t.rotation_deg = offset(t.rotation_deg, 90)
    return
  }
  const media = params.kind === 'CompositionRef' ? null : params
  if (action === 'reset') {
    t.scale_x = stat(1); t.scale_y = stat(1); t.scale_linked = true
    t.rotation_deg = stat(0); t.anchor_x = stat(0.5); t.anchor_y = stat(0.5)
    t.position = { mode: 'XY', x: stat(composition.width / 2), y: stat(composition.height / 2) }
    if (media) { media.crop = null; media.flip_h = false; media.flip_v = false }
    return
  }
  if (t.position.mode === 'Path') refuse('action', `${action} does not move a layer on a motion path`)
  const crop = media?.crop ?? { x: 0, y: 0, w: 1, h: 1 }
  const radians = first(t.rotation_deg) * Math.PI / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  let sx = first(t.scale_x)
  let sy = first(t.scale_y)
  if (action === 'fit' || action === 'fill') {
    if (t.scale_x.mode !== 'Static' || t.scale_y.mode !== 'Static')
      refuse('action', `${action} would discard the scale animation; edit the keyframes instead`)
    const w = size.width * crop.w * Math.abs(sx)
    const h = size.height * crop.h * Math.abs(sy)
    if (!(w > 0 && h > 0)) refuse('layer_ids', `${id} has no visible size`)
    const c = Math.abs(cos)
    const s = Math.abs(sin)
    const factor = action === 'fit'
      ? Math.min(composition.width / (w * c + h * s), composition.height / (w * s + h * c))
      // Fill covers every corner of the frame, also when rotated.
      : Math.max((composition.width * c + composition.height * s) / w, (composition.width * s + composition.height * c) / h)
    sx *= factor
    sy *= factor
    t.scale_x = stat(sx)
    t.scale_y = stat(sy)
  }
  // Put the centre of the visible source rect where the action wants it.
  const lx = (crop.x + crop.w / 2 - first(t.anchor_x)) * size.width * sx * (media?.flip_h ? -1 : 1)
  const ly = (crop.y + crop.h / 2 - first(t.anchor_y)) * size.height * sy * (media?.flip_v ? -1 : 1)
  // Half the box the turned picture takes up on screen.
  const halfW = (size.width * crop.w * Math.abs(sx) * Math.abs(cos) + size.height * crop.h * Math.abs(sy) * Math.abs(sin)) / 2
  const halfH = (size.width * crop.w * Math.abs(sx) * Math.abs(sin) + size.height * crop.h * Math.abs(sy) * Math.abs(cos)) / 2
  const centreX = action === 'align_left' ? halfW : action === 'align_right' ? composition.width - halfW : composition.width / 2
  const centreY = action === 'align_top' ? halfH : action === 'align_bottom' ? composition.height - halfH : composition.height / 2
  const movesX = !['align_top', 'align_center_y', 'align_bottom'].includes(action)
  const movesY = !['align_left', 'align_center_x', 'align_right'].includes(action)
  const x = movesX ? centreX - (lx * cos - ly * sin) : first(t.position.x)
  const y = movesY ? centreY - (lx * sin + ly * cos) : first(t.position.y)
  t.position = { mode: 'XY', x: offset(t.position.x, x - first(t.position.x)), y: offset(t.position.y, y - first(t.position.y)) }
}

export function applyFrameLayers(p: Project, ids: readonly Uuid[], action: FrameAction): void {
  if (!FRAME_ACTIONS.includes(action)) refuse('action', `action must be one of ${FRAME_ACTIONS.join(', ')}`)
  if (ids.length === 0) refuse('layer_ids', 'name at least one layer')
  for (const id of ids) frameOne(p, id, action)
}
