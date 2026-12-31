import { GRADE_KINDS } from './grading'
import { BACKDROP_KINDS, isBackdropKind } from './backdrop'
import { isMotionKind } from '../clipMotion'
import { isTextKind } from './textLook'

/** Effects that are chosen as one thing. Putting a family on a clip replaces
 *  what the clip had of it and leaves the rest of its effects where they were. */
export const EFFECT_FAMILIES = {
  grade: GRADE_KINDS,
  backdrop: BACKDROP_KINDS,
  motion_in: ['motion_in'],
  motion_out: ['motion_out'],
  motion_loop: ['motion_loop'],
} as const satisfies Record<string, readonly string[]>
export type EffectFamily = keyof typeof EFFECT_FAMILIES
export const EFFECT_FAMILY_NAMES = Object.keys(EFFECT_FAMILIES) as EffectFamily[]

/** Effects as plain numbers, in order, unmoving. */
export interface EffectStep { kind: string; params: Record<string, number> }

/** Kinds the filter chain passes over: a backdrop draws under the clip, a
 *  motion moves it and a text's own are drawn into its letters. */
export const isOffChainKind = (kind: string): boolean => isBackdropKind(kind) || isMotionKind(kind) || isTextKind(kind)
