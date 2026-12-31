// Reads what a Text layer wears (`shared/effects/textLook.ts`) at one moment,
// as the numbers its letters are drawn with.
import { VISUAL_EFFECT_PARAMS } from "../../../shared/effects/params";
import { isTextKind, TEXT_UNITS, type TextKind, type TextUnit } from "../../../shared/effects/textLook";
import type { EffectView } from "../../ipc";
import { resolveAnimated } from "../animated";
import { isEffectDisabled, overrideFor } from "../effects/effectOverrides";

export interface TextLook {
  /** Two CSS colors and the way from one to the other, degrees. */
  gradient?: { from: string; to: string; angle: number };
  /** `size` in font sizes, `strength` 0 to 1. */
  glow?: { color: string; size: number; strength: number };
  /** `pad` in font sizes; `radius` 0 to 1 of the most the box can take. */
  background?: { color: string; pad: number; radius: number; whole: boolean };
  /** -1 to 1; a full circle at either end, smiling below 0. */
  bend?: number;
}
export interface TextSplit { unit: TextUnit; spread: number }

const css = (r: number, g: number, b: number, a = 1) => `rgba(${[r, g, b].map((v) => Math.round(v * 255)).join()},${a})`;

export function textLookOf(effects: readonly EffectView[], tInLayerUs: number): { look: TextLook | undefined; split: TextSplit | undefined } {
  const look: TextLook = {};
  let split: TextSplit | undefined;
  for (const view of effects) {
    if (!view.enabled || !isTextKind(view.kind) || isEffectDisabled(view.id)) continue;
    const specs = VISUAL_EFFECT_PARAMS[view.kind]!;
    const at = (key: string) => overrideFor(view.id, key) ?? resolveAnimated(view.params[key], tInLayerUs, specs[key]!.default);
    const color = (suffix = "", alpha = 1) => css(at(`red${suffix}`), at(`green${suffix}`), at(`blue${suffix}`), alpha);
    // The last of a kind wins.
    const read: Record<TextKind, () => void> = {
      text_gradient: () => { look.gradient = { from: color(), to: color("2"), angle: at("angle") }; },
      text_glow: () => { look.glow = { color: color(), size: at("size") / 100, strength: at("strength") / 100 }; },
      text_background: () => { look.background = { color: color("", at("opacity") / 100), pad: at("padding") / 100, radius: at("radius") / 100, whole: at("whole") >= 0.5 }; },
      text_curve: () => { look.bend = at("bend") / 100; },
      text_split: () => { split = { unit: TEXT_UNITS[Math.round(at("unit"))] ?? "word", spread: at("spread") / 100 }; },
    };
    read[view.kind]();
  }
  if (look.glow && (look.glow.strength <= 0 || look.glow.size <= 0)) delete look.glow;
  if (Math.abs(look.bend ?? 0) < 0.005) delete look.bend;
  return { look: Object.keys(look).length ? look : undefined, split };
}
