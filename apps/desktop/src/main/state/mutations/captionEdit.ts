// apps/desktop/src/main/state/mutations/captionEdit.ts
//
// Edits a caption list needs beyond one cue's text: cut a cue in two at a
// word, find and replace, and fit the cues to a line length and a number of
// lines. Word times follow the words, so highlighting stays on the speech.

import { CAPTION_TIMING_KEY, captionWordTimes, readCaptionTiming, retimeCaption, type CaptionTiming } from '../../../shared/captionTiming'
import { CommandFailure } from '../errors'
import type { IdGen } from '../ids'
import type { Layer, Project, TextParams, Uuid } from '../model'
import { frameGrid, snapOnGrid } from '../snap'
import { breakLines, planCues, type TimedWord } from './captionSegments'
import { captionTracks } from './captions'
import { applyDeleteLayer } from './delete'
import { requireLayer } from './helpers'
import { applySplitLayer } from './split'

const bad = (field: string, detail: string) => new CommandFailure({ error: 'InvalidArgument', field, detail })

/** The shortest a cut may leave either side. */
const LEAST_US = 100_000

interface Spoken { words: TimedWord[]; timing: CaptionTiming | null }

/** The cue's words at their times on the timeline; none without usable timing. */
export function spokenWords(layer: Layer): Spoken {
  const timing = readCaptionTiming(layer.metadata[CAPTION_TIMING_KEY])
  const content = (layer.params as TextParams).content
  const times = timing && captionWordTimes(timing, content)
  if (!timing || !times) return { words: [], timing: null }
  const written = content.split(/\s+/).filter(Boolean)
  return { timing, words: times.map((w) => ({ text: written[w.word]!, t_start_us: layer.t_start_us + w.start_us, t_end_us: layer.t_start_us + w.end_us })) }
}

/** Give the cue this text, spoken at these times. */
export function setCue(layer: Layer, text: string, { words, timing }: Spoken): void {
  (layer.params as TextParams).content = text
  const { [CAPTION_TIMING_KEY]: _, ...rest } = layer.metadata
  const duration_us = layer.t_end_us - layer.t_start_us
  // A word that starts before the cue or runs past it is held to it.
  const at = (us: number) => Math.min(duration_us, Math.max(0, us - layer.t_start_us))
  const next = timing && words.length > 0 && readCaptionTiming({
    version: 1, text, duration_us, provenance: timing.provenance, ...(timing.source ? { source: timing.source } : {}),
    words: words.map((w) => ({ text: w.text, start_us: at(w.t_start_us), end_us: Math.max(at(w.t_start_us), at(w.t_end_us)) })),
  })
  layer.metadata = next ? { ...rest, [CAPTION_TIMING_KEY]: next } : rest
}

function requireCaption(p: Project, id: Uuid): Layer {
  const { track, layer } = requireLayer(p, id)
  if (track.role !== 'Caption' || layer.params.kind !== 'Text') throw bad('layer_id', `layer ${id} is not a caption (a Text layer on a Caption track)`)
  if (track.locked) throw new CommandFailure({ error: 'TrackLocked', track: track.id })
  return layer
}

/** The named captions, or every caption on an unlocked track. */
function captionsToEdit(p: Project, ids: readonly Uuid[] | null): Layer[] {
  if (ids) return [...new Set(ids)].map((id) => requireCaption(p, id))
  return captionTracks(p).filter((t) => !t.locked).flatMap((t) => t.layers.filter((l) => l.params.kind === 'Text'))
}

/** split_caption - the first `words` words stay and the rest become the next
 *  cue, which starts when its first word is spoken (or, without word times,
 *  where the text's share of the cue falls). */
export function applySplitCaption(p: Project, idGen: IdGen, id: Uuid, words: number): { left: Uuid; right: Uuid } {
  const layer = requireCaption(p, id)
  const content = (layer.params as TextParams).content
  const starts = [...content.matchAll(/\S+/g)].map((m) => m.index)
  if (!Number.isInteger(words) || words < 1 || words >= starts.length)
    throw bad('after_word', starts.length < 2 ? 'a caption of one word cannot be split' : `after_word must be a whole number in 1..${starts.length - 1}`)
  const cut = starts[words]!
  const spoken = spokenWords(layer)
  const duration = layer.t_end_us - layer.t_start_us
  const wanted = spoken.words.length === starts.length ? spoken.words[words]!.t_start_us : layer.t_start_us + Math.round((duration * cut) / content.length)
  if (duration < 2 * LEAST_US) throw bad('layer_id', 'this caption is too short to split')
  const grid = frameGrid(requireLayer(p, id).comp.fps)
  const at = snapOnGrid(Math.min(layer.t_end_us - LEAST_US, Math.max(layer.t_start_us + LEAST_US, wanted)), grid)
  const halves = applySplitLayer(p, idGen, id, at, false)
  const by = (from: number, to: number): Spoken => ({ timing: spoken.timing, words: spoken.words.slice(from, to) })
  setCue(requireLayer(p, halves.left).layer, content.slice(0, cut).trim(), by(0, words))
  setCue(requireLayer(p, halves.right).layer, content.slice(cut).trim(), by(words, starts.length))
  return halves
}

