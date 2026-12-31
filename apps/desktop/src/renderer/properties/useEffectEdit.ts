// Reading and changing the clip's effects by kind, for the panes that show an
// effect as part of the picture rather than as a card. The first change adds
// the effect; a drag draws live and lands as one undo step.

import { useEffect, useRef } from "react";
import { KEY_SETTLE_MS } from "../components/AppSlider";
import { effectParamDefault } from "../../shared/effects/params";
import { tryMutate } from "../errors/tryMutate";
import { addEffect, removeEffect, updateLayerParamTracks, type AnimTrack, type EffectView, type LayerSummary } from "../ipc";
import { autoKeyTrack } from "../keyframe/autoKey";
import { liftToKeyframed, removeKeyframe, upsertKeyframe } from "../keyframe/edits";
import { keyTimeUs } from '../../shared/keyframe';
import { resolveAnimated } from "../render/animated";
import { clearTransientOverrides, setDraftEffect, setTransientOverrides } from "../render/effects/effectOverrides";
import { create } from "zustand";
import { useLayerReadOnly } from "./LayerEditing";

type Values = Readonly<Record<string, number>>;
/** What a drag shows until it lands, so every control of an effect follows. */
const useDraft = create<{ kind: string | null; values: Values }>(() => ({ kind: null, values: {} }));

export type KeyState = "none" | "keyed" | "here";

export interface EffectEdit {
  effect: EffectView | undefined;
  value: (param: string) => number;
  keyState: (param: string) => KeyState;
  /** False where a keyed value has no moment to be written at. */
  writable: (param: string) => boolean;
  preview: (values: Values) => void;
  commit: (values: Values) => Promise<void>;
  /** One arrow press of a run: shown at once, written when the run stops. */
  nudge: (values: Values) => void;
  toggleKey: (param: string) => Promise<void>;
  reset: () => Promise<void>;
  changed: boolean;
}

export function useEffectEdit(layer: LayerSummary, kind: string, tInLayerUs: number, playheadInSpan: boolean, onMutated: () => Promise<void>): EffectEdit {
  const readOnly = useLayerReadOnly();
  const draft = useDraft((s) => (s.kind === kind ? s.values : null));
  const effect = layer.effects.find((e) => e.kind === kind);
  // A drag left behind by a change of selection must not stick to the clip.
  useEffect(() => () => { setDraftEffect(layer.id, null); useDraft.setState({ kind: null, values: {} }); }, [layer.id]);

  const fallback = (param: string) => effectParamDefault(kind, param) ?? 0;
  const track = (param: string): AnimTrack<number> => effect?.params[param] ?? { mode: "Static", value: fallback(param) };
  const stored = (param: string) => resolveAnimated(track(param), tInLayerUs, fallback(param));
  const path = (param: string) => `effects[${effect!.id}].params[${param}]`;
  const settle = (written?: Values) => {
    // A newer drag is already under way: what it shows is not this write's.
    if (written && useDraft.getState().values !== written) return;
    if (effect) clearTransientOverrides(effect.id);
    setDraftEffect(layer.id, null);
    useDraft.setState({ kind: null, values: {} });
  };
  const write = async (tracks: Record<string, AnimTrack<number>>) => {
    const written = useDraft.getState().values;
    await tryMutate(
      () => (effect ? updateLayerParamTracks(layer.id, Object.entries(tracks).map(([param, next]) => [path(param), next])) : addEffect(layer.id, kind, tracks)).then(onMutated),
      "Adjust picture",
    );
    settle(written);
  };
  const keyHere = (param: string) => {
    const of = track(param);
    return of.mode === "Keyframed" ? of.value.find((key) => Math.abs(keyTimeUs(key) - tInLayerUs) < 1000) : undefined;
  };
  const preview = (values: Values) => {
    useDraft.setState({ kind, values });
    if (effect) setTransientOverrides(effect.id, { ...values });
    else setDraftEffect(layer.id, { kind, params: values });
  };
  const commit = (values: Values) => write(Object.fromEntries(Object.entries(values).map(([param, value]) => [param, autoKeyTrack(track(param), tInLayerUs, value)])));
  // The run ends in a later render, which knows the clip as it is by then.
  const latest = useRef(commit);
  latest.current = commit;
  const run = useRef<{ timer: number; land: () => void } | null>(null);
  const landRun = () => {
    const waiting = run.current;
    if (!waiting) return;
    window.clearTimeout(waiting.timer);
    run.current = null;
    waiting.land();
  };
  // Undo right after a run of presses is meant for that run.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey) landRun(); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  return {
    effect,
    value: (param) => draft?.[param] ?? stored(param),
    keyState: (param) => (track(param).mode !== "Keyframed" ? "none" : keyHere(param) ? "here" : "keyed"),
    writable: (param) => !readOnly && (track(param).mode === "Static" || playheadInSpan),
    preview,
    commit,
    nudge: (values) => {
      if (run.current) window.clearTimeout(run.current.timer);
      const all = { ...(draft ?? {}), ...values };
      preview(all);
      run.current = { timer: window.setTimeout(landRun, KEY_SETTLE_MS), land: () => void latest.current(all) };
    },
    toggleKey: async (param) => {
      const of = track(param);
      const here = keyHere(param);
      if (of.mode !== "Keyframed") await write({ [param]: liftToKeyframed(stored(param), tInLayerUs) });
      else if (here) await write({ [param]: removeKeyframe(of, here.id, here.value) });
      else await write({ [param]: upsertKeyframe(of, tInLayerUs, stored(param)) });
    },
    reset: async () => {
      if (effect) await tryMutate(() => removeEffect(layer.id, effect.id).then(onMutated), "Reset adjustments");
      settle();
    },
    changed: !!effect && Object.entries(effect.params).some(([param, of]) => of.mode !== "Static" || of.value !== fallback(param)),
  };
}
