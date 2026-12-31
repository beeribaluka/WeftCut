// What the Text section offers: plain sizes, the ready looks captions also
// use, and titles made of a few texts that come and go together. Everything a
// design makes is ordinary Text layers, so all of it stays editable.
//
// Sizes are shares of the frame's shorter side and places are shares of the
// frame, so a design fits any shape.

import { CAPTION_STYLES, captionStyle, captionStyleLook, type StyleColor } from './captionStyles'
import type { TextIntro, TextOutro } from './textAnimation'

const rgb = (hex: number, a = 255): StyleColor => ({ r: (hex >> 16) & 255, g: (hex >> 8) & 255, b: hex & 255, a })
const unit = (hex: number, suffix = '') => ({ [`red${suffix}`]: ((hex >> 16) & 255) / 255, [`green${suffix}`]: ((hex >> 8) & 255) / 255, [`blue${suffix}`]: (hex & 255) / 255 })

const WHITE = rgb(0xffffff), INK = rgb(0x14161c)

export interface DesignEffect { kind: string; params: Record<string, number> }

/** One text of a title. */
export interface TitlePart {
  he: string
  en: string
  font: string
  weight: number
  size: number
  color: StyleColor
  x?: number
  y: number
  /** Most of the frame's width it may take before it wraps; default 0.88. */
  width?: number
  align?: 'Left' | 'Center' | 'Right'
  turn?: number
  spacing?: number
  outline?: { color: StyleColor; em: number }
  shadow?: { color: StyleColor; dx: number; dy: number; blur: number }
  effects?: DesignEffect[]
  intro?: TextIntro
  outro?: TextOutro
  introUs?: number
  /** Seconds after the first text. */
  after?: number
}

export interface TitleDesign { id: string; he: string; en: string; parts: readonly TitlePart[] }

const box = (hex: number, padding = 30, radius = 40, opacity = 100, whole = 0): DesignEffect => ({ kind: 'text_background', params: { ...unit(hex), opacity, padding, radius, whole } })
const gradient = (a: number, b: number, angle = 90): DesignEffect => ({ kind: 'text_gradient', params: { ...unit(a), ...unit(b, '2'), angle } })
const glow = (hex: number, size = 40, strength = 70): DesignEffect => ({ kind: 'text_glow', params: { ...unit(hex), size, strength } })
/** 0 lines, 1 words, 2 letters. */
const parts = (by: 0 | 1 | 2, spread = 35): DesignEffect => ({ kind: 'text_split', params: { unit: by, spread } })
const drop = { color: rgb(0x000000, 150), dx: 0, dy: 0.04, blur: 0.14 }