export interface CaptionReplace { find: string; replace: string; match_case: boolean; whole_word: boolean }
export interface CaptionReplaceResult { replaced: number; layers: Uuid[]; removed: Uuid[] }

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** What counts as found. A word's edge is any letter, digit or vowel point, so
 *  Hebrew is matched as well as Latin. */
export function captionPattern({ find, match_case, whole_word }: Omit<CaptionReplace, 'replace'>): RegExp {
  const body = escape(find)
  const edge = '[\\p{L}\\p{M}\\p{N}]'
  return new RegExp(whole_word ? `(?<!${edge})${body}(?!${edge})` : body, match_case ? 'gu' : 'giu')
}

/** replace_in_captions - every occurrence, in one edit. A caption left with no
 *  text is removed. */
export function applyReplaceInCaptions(p: Project, request: CaptionReplace, ids: readonly Uuid[] | null): CaptionReplaceResult {
  if (!request.find.trim()) throw bad('find', 'find needs at least one character that is not a space')
  const pattern = captionPattern(request)
  const out: CaptionReplaceResult = { replaced: 0, layers: [], removed: [] }
  for (const layer of captionsToEdit(p, ids)) {
    const params = layer.params as TextParams
    let found = 0
    const next = params.content.replace(pattern, () => { found++; return request.replace })
    if (found === 0) continue
    out.replaced += found
    // A word taken out leaves one space, not two.
    const tidy = next.split('\n').map((line) => line.replace(/ {2,}/g, ' ').trim()).filter(Boolean).join('\n')
    if (!tidy) { applyDeleteLayer(p, layer.id); out.removed.push(layer.id); continue }
    const timing = readCaptionTiming(layer.metadata[CAPTION_TIMING_KEY])
    const retimed = timing && timing.text === params.content ? retimeCaption(timing, tidy) : null
    params.content = tidy
    if (retimed) layer.metadata = { ...layer.metadata, [CAPTION_TIMING_KEY]: retimed }
    out.layers.push(layer.id)
  }
  return out
}

/** wrap_captions - lines of at most `maxChars`, at most `maxLines` of them. A
 *  cue that needs more becomes several, cut where the words are spoken. */
export function applyWrapCaptions(p: Project, idGen: IdGen, maxChars: number, maxLines: number, ids: readonly Uuid[] | null): { layers: Uuid[]; added: Uuid[] } {
  if (!Number.isInteger(maxChars) || maxChars < 4 || maxChars > 200) throw bad('max_chars', 'max_chars must be a whole number in 4..200')
  if (!Number.isInteger(maxLines) || maxLines < 1 || maxLines > 6) throw bad('max_lines', 'max_lines must be a whole number in 1..6')
  const out = { layers: [] as Uuid[], added: [] as Uuid[] }
  for (const layer of captionsToEdit(p, ids)) {
    const spoken = spokenWords(layer)
    const params = layer.params as TextParams
    const content = params.content
    if (!content.trim()) continue
    // Lines are broken here, so a fixed number of words no longer applies.
    delete params.words_per_line
    // The old line breaks give way to the new ones.
    const text = content.replace(/\s+/g, ' ').trim()
    const { t_start_us, t_end_us } = layer
    const plan = planCues({ text, t_start_us, t_end_us, words: spoken.words }, { max_chars: maxChars, max_lines: maxLines, min_cue_us: 500_000, max_cue_us: t_end_us - t_start_us })
    const grid = frameGrid(requireLayer(p, layer.id).comp.fps)
    const starts = plan.map((cue) => snapOnGrid(cue.t_start_us, grid))
    // Two cues that would start on one frame cannot both show.
    const usable = plan.length > 1 && starts.every((s, i) => i === 0 || s - starts[i - 1]! >= LEAST_US) && t_end_us - starts.at(-1)! >= LEAST_US
    if (!usable) {
      const next = breakLines(text, maxChars)
      if (next !== content) { setCue(layer, next, spoken); out.layers.push(layer.id) }
      continue
    }
    let from = 0
    let id = layer.id
    plan.forEach((cue, i) => {
      const next = i + 1 < plan.length ? applySplitLayer(p, idGen, id, starts[i + 1]!, false) : null
      const count = cue.raw.split(/\s+/).filter(Boolean).length
      const mine = requireLayer(p, next?.left ?? id).layer
      setCue(mine, cue.text, { timing: spoken.timing, words: spoken.words.slice(from, from + count) })
      ;(i === 0 ? out.layers : out.added).push(mine.id)
      from += count
      if (next) id = next.right
    })
  }
  return out
}
