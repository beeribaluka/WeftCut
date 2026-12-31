// Looks the user saved, kept on this computer so every project has them.

import type { EffectStep } from "../../shared/effects/families";
import { create } from "zustand";
import { effectParamDefault } from "../../shared/effects/params";
import { isGradeKind } from "../../shared/effects/grading";
import type { LayerSummary } from "../ipc";
import { resolveAnimated } from "../render/animated";

const KEY = "blink.grades";
export interface SavedGrade { id: string; name: string; steps: EffectStep[] }

const read = (): SavedGrade[] => {
  try {
    const kept = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? "[]") as SavedGrade[];
    return Array.isArray(kept) ? kept.filter((g) => g && typeof g.name === "string" && Array.isArray(g.steps)) : [];
  } catch { return []; }
};

export const useSavedGrades = create<{ saved: SavedGrade[]; copied: EffectStep[] | null }>(() => ({ saved: read(), copied: null }));

const keep = (saved: SavedGrade[]) => {
  globalThis.localStorage?.setItem(KEY, JSON.stringify(saved));
  useSavedGrades.setState({ saved });
};

/** The clip's color as it looks at this moment, without its keyframes. */
export function gradeOf(layer: LayerSummary, tInLayerUs: number): EffectStep[] {
  return layer.effects.filter((e) => e.enabled && isGradeKind(e.kind)).map((e) => ({
    kind: e.kind,
    params: Object.fromEntries(Object.entries(e.params).map(([name, track]) => [name, resolveAnimated(track, tInLayerUs, effectParamDefault(e.kind, name) ?? 0)])),
  }));
}

/** A name used again replaces the look that had it. */
export function saveGrade(name: string, steps: EffectStep[]): void {
  keep([...useSavedGrades.getState().saved.filter((g) => g.name !== name), { id: crypto.randomUUID(), name, steps }]);
}
export const forgetGrade = (id: string): void => keep(useSavedGrades.getState().saved.filter((g) => g.id !== id));
