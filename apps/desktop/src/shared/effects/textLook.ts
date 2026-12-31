/** What a text can wear beside its color, outline and shadow, and how its
 *  entrance is shared out. Each is a visual effect on the Text layer, so it is
 *  saved, copied and undone like one, but the letters are drawn with it
 *  instead of being filtered. */
export const TEXT_KINDS = ['text_gradient', 'text_glow', 'text_background', 'text_curve', 'text_split'] as const
export type TextKind = typeof TEXT_KINDS[number]
export const isTextKind = (kind: string): kind is TextKind => (TEXT_KINDS as readonly string[]).includes(kind)

/** `text_split.unit`, by its number. */
export const TEXT_UNITS = ['line', 'word', 'letter'] as const
export type TextUnit = typeof TEXT_UNITS[number]
