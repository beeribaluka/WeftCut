import { describe, expect, it } from 'vitest'
import { applyMergeCaptions } from './captions'
import { applyReplaceInCaptions, applySplitCaption, applyWrapCaptions } from './captionEdit'
import { applyTranscripts } from './textCorrection'
import { CAPTION_TIMING_KEY, captionWordTimes, readCaptionTiming } from '../../../shared/captionTiming'
import { seededGen, type IdGen } from '../ids'
import { blankProject, type Layer, type Project, type TextParams } from '../model'

const S = 1_000_000

/** A project whose captions are spoken a word every half second. */
function spoken(...cues: Array<[number, string]>): { p: Project; ids: IdGen; cues: () => Layer[] } {
  const ids = seededGen(), p = blankProject(ids, 'captions')
  applyTranscripts(p, ids, [{ word_timing: 'exact', segments: cues.map(([start, text]) => {
    const words = text.split(' ').map((w, i) => ({ text: w, t_start_us: start + i * S / 2, t_end_us: start + (i + 1) * S / 2 }))
    return { text, t_start_us: start, t_end_us: words.at(-1)!.t_end_us, words }
  }) }], p.root_id)
  return { p, ids, cues: () => Object.values(p.compositions).flatMap((c) => c.tracks).filter((t) => t.role === 'Caption').flatMap((t) => t.layers).sort((a, b) => a.t_start_us - b.t_start_us) }
}
const text = (l: Layer) => (l.params as TextParams).content
/** When each word is spoken, on the timeline. */
const times = (l: Layer) => captionWordTimes(readCaptionTiming(l.metadata[CAPTION_TIMING_KEY])!, text(l))!.map((w) => l.t_start_us + w.start_us)

describe('split_caption', () => {
  it('cuts at the word that starts the second one, and both keep their times', () => {
    const { p, ids, cues } = spoken([S, 'היום אנחנו מדברים על עריכה'])
    applySplitCaption(p, ids, cues()[0]!.id, 2)
    expect(cues().map(text)).toEqual(['היום אנחנו', 'מדברים על עריכה'])
    expect(cues().map((l) => [l.t_start_us, l.t_end_us])).toEqual([[S, 2 * S], [2 * S, 3.5 * S]])
    expect(cues().map(times)).toEqual([[S, 1.5 * S], [2 * S, 2.5 * S, 3 * S]])
  })

  it('refuses a word count that leaves one side empty', () => {
    const { p, ids, cues } = spoken([0, 'one two'])
    for (const n of [0, 2, 1.5]) expect(() => applySplitCaption(p, ids, cues()[0]!.id, n)).toThrow()
  })

  it('merging puts it back, times and all', () => {
    const { p, ids, cues } = spoken([0, 'one two three four'])
    const before = times(cues()[0]!)
    applySplitCaption(p, ids, cues()[0]!.id, 2)
    applyMergeCaptions(p, cues().map((l) => l.id))
    expect(cues().map(text)).toEqual(['one two\nthree four'])
    expect(times(cues()[0]!)).toEqual(before)
  })
})

describe('replace_in_captions', () => {
  const ask = (find: string, replace: string, more = {}) => ({ find, replace, match_case: false, whole_word: false, ...more })

  it('replaces everywhere and keeps the word times', () => {
    const { p, cues } = spoken([0, 'קלוד עורך סרטון'], [3 * S, 'שאלו את קלוד'])
    expect(applyReplaceInCaptions(p, ask('קלוד', 'Claude'), null)).toMatchObject({ replaced: 2, removed: [] })
    expect(cues().map(text)).toEqual(['Claude עורך סרטון', 'שאלו את Claude'])
    expect(times(cues()[0]!)).toEqual([0, S / 2, S])
  })

  it('a whole word is not found inside a longer one, in Hebrew too', () => {
    const { p, cues } = spoken([0, 'של שלום של'])
    applyReplaceInCaptions(p, ask('של', 'X', { whole_word: true }), null)
    expect(text(cues()[0]!)).toBe('X שלום X')
  })

  it('reads the search as plain text, and an emptied caption goes', () => {
    const { p, cues } = spoken([0, 'a.b axb'], [3 * S, 'אממ'])
    applyReplaceInCaptions(p, ask('a.b', '$&'), null)
    expect(text(cues()[0]!)).toBe('$& axb')
    expect(applyReplaceInCaptions(p, ask('אממ', ''), null).removed).toHaveLength(1)
    expect(cues()).toHaveLength(1)
  })
})

describe('wrap_captions', () => {
  it('breaks lines between words and cuts a long caption where it is spoken', () => {
    const { p, ids, cues } = spoken([0, 'one two three four five six seven eight'])
    const before = times(cues()[0]!)
    const { added } = applyWrapCaptions(p, ids, 9, 2, null)
    expect(added.length).toBeGreaterThan(0)
    for (const cue of cues()) {
      expect(text(cue).split('\n').length).toBeLessThanOrEqual(2)
      for (const line of text(cue).split('\n')) expect(line.length).toBeLessThanOrEqual(9)
    }
    expect(cues().map((l) => text(l).replace(/\n/g, ' ')).join(' ')).toBe('one two three four five six seven eight')
    expect(cues().flatMap(times)).toEqual(before)
    // Fitting them again changes nothing.
    expect(applyWrapCaptions(p, ids, 9, 2, null)).toEqual({ layers: [], added: [] })
  })
})
