// What a text wears: a color that changes across it, a glow, a background and
// a bend. Each is off until its switch is on.

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { TextKind } from "../../shared/effects/textLook";
import { AppSwitch } from "../components/AppSwitch";
import type { AdjustProps } from "./AdjustPanel";
import { AdjustRow } from "./AdjustRow";
import { EffectColorRow } from "./EffectColorRow";
import { InspectorRow } from "./InspectorRow";
import { useLayerReadOnly } from "./LayerEditing";
import { PropSection } from "./PropSection";
import { useEffectEdit, type EffectEdit } from "./useEffectEdit";

type Row = (param: string) => ReactNode;

function Look({ kind, children, ...props }: AdjustProps & { kind: TextKind; children: (edit: EffectEdit, row: Row) => ReactNode }) {
  const { t } = useTranslation();
  const readOnly = useLayerReadOnly();
  const edit = useEffectEdit(props.layer, kind, props.tInLayerUs, props.playheadInSpan, props.onMutated);
  const name = t(`effects.${kind}.name`);
  const row: Row = (param) => (
    <AdjustRow edit={edit} kind={kind} param={param} label={t(`effects.${kind}.params.${param}`)} layerId={props.layer.id} canKey={props.playheadInSpan} />
  );
  return (
    <div data-testid={`look-${kind}`}>
      <InspectorRow label={name} reserveStopwatch>
        <AppSwitch checked={!!edit.effect} ariaLabel={name} disabled={readOnly} onCheckedChange={(on) => void (on ? edit.commit({}) : edit.reset())} />
      </InspectorRow>
      {edit.effect && children(edit, row)}
    </div>
  );
}

export function TextLookFields(props: AdjustProps) {
  const { t } = useTranslation();
  return (
    <PropSection layerKind={props.layer.kind} sectionId="text_look" title={t("text_look.title")}>
      <Look kind="text_gradient" {...props}>{(edit, row) => (
        <>
          <EffectColorRow edit={edit} label={t("backdrop.first")} />
          <EffectColorRow edit={edit} label={t("backdrop.second")} suffix="2" />
          {row("angle")}
        </>
      )}</Look>
      <Look kind="text_glow" {...props}>{(edit, row) => (
        <>
          <EffectColorRow edit={edit} label={t("backdrop.color")} />
          {row("size")}
          {row("strength")}
        </>
      )}</Look>
      <Look kind="text_background" {...props}>{(edit, row) => (
        <>
          <EffectColorRow edit={edit} label={t("backdrop.color")} />
          {row("opacity")}
          {row("padding")}
          {row("radius")}
          <InspectorRow label={t("effects.text_background.params.whole")} reserveStopwatch>
            <AppSwitch checked={edit.value("whole") >= 0.5} ariaLabel={t("effects.text_background.params.whole")} disabled={!edit.writable("whole")} onCheckedChange={(on) => void edit.commit({ whole: on ? 1 : 0 })} />
          </InspectorRow>
        </>
      )}</Look>
      <Look kind="text_curve" {...props}>{(_, row) => row("bend")}</Look>
    </PropSection>
  );
}
