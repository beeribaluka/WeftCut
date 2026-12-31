/** What fills the frame behind a clip that does not cover it. Each kind is a
 *  visual effect on the clip, so it is saved, keyed, copied and undone like
 *  one, but it draws under the clip instead of filtering it. A clip shows its
 *  last enabled backdrop only. */
export const BACKDROP_KINDS = ['backdrop_blur', 'backdrop_color', 'backdrop_gradient'] as const
export type BackdropKind = typeof BACKDROP_KINDS[number]
export const isBackdropKind = (kind: string): kind is BackdropKind => (BACKDROP_KINDS as readonly string[]).includes(kind)
