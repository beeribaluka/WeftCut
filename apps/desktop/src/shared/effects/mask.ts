/** Mask effects: one visual effect kind per shape. Geometry is normalized to
 *  the SOURCE picture: (x, y) the centre, width/height fractions of it. */
export const MASK_SHAPES = ['rectangle', 'ellipse', 'linear'] as const
export type MaskShape = typeof MASK_SHAPES[number]
export const maskKind = (shape: MaskShape): string => `mask_${shape}`
export const isMaskKind = (kind: string): boolean => kind.startsWith('mask_')
