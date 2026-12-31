import { describe, expect, it } from 'vitest'
import { splitApplies, TEXT_ANIM_US, textAnimationAt, textAnimationSpans, textPartAt } from './textAnimation'

const S = 1_000_000

describe('textAnimationAt', () => {
  it('is the identity with no presets, and holds full strength between entrance and exit', () => {
    expect(textAnimationAt(null, null, 0, 4 * S, 72, 5)).toEqual({ opacity: 1, dy: 0, dx: 0, rotation: 0, scale: 1, blur: 0, visibleChars: null, visibleWords: null })
    expect(textAnimationAt('FadeIn', 'FadeOut', 2 * S, 4 * S, 72, 5)).toEqual({ opacity: 1, dy: 0, dx: 0, rotation: 0, scale: 1, blur: 0, visibleChars: null, visibleWords: null })
  })

  it('fades in from nothing at the head and out to nothing at the tail', () => {
    expect(textAnimationAt('FadeIn', 'FadeOut', 0, 4 * S, 72, 5).opacity).toBe(0)
    expect(textAnimationAt('FadeIn', 'FadeOut', TEXT_ANIM_US, 4 * S, 72, 5).opacity).toBe(1)
    expect(textAnimationAt('FadeIn', 'FadeOut', 4 * S, 4 * S, 72, 5).opacity).toBe(0)
    const mid = textAnimationAt('FadeIn', null, TEXT_ANIM_US / 2, 4 * S, 72, 5).opacity
    expect(mid).toBeGreaterThan(0.5)
    expect(mid).toBeLessThan(1)
  })

  it('slides up into place from half the font size below, and up and away on exit', () => {
    expect(textAnimationAt('SlideUp', null, 0, 4 * S, 80, 5)).toMatchObject({ dy: 40, opacity: 0 })
    expect(textAnimationAt('SlideUp', null, TEXT_ANIM_US, 4 * S, 80, 5).dy).toBe(0)
    expect(textAnimationAt(null, 'SlideUp', 4 * S, 4 * S, 80, 5).dy).toBe(-40)
    expect(textAnimationAt('SlideDown', 'SlideDown', 0, 4 * S, 80, 5).dy).toBe(-40)
  })

  it('compresses into a third of a short layer', () => {
    expect(textAnimationAt('FadeIn', null, 300_000, 900_000, 72, 5).opacity).toBe(1)
  })

  it('types a character every 40 ms, over at most half the layer', () => {
    expect(textAnimationAt('Typewriter', null, 0, 4 * S, 72, 10).visibleChars).toBe(0)
    expect(textAnimationAt('Typewriter', null, 200_000, 4 * S, 72, 10).visibleChars).toBe(5)
    expect(textAnimationAt('Typewriter', null, 400_000, 4 * S, 72, 10).visibleChars).toBeNull()
    expect(textAnimationAt('Typewriter', null, 500_000, 2 * S, 72, 100).visibleChars).toBe(50)
  })

  it('pops from half size past full size and settles', () => {
    expect(textAnimationAt('Pop', null, 0, 4 * S, 72, 5)).toMatchObject({ scale: 0.5, opacity: 0 })
    expect(textAnimationAt('Pop', null, TEXT_ANIM_US * 0.75, 4 * S, 72, 5).scale).toBeGreaterThan(1)
    expect(textAnimationAt('Pop', null, TEXT_ANIM_US, 4 * S, 72, 5).scale).toBe(1)
  })

  it('scales and sharpens into place', () => {
    expect(textAnimationAt('ScaleIn', null, 0, 4 * S, 72, 5)).toMatchObject({ scale: 0.75, opacity: 0 })
    expect(textAnimationAt('BlurIn', null, 0, 4 * S, 100, 5).blur).toBeCloseTo(35)
    expect(textAnimationAt('BlurIn', null, TEXT_ANIM_US, 4 * S, 100, 5).blur).toBe(0)
  })

  it('reveals a word at a time', () => {
    const at = (t: number) => textAnimationAt('WordReveal', null, t, 4 * S, 72, 20, {}, 4).visibleWords
    expect([at(0), at(250_000), at(500_000), at(999_000), at(S)]).toEqual([1, 2, 3, 4, null])
  })

  it('takes the layer’s own duration and easing', () => {
    const slow = { intro_us: 2 * S, intro_easing: 'Linear' as const, outro_us: S, outro_easing: 'Linear' as const }
    expect(textAnimationAt('FadeIn', 'FadeOut', S, 4 * S, 72, 5, slow).opacity).toBe(0.5)
    expect(textAnimationAt('FadeIn', 'FadeOut', 3.5 * S, 4 * S, 72, 5, slow).opacity).toBe(0.5)
  })
})

describe('a text in parts', () => {
  const S = 1_000_000
  const timing = { split: { count: 4, spread: 0.5 } }
  const at = (t: number, part: number) => textPartAt('SlideUp', 'FadeOut', t, 4 * S, 100, timing, part)

  it('takes longer than the whole text would, and starts part after part', () => {
    const spans = textAnimationSpans('SlideUp', 'FadeOut', 4 * S, 0, timing)
    expect(spans).toEqual({ intro: 1 * S, outro: 1 * S })
    expect([0, 1, 2, 3].map((part) => at(0.3 * S, part).opacity > 0)).toEqual([true, true, false, false])
    expect([0, 1, 2, 3].every((part) => at(1 * S, part).opacity === 1 && at(1 * S, part).dy === 0)).toBe(true)
  })

  it('leaves in the same order, and is gone by the end', () => {
    const late = 3.4 * S
    expect(at(late, 0).opacity).toBeLessThan(at(late, 1).opacity)
    expect(at(late, 3).opacity).toBe(1)
    expect([0, 1, 2, 3].map((part) => at(4 * S, part).opacity)).toEqual([0, 0, 0, 0])
  })

  it('keeps a length that was set, shared by the parts', () => {
    expect(textAnimationSpans('Pop', null, 4 * S, 0, { ...timing, intro_us: 2 * S }).intro).toBe(2 * S)
    expect(textPartAt('Pop', null, 1.9 * S, 4 * S, 100, { ...timing, intro_us: 2 * S }, 3).opacity).toBe(1)
  })

  it('leaves an entrance that has parts of its own', () => {
    expect([splitApplies('Typewriter', null), splitApplies('Typewriter', 'FadeOut'), splitApplies('Pop', null), splitApplies(null, null)]).toEqual([false, true, true, false])
  })
})
