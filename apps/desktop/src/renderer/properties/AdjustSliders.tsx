// Picture adjustments as a column of lines. Each one is an ordinary effect on
// the clip's chain, added the first time its line is moved.

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { VISUAL_EFFECT_PARAMS } from "../../shared/effects/params";
import { AppSlider } from "../components/AppSlider";
import { tryMutate } from "../errors/tryMutate";
import { addEffect, updateLayerParamTrack, updateLayerParamTracks, type LayerSummary } from "../ipc";
import { autoKeyTrack } from "../keyframe/autoKey";
import { resolveAnimated } from "../render/animated";
import { clearTransientOverrides, setTransientOverrides } from "../render/effects/effectOverrides";
import { useLayerReadOnly } from "./LayerEditing";

const ADJUSTMENTS = ["brightness", "contrast", "saturation", "temperature", "tint", "highlights", "gamma", "sharpen"] as const;
type Adjustment = (typeof ADJUSTMENTS)[number];

export function AdjustSliders({ layer, tInLayerUs, playheadInSpan, onMutated }: {
  layer: LayerSummary;
  tInLayerUs: number;
  playheadInSpan: boolean;
  onMutated: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const readOnly = useLayerReadOnly();
  const [draft, setDraft] = useState<Partial<Record<Adjustment, number>>>({});
  /** Effects being added, so one drag adds one effect. */
  const adding = useRef(new Map<Adjustment, Promise<string>>());
  useEffect(() => { adding.current.clear(); setDraft({}); }, [layer.id]);

  const effectOf = (kind: Adjustment) => (layer.effects ?? []).find((e) => e.kind === kind);
  const amountOf = (kind: Adjustment) => {
    const track = effectOf(kind)?.params.amount ?? { mode: "Static" as const, value: 0 };
    return { track, value: resolveAnimated(track, tInLayerUs, 0) };
  };
  const idOf = (kind: Adjustment): Promise<string> => {
    const existing = effectOf(kind)?.id;
    if (existing) return Promise.resolve(existing);
    let pending = adding.current.get(kind);
    if (!pending) {
      pending = addEffect(layer.id, kind);
      pending.catch(() => adding.current.delete(kind));
      adding.current.set(kind, pending);
    }
    return pending;
  };
  const key = (effectId: string) => `effects[${effectId}].params[amount]`;

  const preview = (kind: Adjustment, value: number) => {
    setDraft((d) => ({ ...d, [kind]: value }));
    void idOf(kind).then((id) => setTransientOverrides(id, { amount: value })).catch(() => {});
  };
  const commit = async (kind: Adjustment, value: number) => {
    const { track } = amountOf(kind);
    await tryMutate(async () => {
      const id = await idOf(kind);
      await updateLayerParamTrack(layer.id, key(id), autoKeyTrack(track, tInLayerUs, value));
      await onMutated();
      clearTransientOverrides(id);
    }, "Adjust picture");
    setDraft((d) => ({ ...d, [kind]: undefined }));
  };
  const changed = ADJUSTMENTS.filter((kind) => effectOf(kind) && amountOf(kind).value !== 0);
  const resetAll = () => void tryMutate(
    () => updateLayerParamTracks(layer.id, changed.map((kind) => [key(effectOf(kind)!.id), { mode: "Static", value: 0 }])).then(onMutated),
    "Reset adjustments",
  );

  return (
    <div className="adjust-sliders" data-testid="adjust-sliders">
      {ADJUSTMENTS.map((kind) => {
        const [min, max] = VISUAL_EFFECT_PARAMS[kind]!.amount!.range;
        const { track, value } = amountOf(kind);
        const shown = Math.round(draft[kind] ?? value);
        const label = t(`adjust.${kind}`);
        return (
          <div key={kind} className="transform-slider">
            <span className="transform-slider-label">{label}</span>
            <div dir="ltr" className="transform-slider-track">
              <AppSlider
                ariaLabel={label}
                min={min}
                max={max}
                value={shown}
                disabled={readOnly || (track.mode !== "Static" && !playheadInSpan)}
                onValueChange={(v) => preview(kind, v)}
                onValueCommitted={(v) => void commit(kind, v)}
              />
            </div>
            <span className="transform-slider-value" dir="ltr">{shown}</span>
          </div>
        );
      })}
      <Button size="sm" variant="outline" disabled={readOnly || changed.length === 0} onClick={resetAll}>
        {t("adjust.reset")}
      </Button>
    </div>
  );
}
