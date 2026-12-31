// apps/desktop/src/main/state/mutations/titles.ts
//
// Texts made from a design (`shared/titleDesigns.ts`), and a look put on texts
// that are there already.

import { isTextKind } from '../../../shared/effects/textLook'
import { DESIGN_IDS, designTexts, lookRecord, TEXT_LOOK_IDS, type TextLookRecord, type TextPreset } from '../../../shared/titleDesigns'
import { CommandFailure } from '../errors'
import type { IdGen } from '../ids'
import type { Animated, Effect, Layer, Project, TextParams, Uuid } from '../model'
import { applyAddLayer, applyAddTrack, defaultTransform, textParamsDefault } from './add'
import { pickFreeOverlayTrack, requireLayer, scopeComposition } from './helpers'
import { applyLinksCreate } from './links'

export const PRESET_PREFIX = 'preset:'
/** A title shorter than this has no room for its parts to come one by one. */
const LEAST_US = 1_000_000

const fixed = (value: number): Animated<number> => ({ mode: 'Static', value })

function presetOf(design: string, presets: readonly TextPreset[]): TextPreset | null {
  if (!design.startsWith(PRESET_PREFIX)) return null
  const id = design.slice(PRESET_PREFIX.length)
  const found = presets.find((p) => p.id === id || p.name === id)
  if (!found) throw new CommandFailure({ error: 'InvalidArgument', field: 'design', detail: `no saved text look ${JSON.stringify(id)}; saved: ${presets.map((p) => p.name).join(', ') || 'none'}` })
  return found
}

/** Dress `params` in a look; its words, place and box stay. */
function wear(params: TextParams, look: TextLookRecord['params']): void {
  params.font = { ...params.font, family: look.font.family, weight: look.font.weight, italic: look.font.italic ?? false, ...(look.font.size_px ? { size_px: look.font.size_px } : {}) }
  params.color = { mode: 'Static', value: { ...look.color } }
  params.outline = look.outline ? { ...look.outline } : null
  params.shadow = look.shadow ? { ...look.shadow } : null
  if (look.background) params.background = { ...look.background }
  else delete params.background
  params.letter_spacing = look.letter_spacing ?? 0
  params.line_height = look.line_height ?? 0
  params.intro = look.intro
  params.outro = look.outro
  if (look.intro_us) params.intro_us = look.intro_us
  else delete params.intro_us
  if (look.outro_us) params.outro_us = look.outro_us
  else delete params.outro_us
}

function wearEffects(layer: Layer, idGen: IdGen, look: TextLookRecord): void {
  const worn = look.effects.map((e): Effect => ({ id: idGen(), kind: e.kind, enabled: true, params: Object.fromEntries(Object.entries(e.params).map(([k, v]) => [k, fixed(v)])) }))
  layer.effects = [...layer.effects.filter((e) => !isTextKind(e.kind)), ...worn]
}

export interface AddTitleArgs { design: string; texts: readonly string[] | null; language: 'he' | 'en'; composition: Uuid | null; t_start_us: number; t_end_us: number }

/** add_title — a design's texts, each on its own lane and ending together,
 *  linked so they move as one. */
