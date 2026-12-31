// What several selected clips share: a line for each value they all have. A
// line reads "mixed" while the clips differ, and moving it gives them all the
// same value in one undo step.

import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { AppSlider } from "../components/AppSlider";
import { refusalText, tryMutate } from "../errors/tryMutate";
import { normalizeLoudness, updateParamTracksMulti, type AnimTrack, type LayerSummary } from "../ipc";
import { autoKeyTrack } from "../keyframe/autoKey";
import { readLayerParamTrack } from "../keyframe/channels";
import { GAIN_DB, OPACITY, ROTATION, SCALE, SCALE_X, SCALE_Y, X, Y, type NumberParamDescriptor } from "../keyframe/descriptors";
import { twinTrackCopy } from "../keyframe/fanOut";
import { layerEditLock } from "../../shared/layerLocks";
import { resolveAnimated } from "../render/animated";
import { clearTransformOverride, setTransformOverride } from "../render/transformOverrides";
import { useOpenComposition } from "../state/projectStore";
import { PropSection } from "./PropSection";

interface Shared {
  id: string;
  label: string;
  desc: NumberParamDescriptor;
  range: [number, number];
  /** Shown value = stored value times this. */
  shown: number;
  unit: string;
  /** The tracks one value writes. */
  keys: string[];
}

const hasPlace = (l: LayerSummary) => "scale_x" in l.params;
const onPath = (l: LayerSummary) => (l.params as { position?: { mode: string } }).position?.mode === "Path";

export function MultiFields({ layerIds, currentTimeUs, onMutated }: { layerIds: ReadonlySet<string>; currentTimeUs: number; onMutated: () => Promise<void> }) {
  const { t } = useTranslation();
  const comp = useOpenComposition();
  const [draft, setDraft] = useState<{ id: string; value: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const layers = useMemo(() => (comp?.tracks ?? []).flatMap((track) =>
    track.layers.filter((l) => layerIds.has(l.id) && layerEditLock(l, track) === null)), [comp, layerIds]);
  const ids = layers.map((l) => l.id).join();
  useEffect(() => () => { for (const id of ids.split(",")) clearTransformOverride(id); }, [ids]);
  if (!comp) return null;

  const pictures = layers.filter(hasPlace);
  const sounds = layers.filter((l) => l.params.kind === "Audio");
  const rows: Shared[] = [
    ...(pictures.length > 1 ? [
      { id: "x", label: t("property_panel.slide_x"), desc: X, range: [-comp.width / 2, comp.width * 1.5] as [number, number], shown: 1, unit: "", keys: [X.paramKey] },
      { id: "y", label: t("property_panel.slide_y"), desc: Y, range: [-comp.height / 2, comp.height * 1.5] as [number, number], shown: 1, unit: "", keys: [Y.paramKey] },
      { id: "scale", label: t("property_panel.slide_scale"), desc: SCALE, range: [1, 400] as [number, number], shown: 100, unit: "%", keys: [SCALE_X.paramKey, SCALE_Y.paramKey] },
      { id: "rotation", label: t("property_panel.slide_rotation"), desc: ROTATION, range: [-180, 180] as [number, number], shown: 1, unit: "°", keys: [ROTATION.paramKey] },
      { id: "opacity", label: t("property_panel.opacity"), desc: OPACITY, range: [0, 100] as [number, number], shown: 100, unit: "%", keys: [OPACITY.paramKey] },
    ] : []),
    ...(sounds.length > 1 ? [{ id: "gain", label: t("property_panel.gain_db"), desc: GAIN_DB, range: [-30, 20] as [number, number], shown: 1, unit: "", keys: [GAIN_DB.paramKey] }] : []),
  ];
  if (rows.length === 0) return null;

  const track = (l: LayerSummary, desc: NumberParamDescriptor): AnimTrack<number> => readLayerParamTrack(l, desc) ?? { mode: "Static", value: desc.fallback };
  const now = (l: LayerSummary) => currentTimeUs - l.t_start_us;
  const value = (l: LayerSummary, desc: NumberParamDescriptor) => resolveAnimated(track(l, desc), now(l), desc.fallback);
  /** The clips this value can be written on: a keyed one only under the playhead. */
  const takers = (row: Shared) => (row.id === "gain" ? sounds : pictures).filter((l) =>
    !((row.id === "x" || row.id === "y") && onPath(l))
    && (track(l, row.desc).mode === "Static" || (now(l) >= 0 && currentTimeUs < l.t_end_us)));

  const preview = (row: Shared, shown: number) => {
    setDraft({ id: row.id, value: shown });
    const v = shown / row.shown;
    for (const l of takers(row)) {
      const by = v - value(l, row.desc);
      if (row.id === "x") setTransformOverride(l.id, { dx: by, dy: 0 });
      else if (row.id === "y") setTransformOverride(l.id, { dx: 0, dy: by });
      else if (row.id === "scale") setTransformOverride(l.id, { dx: 0, dy: 0, dscaleX: by, dscaleY: v - value(l, SCALE_Y) });
      else if (row.id === "rotation") setTransformOverride(l.id, { dx: 0, dy: 0, drotDeg: by });
    }
  };
  const commit = async (row: Shared, shown: number) => {
    const entries = takers(row).flatMap((l) => {
      const next = autoKeyTrack(track(l, row.desc), now(l), shown / row.shown);
      return row.keys.map((key, i) => [l.id, key, i === 0 ? next : twinTrackCopy(next)] as [string, string, AnimTrack<number>]);
    });
    await tryMutate(() => updateParamTracksMulti(entries).then(onMutated), "Change several clips");
    for (const l of layers) clearTransformOverride(l.id);
    setDraft(null);
  };
  const even = async () => {
    setNote(null);
    try {
      await normalizeLoudness(sounds.map((l) => l.id));
      await onMutated();
    } catch (error) { setNote(refusalText(error)); }
  };

  return (
    <PropSection layerKind="Multi" sectionId="multi" title={t("multi.title", { count: layers.length })}>
      <div className="transform-sliders" data-testid="multi-fields">
        {rows.map((row) => {
          const of = takers(row);
          const all = of.map((l) => Math.round(value(l, row.desc) * row.shown));
          const mixed = new Set(all).size > 1;
          const dragged = draft?.id === row.id ? draft.value : null;
          const shown = dragged ?? (all.length ? Math.round(all.reduce((a, b) => a + b, 0) / all.length) : 0);
          const text = dragged === null && mixed ? t("multi.mixed") : `${shown}${row.unit}`;
          return (
            <div key={row.id} className="transform-slider" data-mixed={mixed || undefined}>
              <span className="transform-slider-label">{row.label}</span>
              <div dir="ltr" className="transform-slider-track">
                <AppSlider
                  ariaLabel={row.label}
                  min={Math.round(Math.min(row.range[0], shown))}
                  max={Math.round(Math.max(row.range[1], shown))}
                  value={shown}
                  disabled={of.length === 0}
                  getAriaValueText={() => text}
                  onValueChange={(v) => preview(row, v)}
                  onValueCommitted={(v) => void commit(row, v)}
                />
              </div>
              <span className="transform-slider-value" dir="auto">{text}</span>
            </div>
          );
        })}
        {sounds.length > 1 && (
          <Button size="sm" variant="outline" title={t("sound_tools.level_hint")} onClick={() => void even()}>{t("sound_tools.level")}</Button>
        )}
        {note && <p className="prop-hint" role="alert" dir="auto">{note}</p>}
      </div>
    </PropSection>
  );
}
