// Lines to drag for where the picture sits, how big it is and how it is turned.
// A drag previews live on the player and is written to the project once, on
// release.

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppSlider } from "../components/AppSlider";
import { tryMutate } from "../errors/tryMutate";
import { updateLayerParamTrack, updateLayerParamTracks, type LayerSummary } from "../ipc";
import { autoKeyTrack } from "../keyframe/autoKey";
import { readLayerParamTrack } from "../keyframe/channels";
import { ROTATION, SCALE, SCALE_X, SCALE_Y, X, Y, type NumberParamDescriptor } from "../keyframe/descriptors";
import { fanOutEntries } from "../keyframe/fanOut";
import { resolveAnimated } from "../render/animated";
import { clearTransformOverride, setTransformOverride, type TransformDelta } from "../render/transformOverrides";
import { useOpenComposition } from "../state/projectStore";
import { useLayerReadOnly } from "./LayerEditing";

const MAX_SCALE_PERCENT = 400;

export function TransformSliders({ layer, tInLayerUs, playheadInSpan, onMutated }: {
  layer: LayerSummary;
  tInLayerUs: number;
  playheadInSpan: boolean;
  onMutated: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const comp = useOpenComposition();
  const readOnly = useLayerReadOnly();
  const [draft, setDraft] = useState<Partial<Record<"x" | "y" | "scale" | "rotation", number>>>({});
  // A drag left behind by a change of selection must not stick to the clip.
  useEffect(() => () => clearTransformOverride(layer.id), [layer.id]);
  if (!comp) return null;

  const read = (desc: NumberParamDescriptor) => {
    const track = readLayerParamTrack(layer, desc) ?? { mode: "Static" as const, value: desc.fallback };
    return { track, value: resolveAnimated(track, tInLayerUs, desc.fallback) };
  };
  const linked = "scale_linked" in layer.params ? layer.params.scale_linked : true;
  const x = read(X);
  const y = read(Y);
  const scaleX = read(linked ? SCALE : SCALE_X);
  const scaleY = read(linked ? SCALE : SCALE_Y);
  const rotation = read(ROTATION);
  const params = layer.params as { position?: { mode: string } };
  // A layer riding a motion path has no free X and Y to drag.
  const movable = params.position?.mode !== "Path";
  /** A keyed value can only be written where the clip is. */
  const writable = (desc: NumberParamDescriptor) =>
    !readOnly && (read(desc).track.mode === "Static" || playheadInSpan);

  const commit = async (entries: [string, ReturnType<typeof read>["track"]][]) => {
    await tryMutate(
      () => (entries.length === 1
        ? updateLayerParamTrack(layer.id, entries[0]![0], entries[0]![1])
        : updateLayerParamTracks(layer.id, entries)
      ).then(onMutated),
      "Move clip on screen",
    );
    clearTransformOverride(layer.id);
    setDraft({});
  };
  const preview = (next: Partial<typeof draft>, delta: TransformDelta) => {
    setDraft((d) => ({ ...d, ...next }));
    setTransformOverride(layer.id, delta);
  };

  const shownX = draft.x ?? x.value;
  const shownY = draft.y ?? y.value;
  const shownScale = draft.scale ?? Math.round(scaleX.value * 100);
  const shownRotation = draft.rotation ?? rotation.value;
  // The line spans half a frame past each edge, and further if the clip is there.
  const xRange = [Math.min(-comp.width / 2, x.value), Math.max(comp.width * 1.5, x.value)] as const;
  const yRange = [Math.min(-comp.height / 2, y.value), Math.max(comp.height * 1.5, y.value)] as const;
  const round = (v: number) => Math.round(v);

  const row = (label: string, text: string, slider: React.ReactNode) => (
    <div className="transform-slider">
      <span className="transform-slider-label">{label}</span>
      {slider}
      <span className="transform-slider-value" dir="ltr">{text}</span>
    </div>
  );

  return (
    <div className="transform-sliders" data-testid="transform-sliders">
      {movable ? (
        <>
          {row(t("property_panel.slide_x"), String(round(shownX)), (
            <div dir="ltr" className="transform-slider-track">
              <AppSlider
                ariaLabel={t("property_panel.slide_x")}
                min={round(xRange[0])}
                max={round(xRange[1])}
                value={round(shownX)}
                disabled={!writable(X)}
                onValueChange={(v) => preview({ x: v }, { dx: v - x.value, dy: shownY - y.value })}
                onValueCommitted={(v) => void commit([[X.paramKey, autoKeyTrack(x.track, tInLayerUs, v)]])}
              />
            </div>
          ))}
          {/* Up on the line is up on the screen, so the slider runs on -Y. */}
          {row(t("property_panel.slide_y"), String(round(shownY)), (
            <div className="transform-slider-track transform-slider-track--vertical">
              <AppSlider
                orientation="vertical"
                ariaLabel={t("property_panel.slide_y")}
                min={-round(yRange[1])}
                max={-round(yRange[0])}
                value={-round(shownY)}
                disabled={!writable(Y)}
                onValueChange={(v) => preview({ y: -v }, { dx: shownX - x.value, dy: -v - y.value })}
                onValueCommitted={(v) => void commit([[Y.paramKey, autoKeyTrack(y.track, tInLayerUs, -v)]])}
              />
            </div>
          ))}
        </>
      ) : null}
      {row(t("property_panel.slide_scale"), `${shownScale}%`, (
        <div dir="ltr" className="transform-slider-track">
          <AppSlider
            ariaLabel={t("property_panel.slide_scale")}
            min={1}
            max={Math.max(MAX_SCALE_PERCENT, shownScale)}
            value={shownScale}
            disabled={!writable(linked ? SCALE : SCALE_X)}
            onValueChange={(v) => {
              const ratio = scaleX.value === 0 ? 1 : v / 100 / scaleX.value;
              preview({ scale: v }, { dx: 0, dy: 0, dscaleX: v / 100 - scaleX.value, dscaleY: scaleY.value * ratio - scaleY.value });
            }}
            onValueCommitted={(v) => {
              if (linked) {
                void commit(fanOutEntries(SCALE.fanOutKeys!, autoKeyTrack(scaleX.track, tInLayerUs, v / 100)));
                return;
              }
              // Unlinked axes keep their proportion.
              const ratio = scaleX.value === 0 ? 1 : v / 100 / scaleX.value;
              void commit([
                [SCALE_X.paramKey, autoKeyTrack(scaleX.track, tInLayerUs, v / 100)],
                [SCALE_Y.paramKey, autoKeyTrack(scaleY.track, tInLayerUs, scaleY.value * ratio)],
              ]);
            }}
          />
        </div>
      ))}
      {row(t("property_panel.slide_rotation"), `${round(shownRotation)}°`, (
        <div dir="ltr" className="transform-slider-track">
          <AppSlider
            ariaLabel={t("property_panel.slide_rotation")}
            min={Math.min(-180, round(rotation.value))}
            max={Math.max(180, round(rotation.value))}
            value={round(shownRotation)}
            disabled={!writable(ROTATION)}
            onValueChange={(v) => preview({ rotation: v }, { dx: 0, dy: 0, drotDeg: v - rotation.value })}
            onValueCommitted={(v) => void commit([[ROTATION.paramKey, autoKeyTrack(rotation.track, tInLayerUs, v)]])}
          />
        </div>
      ))}
    </div>
  );
}
