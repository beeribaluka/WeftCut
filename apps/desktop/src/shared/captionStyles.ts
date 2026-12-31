// Ready caption looks. A style sets every part of how captions look except
// their size and place, so picking another one leaves nothing of the last.
// Measures are in font sizes and become pixels for each caption's own size.
//
// One definition for both doors: the Caption Panel's gallery and the
// `set_caption_look` tool.

import type { TextIntro } from './textAnimation'

export interface StyleColor { r: number; g: number; b: number; a: number }

const rgb = (hex: number, a = 255): StyleColor => ({ r: (hex >> 16) & 255, g: (hex >> 8) & 255, b: hex & 255, a })

const WHITE = rgb(0xffffff)
const BLACK = rgb(0x000000)
const YELLOW = rgb(0xffd60a)

export interface CaptionStyle {
  id: string
  /** Name shown in the Hebrew interface and in any other. */
  he: string
  en: string
  font: string
  weight: number
  color: StyleColor
  outline?: { color: StyleColor; em: number }
  shadow?: { color: StyleColor; dx: number; dy: number; blur: number }
  background?: StyleColor
  highlight?: StyleColor
  highlightBox?: StyleColor
  highlightScale?: number
  wordsPerLine?: number
  intro?: TextIntro
}

const soft = { color: rgb(0x000000, 170), dx: 0, dy: 0.05, blur: 0.12 }
const glow = (hex: number) => ({ color: rgb(hex), dx: 0, dy: 0, blur: 0.28 })

export const CAPTION_STYLES: readonly CaptionStyle[] = [
  { id: 'classic', he: 'קלאסי', en: 'Classic', font: 'Heebo', weight: 700, color: WHITE, outline: { color: BLACK, em: 0.12 } },
  { id: 'spoken-yellow', he: 'מילה צהובה', en: 'Yellow word', font: 'Rubik', weight: 900, color: WHITE, outline: { color: BLACK, em: 0.18 }, highlight: YELLOW, highlightScale: 1.18, wordsPerLine: 3 },
  { id: 'spoken-box', he: 'קופסה סגולה', en: 'Purple box', font: 'Assistant', weight: 800, color: WHITE, shadow: soft, highlightBox: rgb(0x7c3aed), wordsPerLine: 3 },
  { id: 'spoken-green', he: 'קריוקי ירוק', en: 'Green karaoke', font: 'Rubik', weight: 800, color: WHITE, outline: { color: BLACK, em: 0.14 }, highlight: rgb(0x39ff88), wordsPerLine: 4, intro: 'WordReveal' },
  { id: 'neon-blue', he: 'ניאון תכלת', en: 'Blue neon', font: 'Varela Round', weight: 400, color: WHITE, shadow: glow(0x00d4ff), intro: 'BlurIn' },
  { id: 'neon-pink', he: 'ניאון ורוד', en: 'Pink neon', font: 'Karantina', weight: 700, color: WHITE, shadow: glow(0xff2bd6), outline: { color: rgb(0xff2bd6), em: 0.04 }, intro: 'ScaleIn' },
  { id: 'dark-box', he: 'רקע כהה', en: 'Dark box', font: 'Heebo', weight: 500, color: WHITE, background: rgb(0x000000, 185), intro: 'FadeIn' },
  { id: 'paper', he: 'פתק לבן', en: 'White note', font: 'Assistant', weight: 700, color: rgb(0x111111), background: rgb(0xffffff, 235), intro: 'SlideUp' },
  { id: 'bold-yellow', he: 'צהוב קופץ', en: 'Bouncing yellow', font: 'Secular One', weight: 400, color: YELLOW, outline: { color: BLACK, em: 0.18 }, intro: 'Bounce' },
  { id: 'headline', he: 'כותרת תלת ממד', en: '3D headline', font: 'Suez One', weight: 400, color: WHITE, shadow: { color: rgb(0xe0115f), dx: 0.08, dy: 0.08, blur: 0 }, intro: 'ScaleIn' },
  { id: 'comic', he: 'קומיקס', en: 'Comic', font: 'Rubik', weight: 900, color: rgb(0x111111), outline: { color: WHITE, em: 0.24 }, shadow: { color: rgb(0x000000, 200), dx: 0.07, dy: 0.09, blur: 0 }, intro: 'Pop', wordsPerLine: 3 },
  { id: 'fire', he: 'אש', en: 'Fire', font: 'Rubik', weight: 900, color: rgb(0xffb000), outline: { color: rgb(0x7a0c00), em: 0.16 }, shadow: glow(0xff4d00), highlight: WHITE, highlightScale: 1.15, wordsPerLine: 3 },
  { id: 'handwriting', he: 'כתב יד', en: 'Handwriting', font: 'Amatic SC', weight: 700, color: WHITE, shadow: soft, intro: 'Typewriter' },
  { id: 'minimal', he: 'מינימלי', en: 'Minimal', font: 'Assistant', weight: 400, color: WHITE, shadow: soft, intro: 'FadeIn' },
  { id: 'glitch', he: 'גליץ\'', en: 'Glitch', font: 'Rubik Glitch', weight: 400, color: WHITE, shadow: { color: rgb(0x00e5ff, 220), dx: -0.06, dy: 0, blur: 0 }, outline: { color: rgb(0xff0054), em: 0.03 }, intro: 'ZoomOut' },
  { id: 'montserrat', he: 'אנגלית: מודגש', en: 'Bold English', font: 'Montserrat, Heebo', weight: 900, color: WHITE, outline: { color: BLACK, em: 0.14 }, highlight: rgb(0x39ff88), highlightScale: 1.15, wordsPerLine: 3 },
  { id: 'bebas', he: 'אנגלית: קולנועי', en: 'Cinema', font: 'Bebas Neue, Heebo', weight: 400, color: WHITE, shadow: soft, intro: 'SlideUp' },
  { id: 'anton', he: 'אנגלית: חזק', en: 'Impact', font: 'Anton, Rubik', weight: 400, color: YELLOW, outline: { color: BLACK, em: 0.16 }, intro: 'Pop', wordsPerLine: 2 },
]

export const CAPTION_STYLE_IDS: readonly string[] = CAPTION_STYLES.map((style) => style.id)

export function captionStyle(id: string): CaptionStyle | undefined {
  return CAPTION_STYLES.find((style) => style.id === id)
}

/** The style as a full caption patch for text of `sizePx`. */
export function captionStyleLook(style: CaptionStyle, sizePx: number) {
  const px = (em: number) => Math.round(em * sizePx * 10) / 10
  return {
    font_family: style.font,
    font_weight: style.weight,
    color: style.color,
    outline_width: style.outline ? Math.max(1, px(style.outline.em)) : 0,
    ...(style.outline ? { outline_color: style.outline.color } : {}),
    shadow: style.shadow
      ? { color: style.shadow.color, offset_x: px(style.shadow.dx), offset_y: px(style.shadow.dy), blur: px(style.shadow.blur) }
      : null,
    background: style.background ?? null,
    highlight_color: style.highlight ?? null,
    highlight_bg: style.highlightBox ?? null,
    highlight_scale: style.highlightScale ?? null,
    words_per_line: style.wordsPerLine ?? null,
    intro: style.intro ?? null,
    outro: null,
    word_motion: null,
  }
}
