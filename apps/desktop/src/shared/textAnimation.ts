// apps/desktop/src/shared/textAnimation.ts
//
// What a Text layer's `intro` / `outro` preset does at a given time — the one
// definition the preview and the export bake both play (they share the
// renderer's composition walk). A preset is semantic, not keyframes: it stays
// attached to the layer's own start and end, so trimming or moving the layer
// keeps the entrance at the head and the exit at the tail.
//
// Durations and travel: docs/render.md#text-entrance-and-exit-presets.

export type TextIntro = 'FadeIn' | 'SlideUp' | 'SlideDown' | 'Typewriter' | 'Pop' | 'ScaleIn' | 'BlurIn' | 'WordReveal'
export type TextOutro = 'FadeOut' | 'SlideUp' | 'SlideDown'
export const TEXT_INTROS: readonly TextIntro[] = ['FadeIn', 'SlideUp', 'SlideDown', 'Typewriter', 'Pop', 'ScaleIn', 'BlurIn', 'WordReveal']
export const TEXT_OUTROS: readonly TextOutro[] = ['FadeOut', 'SlideUp', 'SlideDown']
export type TextEasing = 'Linear' | 'EaseIn' | 'EaseOut' | 'EaseInOut' | 'Back'
export const TEXT_EASINGS: readonly TextEasing[] = ['Linear', 'EaseIn', 'EaseOut', 'EaseInOut', 'Back']
/** The longest entrance or exit a layer can be given. */
export const TEXT_ANIM_MAX_US = 10_000_000

/** An entrance or exit runs this long, or a third of the layer if that is
 *  shorter, so a short layer still spends most of its time readable. */
export const TEXT_ANIM_US = 400_000
/** A slide travels half the font size. */
const SLIDE_EM = 0.5
/** Typewriter reveals a character per 40 ms, over at most half the layer. */
const TYPE_US_PER_CHAR = 40_000
/** Word reveal takes this long a word, over at most 60% of the layer. */
const WORD_US = 250_000
/** Where Pop and Scale In start from, and how far Blur In is out of focus. */
const POP_FROM = 0.5
const SCALE_FROM = 0.75
const BLUR_EM = 0.35

/** The layer's own settings for its presets; null or absent is the default. */
export interface TextAnimTiming {
  intro_us?: number | null
  outro_us?: number | null
  intro_easing?: TextEasing | null
  outro_easing?: TextEasing | null
}

export interface TextAnimationFrame {
  /** Multiplies the layer's own opacity. */
  opacity: number
  /** Added to the layer's y, composition px (positive is down). */
  dy: number
  /** Multiplies the layer's own scale. */
  scale: number
  /** Blur radius, composition px before `scale`. */
  blur: number
  /** How many characters show, or null for all of them. */
  visibleChars: number | null
  /** How many words show, or null for all of them. The layout keeps the room of
   *  the hidden ones. */
  visibleWords: number | null
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)

export function textEase(easing: TextEasing, x: number): number {
  const t = clamp01(x)
  switch (easing) {
    case 'Linear': return t
    case 'EaseIn': return t ** 3
    case 'EaseInOut': return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    // Goes about 10% past the end and settles.
    case 'Back': { const c = 1.70158, u = t - 1; return t === 0 ? 0 : t === 1 ? 1 : 1 + (c + 1) * u ** 3 + c * u ** 2 }
    default: return 1 - (1 - t) ** 3
  }
}

export const textWords = (content: string): string[] => content.split(/\s+/).filter(Boolean)

const isOutro = (outro: string | null | undefined) => outro === 'FadeOut' || outro === 'SlideUp' || outro === 'SlideDown'

/** How long the entrance plays from the layer's start and the exit into its
 *  end, µs; 0 for none. Outside these the presets leave the layer as it is. */
export function textAnimationSpans(intro: string | null | undefined, outro: string | null | undefined, durUs: number, chars: number, timing: TextAnimTiming = {}, words = 1): { intro: number; outro: number } {
  if (!(durUs > 0)) return { intro: 0, outro: 0 }
  const span = Math.min(TEXT_ANIM_US, durUs / 3)
  const set = (us: number | null | undefined, fallback: number) => (us != null && us > 0 ? Math.min(us, durUs) : fallback)
  return {
    intro: !intro ? 0 : set(timing.intro_us,
      intro === 'Typewriter' ? Math.min(chars * TYPE_US_PER_CHAR, durUs / 2)
        : intro === 'WordReveal' ? Math.min(words * WORD_US, durUs * 0.6)
        : span),
    outro: isOutro(outro) ? set(timing.outro_us, span) : 0,
  }
}

export function textAnimationAt(intro: string | null | undefined, outro: string | null | undefined, tUs: number, durUs: number, fontSizePx: number, chars: number, timing: TextAnimTiming = {}, words = 1): TextAnimationFrame {
  const frame: TextAnimationFrame = { opacity: 1, dy: 0, scale: 1, blur: 0, visibleChars: null, visibleWords: null }
  if (!(durUs > 0)) return frame
  const spans = textAnimationSpans(intro, outro, durUs, chars, timing, words)
  const travel = SLIDE_EM * fontSizePx
  if (intro && spans.intro > 0 && tUs < spans.intro) {
    const x = clamp01(tUs / spans.intro)
    if (intro === 'Typewriter') {
      frame.visibleChars = Math.ceil(chars * textEase(timing.intro_easing ?? 'Linear', x))
    } else if (intro === 'WordReveal') {
      // The first word is there from the first frame.
      frame.visibleWords = Math.min(words, Math.floor(words * textEase(timing.intro_easing ?? 'Linear', x)) + 1)
    } else {
      const p = textEase(timing.intro_easing ?? (intro === 'Pop' ? 'Back' : 'EaseOut'), x)
      if (intro === 'Pop') {
        frame.scale = POP_FROM + (1 - POP_FROM) * p
        frame.opacity *= clamp01(x * 3)
      } else {
        frame.opacity *= clamp01(p)
        if (intro === 'ScaleIn') frame.scale = SCALE_FROM + (1 - SCALE_FROM) * p
        else if (intro === 'BlurIn') frame.blur = (1 - clamp01(p)) * BLUR_EM * fontSizePx
        else if (intro === 'SlideUp') frame.dy += (1 - p) * travel
        else if (intro === 'SlideDown') frame.dy -= (1 - p) * travel
      }
    }
  }
  if (isOutro(outro)) {
    const q = textEase(timing.outro_easing ?? 'EaseOut', (durUs - tUs) / spans.outro)
    frame.opacity *= clamp01(q)
    if (outro === 'SlideUp') frame.dy -= (1 - q) * travel
    else if (outro === 'SlideDown') frame.dy += (1 - q) * travel
  }
  return frame
}
