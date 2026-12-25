// Paste attributes: copy chosen properties of one layer onto others, in one
// edit. A target takes what its kind has; video and its linked sound count as
// one clip, so copying "volume" from a video reads its linked audio.
import { current, isDraft } from 'immer'
import type { Animated, Effect, Layer, Project, Transform, Uuid } from '../model'
import { CommandFailure } from '../errors'
import type { IdGen } from '../ids'
import { layerRateNumber, layerRate } from '../../../renderer/layerTiming'
import { requireLayer, checkLayerEditable } from './helpers'
import { linkedAudioPartner } from './links'
import { applyRetimeLayers, canRetime } from './retime'

export const PASTE_ATTRIBUTES = ['transform', 'crop', 'opacity', 'effects', 'color', 'speed', 'volume'] as const
export type PasteAttribute = typeof PASTE_ATTRIBUTES[number]

/** The effect kinds "color" means; "effects" is every other one. */
const COLOR_KINDS = new Set(['brightness', 'contrast', 'gamma', 'highlights', 'saturation', 'temperature', 'tint'])

function refuse(field: string, detail: string): never {
  throw new CommandFailure({ error: 'InvalidArgument', field, detail })
}

type Visual = Extract<Layer['params'], { transform: Transform }>
const visual = (l: Layer): Visual | null => ('transform' in l.params ? l.params as Visual : null)

/** The actor edits an immer draft, which structuredClone cannot read. */
const clone = <T>(value: T): T => structuredClone((isDraft(value) ? current(value as never) : value) as T)

/** A deep copy whose keyframes are new keys. */
function copyTrack<T>(track: Animated<T>, idGen: IdGen): Animated<T> {
  const copy = clone(track)
  if (copy.mode === 'Keyframed') for (const key of copy.value) key.id = idGen()
  return copy
}

function copyTransform(t: Transform, idGen: IdGen): Transform {
  const position = clone(t.position)
  if (position.mode === 'XY') { position.x = copyTrack(position.x, idGen); position.y = copyTrack(position.y, idGen) }
  else position.progress = copyTrack(position.progress, idGen)
  return {
    position, scale_x: copyTrack(t.scale_x, idGen), scale_y: copyTrack(t.scale_y, idGen),
    rotation_deg: copyTrack(t.rotation_deg, idGen), anchor_x: copyTrack(t.anchor_x, idGen),
    anchor_y: copyTrack(t.anchor_y, idGen), scale_linked: t.scale_linked,
  }
}

const copyEffect = (e: Effect, idGen: IdGen): Effect => ({
  id: idGen(), kind: e.kind, enabled: e.enabled,
  params: Object.fromEntries(Object.entries(e.params).map(([k, a]) => [k, copyTrack(a, idGen)])),
})

/** The layer that carries `layer`'s sound: itself, or a video clip's partner. */
function soundOf(p: Project, id: Uuid): Layer | null {
  const { comp, layer } = requireLayer(p, id)
  if (layer.params.kind === 'Audio') return layer
  return linkedAudioPartner(comp, layer)
}

export function applyPasteAttributes(
  p: Project, idGen: IdGen, sourceId: Uuid, targetIds: readonly Uuid[], attributes: readonly PasteAttribute[],
): { layer_ids: Uuid[]; skipped: { layer_id: Uuid; attribute: PasteAttribute }[] } {
  if (attributes.length === 0 || attributes.some((a) => !PASTE_ATTRIBUTES.includes(a)))
    refuse('attributes', `name at least one of ${PASTE_ATTRIBUTES.join(', ')}`)
  const targets = [...new Set(targetIds)].filter((id) => id !== sourceId)
  if (targets.length === 0) refuse('layer_ids', 'name at least one layer other than the source')
  const source = requireLayer(p, sourceId).layer
  const sourceSound = soundOf(p, sourceId)
  const wanted = new Set(attributes)
  const skipped: { layer_id: Uuid; attribute: PasteAttribute }[] = []
  const changed = new Set<Uuid>()
  const retime: Uuid[] = []

  for (const id of targets) {
    const { layer } = requireLayer(p, id)
    checkLayerEditable(p, id)
    const skip = (attribute: PasteAttribute) => skipped.push({ layer_id: id, attribute })
    const from = visual(source)
    const to = visual(layer)
    if (wanted.has('transform')) {
      if (from && to) {
        to.transform = copyTransform(from.transform, idGen)
        if ((from.kind === 'VideoClip' || from.kind === 'ImageOverlay') && (to.kind === 'VideoClip' || to.kind === 'ImageOverlay')) {
          to.flip_h = from.flip_h
          to.flip_v = from.flip_v
        }
        changed.add(id)
      } else skip('transform')
    }
    if (wanted.has('crop')) {
      const s = source.params
      const t = layer.params
      if ((s.kind === 'VideoClip' || s.kind === 'ImageOverlay') && (t.kind === 'VideoClip' || t.kind === 'ImageOverlay')) {
        t.crop = s.crop ? { ...s.crop } : null
        changed.add(id)
      } else skip('crop')
    }
    if (wanted.has('opacity')) {
      if (from && to) { to.opacity = copyTrack(from.opacity, idGen); changed.add(id) }
      else skip('opacity')
    }
    for (const group of ['effects', 'color'] as const) {
      if (!wanted.has(group)) continue
      // Audio effects and pictures do not mix.
      if (!from || !to) { skip(group); continue }
      const inGroup = (e: Effect) => COLOR_KINDS.has(e.kind) === (group === 'color')
      layer.effects = [...layer.effects.filter((e) => !inGroup(e)), ...source.effects.filter(inGroup).map((e) => copyEffect(e, idGen))]
      changed.add(id)
    }
    if (wanted.has('volume')) {
      const sound = soundOf(p, id)
      if (sourceSound?.params.kind === 'Audio' && sound?.params.kind === 'Audio') {
        checkLayerEditable(p, sound.id)
        const s = sourceSound.params
        const t = sound.params
        t.gain_db = copyTrack(s.gain_db, idGen)
        t.pan = copyTrack(s.pan, idGen)
        const length = sound.t_end_us - sound.t_start_us
        t.fade_in_us = Math.min(s.fade_in_us, length)
        t.fade_out_us = Math.min(s.fade_out_us, length - t.fade_in_us)
        delete t.fade_phase
        changed.add(sound.id)
      } else skip('volume')
    }
    if (wanted.has('speed')) {
      if (canRetime(p, source) && canRetime(p, layer)) {
        if (layerRateNumber(source.params) !== layerRateNumber(layer.params)) retime.push(id)
      } else skip('speed')
    }
  }
  if (retime.length) {
    // The linked sound is retimed with its picture.
    const ids = new Set(retime)
    for (const id of retime) { const sound = soundOf(p, id); if (sound) ids.add(sound.id) }
    applyRetimeLayers(p, [...ids], { kind: 'Rate', value: layerRate(source.params) })
    for (const id of ids) changed.add(id)
  }
  if (changed.size === 0) refuse('attributes', 'none of these attributes applies to the chosen layers')
  return { layer_ids: [...changed], skipped }
}