export function applyAddTitle(p: Project, idGen: IdGen, a: AddTitleArgs, presets: readonly TextPreset[]): Uuid[] {
  const comp = scopeComposition(p, a.composition)
  if (!(a.t_start_us >= 0) || a.t_end_us - a.t_start_us < LEAST_US)
    throw new CommandFailure({ error: 'InvalidArgument', field: 't_end_us', detail: 'a title runs at least one second, from 0 or later' })
  const texts = designTexts({ design: a.design, texts: a.texts, language: a.language, frame: comp, preset: presetOf(a.design, presets) })
  if (!texts) throw new CommandFailure({ error: 'InvalidArgument', field: 'design', detail: `design must be one of ${DESIGN_IDS.join(', ')}, or ${PRESET_PREFIX}<name of a saved look>` })
  if (a.texts && a.texts.length > texts.length) throw new CommandFailure({ error: 'InvalidArgument', field: 'texts', detail: `${a.design} holds ${texts.length} text${texts.length > 1 ? 's' : ''}, got ${a.texts.length}` })
  // A short title brings its parts on sooner, not after it has gone.
  const last = Math.max(...texts.map((t) => t.afterUs))
  const pace = last > 0 ? Math.min(1, (a.t_end_us - a.t_start_us) / 3 / last) : 1
  const made = texts.map((text) => {
    const params = textParamsDefault(text.content, comp)
    params.font.size_px = text.sizePx
    wear(params, text.params)
    params.font.size_px = text.sizePx
    params.align = text.align
    params.box_w = text.boxW
    params.transform = { ...defaultTransform(text.x, text.y), rotation_deg: fixed(text.turn) }
    const from = a.t_start_us + Math.round(text.afterUs * pace)
    const track = pickFreeOverlayTrack(comp, from, a.t_end_us) ?? applyAddTrack(p, idGen, null, undefined, comp.id)
    const id = applyAddLayer(p, idGen, track, params, from, a.t_end_us)
    wearEffects(requireLayer(p, id).layer, idGen, text)
    return id
  })
  if (made.length > 1) applyLinksCreate(p, idGen, made, false)
  return made
}

/** set_text_look — a ready or saved look on texts that are there, another font,
 *  or both. */
export function applySetTextLook(p: Project, idGen: IdGen, ids: readonly Uuid[], design: string | null, font: string | null, presets: readonly TextPreset[]): void {
  if (design === null && !font?.trim()) throw new CommandFailure({ error: 'InvalidArgument', field: 'design', detail: 'name a design, a font or both' })
  const preset = design === null ? null : presetOf(design, presets)
  if (design !== null && !preset && !TEXT_LOOK_IDS.includes(design)) throw new CommandFailure({ error: 'InvalidArgument', field: 'design', detail: `design must be one of ${TEXT_LOOK_IDS.join(', ')}, or ${PRESET_PREFIX}<name of a saved look>` })
  for (const id of new Set(ids)) {
    const { track, layer } = requireLayer(p, id)
    if (track.locked || layer.locked) throw new CommandFailure({ error: 'TrackLocked', track: track.id })
    if (layer.params.kind !== 'Text') throw new CommandFailure({ error: 'InvalidArgument', field: 'layer_ids', detail: `layer ${id} is not a text` })
    const size = layer.params.font.size_px
    const look = preset ?? (design === null ? null : lookRecord(design, size))
    if (look) {
      wear(layer.params, look.params)
      // The text keeps the size it was given.
      layer.params.font.size_px = size
      wearEffects(layer, idGen, look)
    }
    if (font?.trim()) layer.params.font = { ...layer.params.font, family: font.trim() }
  }
}

/** The look a text wears now, as a saved preset holds it. */
export function textLookRecord(layer: Layer): TextLookRecord {
  if (layer.params.kind !== 'Text') throw new CommandFailure({ error: 'InvalidArgument', field: 'layer_id', detail: `layer ${layer.id} is not a text` })
  const t = layer.params
  const at = <T,>(v: Animated<T>): T => (v.mode === 'Static' ? v.value : v.value[0]!.value)
  return {
    params: {
      font: { family: t.font.family, weight: t.font.weight, italic: t.font.italic, size_px: t.font.size_px },
      color: { ...at(t.color) }, outline: t.outline && { ...t.outline }, shadow: t.shadow && { ...t.shadow }, background: t.background ? { ...t.background } : null,
      letter_spacing: t.letter_spacing, line_height: t.line_height,
      intro: t.intro as TextLookRecord['params']['intro'], outro: t.outro as TextLookRecord['params']['outro'], intro_us: t.intro_us ?? null, outro_us: t.outro_us ?? null,
    },
    effects: layer.effects.filter((e) => e.enabled && isTextKind(e.kind)).map((e) => ({ kind: e.kind, params: Object.fromEntries(Object.entries(e.params).map(([k, v]) => [k, at(v)])) })),
  }
}
