// The color of the picture: plain sliders first, then one color at a time,
// curves and wheels. Each tool is an ordinary effect on the clip's chain, added
// the first time it is moved.

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { AppIcon } from "@/components/AppIcon";
import { SplitSquareHorizontal } from "lucide-react";
import { HSL_HUES, isGradeKind, type HslHue } from "../../shared/effects/grading";
import { tryMutate } from "../errors/tryMutate";
import { applyEffectSet, type LayerSummary } from "../ipc";
import { setEffectDisabled } from "../render/effects/effectOverrides";
import { AdjustRow } from "./AdjustRow";
import { ColorWheels } from "./ColorWheels";
import { CurvesEditor } from "./CurvesEditor";
import { GradeMenu } from "./GradeMenu";
import { useLayerReadOnly } from "./LayerEditing";
import { PropSection } from "./PropSection";
import { useEffectEdit } from "./useEffectEdit";

const LIGHT = ["exposure", "brightness", "contrast", "highlights", "shadows", "whites", "blacks", "gamma"];
const COLOR = ["temperature", "tint", "saturation", "vibrance"];
const DETAIL = ["sharpen", "clarity", "fade", "vignette", "grain"];

export interface AdjustProps {
  layer: LayerSummary;
  tInLayerUs: number;
  playheadInSpan: boolean;
  onMutated: () => Promise<void>;
}

/** One tool; what shapes it further shows once it is on. */
function Tool({ kind, more = [], ...props }: AdjustProps & { kind: string; more?: string[] }) {
  const { t } = useTranslation();
  const edit = useEffectEdit(props.layer, kind, props.tInLayerUs, props.playheadInSpan, props.onMutated);
  const row = { edit, kind, layerId: props.layer.id, canKey: props.playheadInSpan };
  return (
    <>
      <AdjustRow {...row} label={t(`effects.${kind}.name`)} />
      {edit.value("amount") !== 0 && more.map((param) => <AdjustRow key={param} {...row} param={param} label={t(`effects.${kind}.params.${param}`)} />)}
    </>
  );
}

function ColorRanges(props: AdjustProps) {
  const { t } = useTranslation();
  const [hue, setHue] = useState<HslHue>("red");
  const edit = useEffectEdit(props.layer, "hsl", props.tInLayerUs, props.playheadInSpan, props.onMutated);
  const parts = ["hue", "saturation", "lightness"] as const;
  return (
    <>
      <div className="hsl-swatches" role="radiogroup" aria-label={t("effects.hsl.name")}>
        {HSL_HUES.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            className="hsl-swatch"
            data-hue={name}
            data-changed={parts.some((part) => edit.value(`${name}_${part}`) !== 0) || undefined}
            aria-checked={name === hue}
            aria-label={t(`adjust.hue_${name}`)}
            title={t(`adjust.hue_${name}`)}
            onClick={() => setHue(name)}
          />
        ))}
      </div>
      {parts.map((part) => (
        <AdjustRow key={`${hue}_${part}`} edit={edit} kind="hsl" param={`${hue}_${part}`} label={t(`adjust.hsl_${part}`)} layerId={props.layer.id} canKey={props.playheadInSpan} />
      ))}
    </>
  );
}

export function AdjustPanel(props: AdjustProps) {
  const { t } = useTranslation();
  const readOnly = useLayerReadOnly();
  const { layer, onMutated } = props;
  const grade = layer.effects.filter((e) => isGradeKind(e.kind));
  const hold = (off: boolean) => () => { for (const e of grade) setEffectDisabled(e.id, off); };
  const reset = () => void tryMutate(() => applyEffectSet([layer.id], "grade", []).then(onMutated), "Reset color");
  const group = (kinds: string[]) => kinds.map((kind) => (
    <Tool key={kind} kind={kind} {...props} more={kind === "vignette" ? ["size", "feather"] : kind === "grain" ? ["size"] : []} />
  ));
  return (
    <div className="adjust-panel" data-testid="adjust-sliders" key={layer.id}>
      <div className="adjust-actions">
        <Button
          size="sm"
          variant="outline"
          disabled={grade.length === 0}
          title={t("adjust.before_hint")}
          onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); hold(true)(); }}
          onPointerUp={hold(false)}
          onPointerCancel={hold(false)}
          onKeyDown={(event) => { if (event.key === " " && !event.repeat) hold(true)(); }}
          onKeyUp={(event) => { if (event.key === " ") hold(false)(); }}
          onBlur={hold(false)}
        >
          <AppIcon icon={SplitSquareHorizontal} size="body" aria-hidden />
          {t("adjust.before")}
        </Button>
        <GradeMenu layer={layer} onMutated={onMutated} />
        <Button size="sm" variant="ghost" disabled={readOnly || grade.length === 0} onClick={reset}>{t("adjust.reset")}</Button>
      </div>
      <PropSection layerKind={layer.kind} sectionId="grade_light" title={t("adjust.light")}>{group(LIGHT)}</PropSection>
      <PropSection layerKind={layer.kind} sectionId="grade_color" title={t("adjust.color")}>{group(COLOR)}</PropSection>
      <PropSection layerKind={layer.kind} sectionId="grade_detail" title={t("adjust.detail")}>{group(DETAIL)}</PropSection>
      <PropSection layerKind={layer.kind} sectionId="grade_hsl" title={t("effects.hsl.name")} defaultCollapsed><ColorRanges {...props} /></PropSection>
      <PropSection layerKind={layer.kind} sectionId="grade_curves" title={t("effects.curves.name")} defaultCollapsed><CurvesEditor {...props} /></PropSection>
      <PropSection layerKind={layer.kind} sectionId="grade_wheels" title={t("effects.color_wheels.name")} defaultCollapsed><ColorWheels {...props} /></PropSection>
    </div>
  );
}
