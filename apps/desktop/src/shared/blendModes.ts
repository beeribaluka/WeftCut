/** How a clip's picture mixes with what is under it. The names are the ones
 *  project files have always been able to hold. */
export const BLEND_MODES = ['Normal', 'Multiply', 'Screen', 'Overlay', 'Darken', 'Lighten', 'Add', 'Difference'] as const
export type BlendMode = typeof BLEND_MODES[number]
export const isBlendMode = (v: unknown): v is BlendMode => (BLEND_MODES as readonly unknown[]).includes(v)