export const TITLE_DESIGNS: readonly TitleDesign[] = [
  { id: 'title-offer', he: 'מבצע', en: 'Offer', parts: [
    { he: 'רק השבוע', en: 'This week only', font: 'Heebo', weight: 700, size: 0.05, color: INK, y: 0.36, effects: [box(0xffffff, 40, 100)], intro: 'SlideDown', outro: 'FadeOut' },
    { he: '50% הנחה', en: '50% off', font: 'Rubik', weight: 900, size: 0.17, color: WHITE, y: 0.47, turn: -5, shadow: drop, effects: [gradient(0xffe45c, 0xff8a1f), parts(2, 25)], intro: 'Pop', outro: 'ScaleOut', after: 0.15 },
    { he: 'על כל הקולקציה', en: 'On the whole collection', font: 'Heebo', weight: 700, size: 0.055, color: WHITE, y: 0.57, effects: [box(0xe0243d, 35, 30)], intro: 'SlideUp', outro: 'FadeOut', after: 0.45 },
  ] },
  { id: 'title-launch', he: 'השקה', en: 'Launch', parts: [
    { he: 'חדש', en: 'New', font: 'Assistant', weight: 600, size: 0.045, color: rgb(0xbfd3ff), y: 0.41, spacing: 0.35, shadow: drop, intro: 'FadeIn', outro: 'FadeOut' },
    { he: 'שם המוצר', en: 'Product name', font: 'Heebo', weight: 800, size: 0.13, color: WHITE, y: 0.49, shadow: drop, intro: 'BlurIn', introUs: 700_000, outro: 'BlurOut', after: 0.2 },
    { he: 'משפט אחד שמסביר למה', en: 'One line that says why', font: 'Assistant', weight: 400, size: 0.05, color: WHITE, y: 0.575, shadow: drop, effects: [parts(1, 30)], intro: 'SlideUp', outro: 'FadeOut', after: 0.6 },
  ] },
  { id: 'title-quote', he: 'ציטוט', en: 'Quote', parts: [
    { he: '״זה שינה לי את הבוקר״', en: '“It changed my mornings”', font: 'Frank Ruhl Libre', weight: 700, size: 0.085, color: WHITE, y: 0.46, width: 0.8, shadow: drop, effects: [parts(1, 40)], intro: 'FadeIn', introUs: 1_200_000, outro: 'FadeOut' },
    { he: 'לקוחה מרוצה', en: 'A happy customer', font: 'Assistant', weight: 600, size: 0.042, color: INK, y: 0.58, effects: [box(0xf5d9a6, 45, 100)], intro: 'FadeIn', outro: 'FadeOut', after: 0.9 },
  ] },
  { id: 'title-question', he: 'שאלה פותחת', en: 'Opening question', parts: [
    { he: 'גם אתם עושים את הטעות הזאת?', en: 'Do you make this mistake too?', font: 'Secular One', weight: 400, size: 0.105, color: WHITE, y: 0.4, width: 0.86, outline: { color: rgb(0x000000), em: 0.12 }, effects: [parts(1, 60)], intro: 'Pop', introUs: 900_000, outro: 'SlideUp' },
  ] },
  { id: 'title-step', he: 'שלב ממוספר', en: 'Numbered step', parts: [
    { he: '1', en: '1', font: 'Rubik', weight: 900, size: 0.16, color: WHITE, y: 0.36, effects: [box(0x5b4bff, 55, 100)], intro: 'SpinIn', outro: 'ScaleOut' },
    { he: 'מה עושים קודם', en: 'What to do first', font: 'Rubik', weight: 700, size: 0.08, color: WHITE, y: 0.5, shadow: drop, intro: 'SlideUp', outro: 'FadeOut', after: 0.2 },
  ] },
  { id: 'title-name', he: 'שם ותפקיד', en: 'Name and role', parts: [
    { he: 'שם מלא', en: 'Full name', font: 'Heebo', weight: 800, size: 0.065, color: INK, y: 0.76, effects: [box(0xffffff, 35, 15)], intro: 'SlideRight', outro: 'FadeOut' },
    { he: 'התפקיד שלי', en: 'What I do', font: 'Heebo', weight: 500, size: 0.042, color: WHITE, y: 0.813, effects: [box(0x14161c, 45, 15, 90)], intro: 'SlideLeft', outro: 'FadeOut', after: 0.15 },
  ] },
  { id: 'title-compare', he: 'לפני ואחרי', en: 'Before and after', parts: [
    { he: 'לפני', en: 'Before', font: 'Rubik', weight: 800, size: 0.075, color: WHITE, x: 0.74, y: 0.12, width: 0.4, effects: [box(0x6b7280, 40, 100, 90)], intro: 'SlideLeft', outro: 'FadeOut' },
    { he: 'אחרי', en: 'After', font: 'Rubik', weight: 800, size: 0.075, color: WHITE, x: 0.26, y: 0.12, width: 0.4, effects: [box(0x12a150, 40, 100)], intro: 'SlideRight', outro: 'FadeOut', after: 0.3 },
  ] },
  { id: 'title-sign', he: 'שלט זוהר', en: 'Glowing sign', parts: [
    { he: 'פתוח עכשיו', en: 'Open now', font: 'Varela Round', weight: 400, size: 0.12, color: rgb(0xfff2fb), y: 0.45, effects: [glow(0xff2bd6, 55, 85), { kind: 'text_curve', params: { bend: 22 } }], intro: 'BlurIn', introUs: 600_000, outro: 'BlurOut' },
    { he: 'בואו לבקר', en: 'Come and visit', font: 'Karantina', weight: 700, size: 0.075, color: WHITE, y: 0.55, effects: [glow(0x25d9ff, 45, 80)], intro: 'FadeIn', outro: 'FadeOut', after: 0.4 },
  ] },
  { id: 'title-action', he: 'קריאה לפעולה', en: 'Call to action', parts: [
    { he: 'מוכנים להתחיל?', en: 'Ready to start?', font: 'Heebo', weight: 800, size: 0.095, color: WHITE, y: 0.44, shadow: drop, intro: 'SlideUp', outro: 'FadeOut' },
    { he: 'להזמנה עכשיו', en: 'Order now', font: 'Heebo', weight: 700, size: 0.06, color: INK, y: 0.56, effects: [box(0xffc93c, 70, 100)], intro: 'Bounce', outro: 'ScaleOut', after: 0.4 },
  ] },
  { id: 'title-lines', he: 'שלוש שורות', en: 'Three lines', parts: [
    { he: 'פחות רעש', en: 'Less noise', font: 'Suez One', weight: 400, size: 0.1, color: WHITE, y: 0.39, shadow: drop, intro: 'SlideRight', outro: 'FadeOut' },
    { he: 'יותר זמן', en: 'More time', font: 'Suez One', weight: 400, size: 0.1, color: WHITE, y: 0.47, shadow: drop, intro: 'SlideLeft', outro: 'FadeOut', after: 0.35 },
    { he: 'הכול פשוט', en: 'All simple', font: 'Suez One', weight: 400, size: 0.1, color: WHITE, y: 0.55, shadow: drop, effects: [gradient(0x7ef0c0, 0x4aa8ff, 0)], intro: 'SlideRight', outro: 'FadeOut', after: 0.7 },
  ] },
]

/** The plain sizes, each a share of the frame's shorter side. */
export const TEXT_SIZES = { heading: { size: 0.11, weight: 800 }, subheading: { size: 0.07, weight: 700 }, body: { size: 0.045, weight: 400 } } as const
export type TextSizeId = keyof typeof TEXT_SIZES

