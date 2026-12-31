// apps/desktop/src/shared/textAnimation.ts
//
// What a Text layer's `intro` / `outro` preset does at a given time — the one
// definition the preview and the export bake both play (they share the
// renderer's composition walk). A preset is semantic, not keyframes: it stays
// attached to the layer's own start and end, so trimming or moving the layer
// keeps the entrance at the head and the exit at the tail.
//
// Durations and travel: docs/render.md#text-entrance-and-exit-presets.

export type TextIntro = 'FadeIn' | 'SlideUp' | 'SlideDown' | 'Typewriter' | 'Pop' | 'ScaleIn' | 'BlurIn' | 'WordReveal' | 'SlideLeft' | 'SlideRight' | 'ZoomOut' | 'Bounce' | 'SpinIn'
export type TextOutro = 'FadeOut' | 'SlideUp' | 'SlideDown' | 'ScaleOut' | 'BlurOut'
export const TEXT_INTROS: readonly TextIntro[] = ['FadeIn', 'SlideUp', 'SlideDown', 'Typewriter', 'Pop', 'ScaleIn', 'BlurIn', 'WordReveal', 'SlideLeft', 'SlideRight', 'ZoomOut', 'Bounce', 'SpinIn']
export const TEXT_OUTROS: readonly TextOutro[] = ['FadeOut', 'SlideUp', 'SlideDown', 'ScaleOut', 'BlurOut']
/** How a caption's words come on as they are spoken: each arriving in its own
 *  way, filling with the highlight colour, or shown one at a time. */
export type WordMotion = 'Pop' | 'Slide' | 'Fade' | 'Fill' | 'Single'
export const WORD_MOTIONS: readonly WordMotion[] = ['Pop', 'Slide', 'Fade', 'Fill', 'Single']
/** How long one word takes to come on. */
export const WORD_ON_US = 180_000

/** One word `sinceUs` after it began to be spoken; before that it is not there. */
export function spokenWordAt(motion: WordMotion, sinceUs: number, fontSizePx: number): TextAnimationFrame {
  const frame: TextAnimationFrame = { opacity: 1, dy: 0, dx: 0, rotation: 0, scale: 1, blur: 0, visibleChars: null, visibleWords: null }
  if (motion === 'Fill' || motion === 'Single') return frame
  const x = clamp01(sinceUs / WORD_ON_US)
  frame.opacity = sinceUs < 0 ? 0 : clamp01(motion === 'Pop' ? x * 3 : x)
  if (motion === 'Pop') frame.scale = 0.6 + 0.4 * textEase('Back', x)
  else if (motion === 'Slide') frame.dy = (1 - textEase('EaseOut', x)) * SLIDE_EM * fontSizePx
  return frame
}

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
/** Where Zoom Out starts from, and what Spin In turns through. */
const ZOOM_FROM = 1.6
const SPIN_FROM_DEG = -14
/** How far above its place Bounce starts, in font sizes, and a sideways slide
 *  from beside it. */
const BOUNCE_EM = 1.2
const SIDE_EM = 1.5

/** The layer's own settings for its presets; null or absent is the default. */
export interface TextAnimTiming {
  intro_us?: number | null
  outro_us?: number | null
  intro_easing?: TextEasing | null
  outro_easing?: TextEasing | null
  /** The text comes and goes in `count` parts, each starting `spread` of a
   *  part's own length after the one before it. */
  split?: { count: number; spread: number } | null
}

/** Entrances that already come a part at a time; a split leaves them alone. */
const OWN_PARTS: readonly string[] = ['Typewriter', 'WordReveal']
/** Parts a split adds to the length of an entrance or exit left to itself. */
const splitLength = (split: { count: number; spread: number }) => 1 + (split.count - 1) * split.spread

