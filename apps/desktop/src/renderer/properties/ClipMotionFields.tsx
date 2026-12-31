// The ready animations of a clip: how it comes on, how it leaves and what it
// does meanwhile. Pointing at a tile plays it on the tile.

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { MOTION_KINDS, MOTION_PRESETS, motionAt, type MotionKind, type MotionPreset } from "../../shared/clipMotion";
import { VISUAL_EFFECT_PARAMS } from "../../shared/effects/params";
import { tryMutate } from "../errors/tryMutate";
import { applyEffectSet, type EffectView, type LayerSummary } from "../ipc";
import { useSelectedLayerIds } from "../state/selectionStore";
import { useOpenComposition } from "../state/projectStore";
import { AdjustRow } from "./AdjustRow";
import type { AdjustProps } from "./AdjustPanel";
import { useLayerReadOnly } from "./LayerEditing";
import { PropSection } from "./PropSection";
import { useEffectEdit } from "./useEffectEdit";

const TIME = { motion_in: "duration", motion_out: "duration", motion_loop: "period" } as const;
const full = (kind: MotionKind, params: Readonly<Record<string, number>>) =>
  ({ ...Object.fromEntries(Object.entries(VISUAL_EFFECT_PARAMS[kind]!).map(([key, spec]) => [key, spec.default])), ...params });

/** The preset a clip's animation still is, its length aside. */
function presetOf(effect: EffectView | undefined): string | null {
  if (!effect) return null;
  const kind = effect.kind as MotionKind;
  const now = full(kind, Object.fromEntries(Object.entries(effect.params).map(([key, track]) => [key, track.mode === "Static" ? track.value : NaN])));
  return MOTION_PRESETS[kind].find((p) => Object.entries(full(kind, p.params)).every(([key, v]) => key === TIME[kind] || now[key] === v))?.id ?? null;
}

const TILE = { width: 64, height: 40 };
const LOOK_US = 1_200_000;
function play(node: HTMLElement, kind: MotionKind, preset: MotionPreset): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const values = full(kind, preset.params);
  const set = kind === "motion_in" ? { in: values } : kind === "motion_out" ? { out: values } : { loop: values };
  const frames = Array.from({ length: 49 }, (_, i) => {
    const m = motionAt(set, i / 48 * LOOK_US, LOOK_US);
    return {
      transform: `translate(${m.dx * TILE.width}px, ${m.dy * TILE.height}px) rotate(${m.rotation}deg) scale(${m.scale})`,
      opacity: String(m.opacity), filter: `blur(${m.blur * 5}px)`,
    };
  });
  for (const running of node.getAnimations()) running.cancel();
  node.animate(frames, { duration: LOOK_US / 1000 });
}

function Tuning({ kind, ...props }: AdjustProps & { kind: MotionKind }) {
  const { t } = useTranslation();
  const [more, setMore] = useState(false);
  const edit = useEffectEdit(props.layer, kind, props.tInLayerUs, props.playheadInSpan, props.onMutated);
  const params = Object.keys(VISUAL_EFFECT_PARAMS[kind]!).filter((p) => p !== TIME[kind] && p !== "bounce");
  const row = (param: string) => (
    <AdjustRow key={param} edit={edit} kind={kind} param={param} label={t(`effects.${kind}.params.${param}`)} layerId={props.layer.id} canKey={false} />
  );
  return (
    <>
      {row(TIME[kind])}
      {more && params.map(row)}
      <Button size="xs" variant="ghost" className="clip-motion-more" aria-expanded={more} onClick={() => setMore(!more)}>{t(more ? "clip_motion.less" : "clip_motion.more")}</Button>
    </>
  );
}

export function ClipMotionFields(props: AdjustProps) {
  const { t } = useTranslation();
  const readOnly = useLayerReadOnly();
  const selected = useSelectedLayerIds();
  const comp = useOpenComposition();
  const { layer, onMutated } = props;
  // Text comes and goes letter by letter, with presets of its own.
  const kinds = layer.params.kind === "Text" ? (["motion_loop"] as const) : MOTION_KINDS;
  const [kind, setKind] = useState<MotionKind>(kinds[0]);
  const effect = layer.effects.find((e) => e.kind === kind);
  const active = presetOf(effect);
  // Everything selected that can move takes the choice in the same undo step.
  const targets = (comp?.tracks ?? []).flatMap((track) => (track.locked ? [] : track.layers))
    .filter((l: LayerSummary) => l.id === layer.id || (selected.has(l.id) && !l.locked && "scale_x" in l.params)).map((l) => l.id);
  const put = (preset: MotionPreset | null) => {
    const length = effect?.params[TIME[kind]];
    const kept = kind !== "motion_loop" && length?.mode === "Static" ? { duration: length.value } : {};
    void tryMutate(() => applyEffectSet(targets, kind, preset ? [{ kind, params: { ...kept, ...preset.params } }] : []).then(onMutated), "Animate clip");
  };
  const tile = (id: string, preset: MotionPreset | null) => (
    <button
      key={id}
      type="button"
      className="clip-motion-tile"
      data-motion={id}
      aria-pressed={preset ? active === id : !effect}
      disabled={readOnly}
      onPointerEnter={(event) => { const node = event.currentTarget.querySelector<HTMLElement>(".clip-motion-card"); if (preset && node) play(node, kind, preset); }}
      onFocus={(event) => { const node = event.currentTarget.querySelector<HTMLElement>(".clip-motion-card"); if (preset && node) play(node, kind, preset); }}
      onClick={() => put(preset)}
    >
      <span className="clip-motion-stage" aria-hidden>{preset ? <span className="clip-motion-card" /> : <span className="clip-motion-none" />}</span>
      <span className="clip-motion-name">{t(`clip_motion.${id}`)}</span>
    </button>
  );
  return (
    <PropSection layerKind={layer.kind} sectionId="motion" title={t("clip_motion.title")}>
      <div className="clip-motion" data-testid="clip-motion">
        {kinds.length > 1 && <div className="prop-flags" role="tablist" aria-label={t("clip_motion.title")}>
          {kinds.map((k) => (
            <button key={k} type="button" role="tab" className="clip-motion-tab" aria-selected={k === kind} data-on={layer.effects.some((e) => e.kind === k) || undefined} onClick={() => setKind(k)}>
              {t(`clip_motion.${k}`)}
            </button>
          ))}
        </div>}
        <div className="clip-motion-grid">
          {tile("none", null)}
          {MOTION_PRESETS[kind].map((preset) => tile(preset.id, preset))}
        </div>
      </div>
      {effect && <Tuning key={kind} kind={kind} {...props} />}
    </PropSection>
  );
}