export const TEXT_SIZE_IDS = Object.keys(TEXT_SIZES) as TextSizeId[]
/** Looks that dress one text, the ones captions wear too. */
export const TEXT_LOOK_IDS: readonly string[] = CAPTION_STYLES.map((s) => s.id)
export const TITLE_DESIGN_IDS: readonly string[] = TITLE_DESIGNS.map((d) => d.id)
export const DESIGN_IDS: readonly string[] = [...TEXT_SIZE_IDS, ...TEXT_LOOK_IDS, ...TITLE_DESIGN_IDS]

/** Everything about a text but its words and its place, in the project's own
 *  fields, and the text effects it wears. */
export interface TextLookRecord {
  params: {
    font: { family: string; weight: number; italic?: boolean; size_px?: number }
    color: StyleColor
    outline: { color: StyleColor; width: number } | null
    shadow: { color: StyleColor; offset_x: number; offset_y: number; blur: number } | null
    background?: StyleColor | null
    letter_spacing?: number
    line_height?: number
    intro: TextIntro | null
    outro: TextOutro | null
    intro_us?: number | null
    outro_us?: number | null
  }
  effects: DesignEffect[]
}

/** A look the person saved. */
export interface TextPreset extends TextLookRecord { id: string; name: string }

/** A ready look's record for text of `sizePx`. */
export function lookRecord(id: string, sizePx: number): TextLookRecord | null {
  const style = captionStyle(id)
  if (!style) return null
  const look = captionStyleLook(style, sizePx)
  return { effects: [], params: {
    font: { family: look.font_family, weight: look.font_weight }, color: look.color,
    outline: look.outline_width > 0 ? { color: look.outline_color ?? rgb(0), width: look.outline_width } : null,
    shadow: look.shadow, background: look.background,
    // A word reveal needs no speech; the spoken word's marks do.
    intro: look.intro, outro: null,
  } }
}

/** One text ready to become a layer. */
export interface PlacedText extends TextLookRecord {
  content: string
  sizePx: number
  x: number
  y: number
  boxW: number
  align: 'Left' | 'Center' | 'Right'
  turn: number
  afterUs: number
}

export interface DesignRequest { design: string; texts?: readonly string[] | null; language: 'he' | 'en'; frame: { width: number; height: number }; preset?: TextPreset | null }

const SAMPLE = { he: { heading: 'הכותרת שלי', subheading: 'כותרת משנה', body: 'כאן כותבים את הטקסט' }, en: { heading: 'My title', subheading: 'A subtitle', body: 'Write your text here' } }

/** The texts a design makes, in order; null for a design nobody has. */
export function designTexts({ design, texts, language, frame, preset }: DesignRequest): PlacedText[] | null {
  const side = Math.min(frame.width, frame.height)
  const px = (em: number, size: number) => Math.round(em * size * 10) / 10
  const words = (i: number, usual: string) => texts?.[i]?.trim() ? texts[i]! : usual
  const single = (look: TextLookRecord, sizePx: number, usual: string): PlacedText[] => [{ ...look, content: words(0, usual), sizePx, x: frame.width / 2, y: frame.height / 2, boxW: Math.round(frame.width * 0.88), align: 'Center', turn: 0, afterUs: 0 }]
  if (preset) return single(preset, preset.params.font.size_px ?? Math.round(side * 0.09), SAMPLE[language].heading)
  if (design in TEXT_SIZES) {
    const { size, weight } = TEXT_SIZES[design as TextSizeId]
    return single({ effects: [], params: { font: { family: 'Heebo', weight }, color: WHITE, outline: null, shadow: null, intro: null, outro: null } }, Math.round(side * size), SAMPLE[language][design as TextSizeId])
  }
  const sizePx = Math.round(side * 0.1)
  const look = lookRecord(design, sizePx)
  if (look) return single(look, sizePx, SAMPLE[language].heading)
  const title = TITLE_DESIGNS.find((d) => d.id === design)
  if (!title) return null
  return title.parts.map((part, i): PlacedText => {
    const size = Math.round(side * part.size)
    return {
      content: words(i, part[language]), sizePx: size, x: Math.round(frame.width * (part.x ?? 0.5)), y: Math.round(frame.height * part.y),
      boxW: Math.round(frame.width * (part.width ?? 0.88)), align: part.align ?? 'Center', turn: part.turn ?? 0, afterUs: Math.round((part.after ?? 0) * 1e6),
      effects: part.effects ?? [],
      params: {
        font: { family: part.font, weight: part.weight }, color: part.color,
        outline: part.outline ? { color: part.outline.color, width: px(part.outline.em, size) } : null,
        shadow: part.shadow ? { color: part.shadow.color, offset_x: px(part.shadow.dx, size), offset_y: px(part.shadow.dy, size), blur: px(part.shadow.blur, size) } : null,
        ...(part.spacing ? { letter_spacing: px(part.spacing, size) } : {}),
        intro: part.intro ?? null, outro: part.outro ?? null, ...(part.introUs ? { intro_us: part.introUs } : {}),
      },
    }
  })
}
