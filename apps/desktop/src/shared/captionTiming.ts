/** Versioned, optional Layer.metadata entry. Times are relative to the caption,
 * so a plain move preserves them; edits that cannot preserve the mapping abstain. */
export interface CaptionWord { text: string; start_us: number; end_us: number }
export interface CaptionTiming {
  version: 1
  text: string
  duration_us: number
  provenance: 'exact' | 'interpolated_from_cue' | 'none'
  words: CaptionWord[]
  source?: { id: string; signature: string }
  /** How far the caption's head has moved past the times' zero (a head trim or
   *  the right half of a cut), for word highlighting. */
  shift_us?: number
}
export const CAPTION_TIMING_KEY = 'weftcut.caption_timing'

export interface TranscriptPayload {
  source?: { id: string; signature: string; project_id: string; composition_id: string }
  word_timing: 'exact' | 'interpolated_from_cue' | 'none'
  segments: Array<{ text: string; t_start_us: number; t_end_us: number; words: Array<{ text: string; t_start_us: number; t_end_us: number }> }>
}

export function readCaptionTiming(value: unknown): CaptionTiming | null {
  if (!value || typeof value !== 'object') return null
  const v = value as CaptionTiming
  if (v.version !== 1 || typeof v.text !== 'string' || !Number.isSafeInteger(v.duration_us) || v.duration_us <= 0 || !['exact', 'interpolated_from_cue', 'none'].includes(v.provenance) || !Array.isArray(v.words)) return null
  let previous = 0
  for (const w of v.words) {
    if (!w || typeof w.text !== 'string' || !w.text.trim() || !Number.isSafeInteger(w.start_us) || !Number.isSafeInteger(w.end_us) || w.start_us < previous || w.end_us < w.start_us || w.end_us > v.duration_us + 50_000) return null
    previous = w.end_us
  }
  if (v.source && (typeof v.source.id !== 'string' || typeof v.source.signature !== 'string')) return null
  return v
}

const tokensOf = (text: string) => text.split(/\s+/).filter(Boolean)
const bare = (token: string) => token.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** When each word of `text` is spoken, by the word's position among the
 *  whitespace-separated words of the caption; null without usable timing. */
export function captionWordTimes(timing: CaptionTiming, text: string): Array<{ word: number; start_us: number; end_us: number }> | null {
  if (timing.text !== text || timing.provenance === 'none' || !timing.words.length) return null
  // The word each character of the text is in.
  const wordAt: number[] = []
  let words = 0
  for (let i = 0; i < text.length; i++) {
    const space = /\s/.test(text[i]!)
    if (!space && (i === 0 || /\s/.test(text[i - 1]!))) words++
    wordAt.push(space ? -1 : words - 1)
  }
  const shift = timing.shift_us ?? 0
  const out: Array<{ word: number; start_us: number; end_us: number }> = []
  const lengths: number[] = []
  let cursor = 0
  for (const w of timing.words) {
    const at = text.indexOf(w.text.trim(), cursor)
    if (at < 0) return null
    cursor = at + w.text.trim().length
    const word = wordAt[at]!
    const last = out.at(-1)
    // Several timed pieces of one written word light it for all of them.
    if (last?.word === word) last.end_us = w.end_us - shift
    else {
      out.push({ word, start_us: w.start_us - shift, end_us: w.end_us - shift })
      lengths.push(w.text.trim().length)
    }
  }
  spreadBunched(out, lengths)
  return out
}

/** Less than this each and a highlight would skip words. */
const MIN_WORD_US = 100_000

/** Engines often give neighbouring words one instant (whisper does on Hebrew).
 *  Such a run shares the time up to the next word that has its own, by length. */
function spreadBunched(out: Array<{ start_us: number; end_us: number }>, lengths: number[]): void {
  for (let i = 0; i < out.length;) {
    let j = i
    while (j + 1 < out.length && out[j + 1]!.start_us - out[i]!.start_us < MIN_WORD_US * (j + 1 - i)) j++
    if (j > i) {
      const from = out[i]!.start_us
      const to = Math.max(out[j + 1]?.start_us ?? out[j]!.end_us, from + MIN_WORD_US * (j - i + 1))
      const total = lengths.slice(i, j + 1).reduce((a, b) => a + b, 0)
      let at = from
      for (let k = i; k <= j; k++) {
        const next = k === j ? to : at + Math.round(((to - from) * lengths[k]!) / total)
        out[k]!.start_us = at
        out[k]!.end_us = next
        at = next
      }
    }
    i = j + 1
  }
}

/** The timing of a caption whose text was edited: words that stayed keep their
 *  times, and the ones that changed share the time of what they replaced, by
 *  length. */
export function retimeCaption(timing: CaptionTiming, text: string): CaptionTiming | null {
  const old = captionWordTimes(timing, timing.text)
  const before = tokensOf(timing.text), after = tokensOf(text)
  if (!old || !after.length) return null
  const shift = timing.shift_us ?? 0
  const times = new Map(old.map((w) => [w.word, { start: w.start_us + shift, end: w.end_us + shift }]))
  // Longest common subsequence of the words, punctuation and case aside.
  const same = (i: number, j: number) => bare(before[i]!) === bare(after[j]!) && times.has(i)
  const table = Array.from({ length: before.length + 1 }, () => new Array<number>(after.length + 1).fill(0))
  for (let i = before.length - 1; i >= 0; i--)
    for (let j = after.length - 1; j >= 0; j--)
      table[i]![j] = same(i, j) ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
  const kept: Array<[number, number]> = []
  for (let i = 0, j = 0; i < before.length && j < after.length;) {
    if (same(i, j)) { kept.push([i, j]); i++; j++ }
    else if (table[i + 1]![j]! >= table[i]![j + 1]!) i++
    else j++
  }
  const words: CaptionWord[] = []
  let exact = true
  let fromOld = 0, fromNew = 0, clock = 0
  for (const [i, j] of [...kept, [before.length, after.length] as [number, number]]) {
    if (j > fromNew) {
      exact = false
      const replaced = [...times.entries()].filter(([w]) => w >= fromOld && w < i).map(([, t]) => t)
      const start = Math.max(clock, replaced[0]?.start ?? clock)
      const end = Math.max(start, replaced.at(-1)?.end ?? times.get(i)?.start ?? timing.duration_us)
      const added = after.slice(fromNew, j)
      const length = added.reduce((n, t) => n + t.length, 0)
      let at = start
      for (const token of added) {
        const next = Math.min(end, at + Math.round(((end - start) * token.length) / length))
        words.push({ text: token, start_us: at, end_us: next })
        at = next
      }
      clock = end
    }
    if (i < before.length) {
      const t = times.get(i)!
      const start = Math.max(clock, t.start)
      words.push({ text: after[j]!, start_us: start, end_us: Math.max(start, t.end) })
      clock = Math.max(start, t.end)
    }
    fromOld = i + 1
    fromNew = j + 1
  }
  return { ...timing, text, words, provenance: exact ? timing.provenance : 'interpolated_from_cue' }
}
