import { describe, expect, it } from 'vitest'
import { createTurnDetector, encodeWav } from './audio'
import { pickVoice, sentences, speakable, speechLanguage } from './speak'

describe('encodeWav', () => {
  it('writes a 16-bit mono header and clips what is out of range', () => {
    const wav = encodeWav(new Float32Array([0, 2, -2]), 16_000)
    const view = new DataView(wav.buffer)
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF')
    expect(view.getUint32(24, true)).toBe(16_000)
    expect(view.getUint32(40, true)).toBe(6)
    expect([view.getInt16(44, true), view.getInt16(46, true), view.getInt16(48, true)]).toEqual([0, 32767, -32768])
  })
})

describe('createTurnDetector', () => {
  const run = (levels: [number, number][]) => {
    const step = createTurnDetector(0)
    let now = 0
    const seen: string[] = []
    for (const [level, ms] of levels) {
      for (let t = 0; t < ms; t += 50) seen.push(step(level, (now += 50)))
      }
    return seen
  }

  it('ends the turn after speech followed by silence', () => {
    const seen = run([[0.002, 500], [0.2, 1000], [0.002, 1600]])
    expect(seen).toContain('speaking')
    expect(seen.at(-1)).toBe('done')
  })

  it('does not end on a short pause inside a sentence', () => {
    expect(run([[0.2, 1000], [0.002, 900], [0.2, 500]])).not.toContain('done')
  })

  it('takes a click for silence and gives up after a long wait', () => {
    const seen = run([[0.5, 100], [0.002, 31_000]])
    expect(seen).not.toContain('done')
    expect(seen.at(-1)).toBe('silent')
  })
})

describe('reading aloud', () => {
  it('drops markup and links', () => {
    expect(speakable('- **חתכתי** את הקטע\n- ראו https://example.com/x')).toBe('חתכתי את הקטע ראו')
  })

  it('splits into sentences', () => {
    expect(sentences('עשיתי. רוצים עוד? כן')).toEqual(['עשיתי.', 'רוצים עוד?', 'כן'])
  })

  it('picks a local Hebrew voice, old tag included, or none', () => {
    const voices = [
      { lang: 'en-US', localService: true, name: 'a' },
      { lang: 'he-IL', localService: false, name: 'b' },
      { lang: 'iw-IL', localService: true, name: 'c' },
    ]
    expect(pickVoice(voices, speechLanguage('שלום'))?.name).toBe('c')
    expect(pickVoice(voices.slice(0, 1), 'he')).toBeNull()
  })
})