export interface TextAnimationFrame {
  /** Multiplies the layer's own opacity. */
  opacity: number
  /** Added to the layer's y, composition px (positive is down). */
  dy: number
  /** Added to the layer's x, composition px (positive is right). */
  dx: number
  /** Added to the layer's rotation, degrees. */
  rotation: number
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

const isOutro = (outro: string | null | undefined) => (TEXT_OUTROS as readonly string[]).includes(outro ?? '')

/** Falls to 1, bouncing off it twice on the way. */
function bounceOut(x: number): number {
  const n = 7.5625, d = 2.75
  if (x < 1 / d) return n * x * x
  if (x < 2 / d) return n * (x - 1.5 / d) ** 2 + 0.75
  if (x < 2.5 / d) return n * (x - 2.25 / d) ** 2 + 0.9375
  return n * (x - 2.625 / d) ** 2 + 0.984375
}

/** How long the entrance plays from the layer's start and the exit into its
 *  end, µs; 0 for none. Outside these the presets leave the layer as it is. */
export function textAnimationSpans(intro: string | null | undefined, outro: string | null | undefined, durUs: number, chars: number, timing: TextAnimTiming = {}, words = 1): { intro: number; outro: number } {
  if (!(durUs > 0)) return { intro: 0, outro: 0 }
  const span = Math.min(TEXT_ANIM_US, durUs / 3)
  const set = (us: number | null | undefined, fallback: number) => (us != null && us > 0 ? Math.min(us, durUs) : fallback)
  const parts = timing.split ? Math.min(span * splitLength(timing.split), durUs * 0.6) : span
  return {
    intro: !intro ? 0 : set(timing.intro_us,
      intro === 'Typewriter' ? Math.min(chars * TYPE_US_PER_CHAR, durUs / 2)
        : intro === 'WordReveal' ? Math.min(words * WORD_US, durUs * 0.6)
        : parts),
    outro: isOutro(outro) ? set(timing.outro_us, parts) : 0,
  }
}

export function textAnimationAt(intro: string | null | undefined, outro: string | null | undefined, tUs: number, durUs: number, fontSizePx: number, chars: number, timing: TextAnimTiming = {}, words = 1): TextAnimationFrame {
  const frame: TextAnimationFrame = { opacity: 1, dy: 0, dx: 0, rotation: 0, scale: 1, blur: 0, visibleChars: null, visibleWords: null }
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
    } else if (intro === 'Bounce') {
      // The bounce is its own curve; an easing on top would bend it twice.
      frame.dy -= (1 - bounceOut(x)) * BOUNCE_EM * fontSizePx
      frame.opacity *= clamp01(x * 4)
    } else {
      const p = textEase(timing.intro_easing ?? (intro === 'Pop' || intro === 'SpinIn' ? 'Back' : 'EaseOut'), x)
      if (intro === 'Pop') {
        frame.scale = POP_FROM + (1 - POP_FROM) * p
        frame.opacity *= clamp01(x * 3)
      } else {
        frame.opacity *= clamp01(p)
        if (intro === 'ScaleIn') frame.scale = SCALE_FROM + (1 - SCALE_FROM) * p
        else if (intro === 'BlurIn') frame.blur = (1 - clamp01(p)) * BLUR_EM * fontSizePx
        else if (intro === 'SlideUp') frame.dy += (1 - p) * travel
        else if (intro === 'SlideDown') frame.dy -= (1 - p) * travel
        // Named for the way the text travels.
        else if (intro === 'SlideLeft') frame.dx += (1 - p) * SIDE_EM * fontSizePx
        else if (intro === 'SlideRight') frame.dx -= (1 - p) * SIDE_EM * fontSizePx
        else if (intro === 'ZoomOut') frame.scale = ZOOM_FROM + (1 - ZOOM_FROM) * p
        else if (intro === 'SpinIn') {
          frame.scale = POP_FROM + (1 - POP_FROM) * p
          frame.rotation = (1 - p) * SPIN_FROM_DEG
        }
      }
    }
  }
  if (isOutro(outro)) {
    const q = textEase(timing.outro_easing ?? 'EaseOut', (durUs - tUs) / spans.outro)
    frame.opacity *= clamp01(q)
    if (outro === 'SlideUp') frame.dy -= (1 - q) * travel
    else if (outro === 'SlideDown') frame.dy += (1 - q) * travel
    else if (outro === 'ScaleOut') frame.scale *= SCALE_FROM + (1 - SCALE_FROM) * clamp01(q)
    else if (outro === 'BlurOut') frame.blur = Math.max(frame.blur, (1 - clamp01(q)) * BLUR_EM * fontSizePx)
  }
  return frame
}

/** Whether a split changes how this entrance or exit plays. */
export const splitApplies = (intro: string | null | undefined, outro: string | null | undefined): boolean =>
  (!!intro && !OWN_PARTS.includes(intro)) || isOutro(outro)

/** One part of a split text. The first part comes first and leaves first. */
export function textPartAt(intro: string | null | undefined, outro: string | null | undefined, tUs: number, durUs: number, fontSizePx: number, timing: TextAnimTiming, part: number): TextAnimationFrame {
  const split = timing.split ?? { count: 1, spread: 0 }
  const spans = textAnimationSpans(intro, outro, durUs, 0, timing)
  const own = (span: number) => span / splitLength(split)
  const entering = intro && !OWN_PARTS.includes(intro)
  const inUs = own(spans.intro), outUs = own(spans.outro)
  // Each end is played as if the part were alone with it.
  const a = textAnimationAt(entering ? intro : null, null, tUs - part * split.spread * inUs, durUs, fontSizePx, 0, { ...timing, intro_us: inUs })
  const leaves = durUs - spans.outro + part * split.spread * outUs + outUs
  const b = spans.outro > 0 ? textAnimationAt(null, outro, tUs, leaves, fontSizePx, 0, { ...timing, outro_us: outUs }) : null
  return !b ? a : {
    ...a, opacity: a.opacity * b.opacity, dx: a.dx + b.dx, dy: a.dy + b.dy,
    rotation: a.rotation + b.rotation, scale: a.scale * b.scale, blur: Math.max(a.blur, b.blur),
  }
}
