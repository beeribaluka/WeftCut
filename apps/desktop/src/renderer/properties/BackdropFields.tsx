// What fills the frame around a clip that does not cover it.

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { BACKDROP_KINDS, isBackdropKind, type BackdropKind } from "../../shared/effects/backdrop";
import { tryMutate } from "../errors/tryMutate";
import { applyEffectSet, type LayerSummary } from "../ipc";
import { resolveAnimated } from "../render/animated";
import { useOpenComposition } from "../state/projectStore";
import { AdjustRow } from "./AdjustRow";
import type { AdjustProps } from "./AdjustPanel";
import { EffectColorRow } from "./EffectColorRow";
import { InspectorRow } from "./InspectorRow";
import { useLayerReadOnly } from "./LayerEditing";
import { PropSection } from "./PropSection";
import { useEffectEdit } from "./useEffectEdit";

const takesBackdrop = (l: LayerSummary) => ["VideoClip", "ImageOverlay", "CompositionRef"].includes(l.params.kind);

function Tuning({ kind, ...props }: AdjustProps & { kind: BackdropKind }) {
  const { t } = useTranslation();
  const edit = useEffectEdit(props.layer, kind, props.tInLayerUs, props.playheadInSpan, props.onMutated);
  const row = (param: string) => (
    <AdjustRow edit={edit} kind={kind} param={param} label={t(`effects.${kind}.params.${param}`)} layerId={props.layer.id} canKey={props.playheadInSpan} />
  );
  if (kind === "backdrop_blur") return <>{row("amount")}{row("dim")}</>;
  if (kind === "backdrop_color") return <EffectColorRow edit={edit} label={t("backdrop.color")} />;
  return (
    <>
      <EffectColorRow edit={edit} label={t("backdrop.first")} />
      <EffectColorRow edit={edit} label={t("backdrop.second")} suffix="2" />
      {row("angle")}
    </>
  );
}

export function BackdropFields(props: AdjustProps) {
  const { t } = useTranslation();
  const readOnly = useLayerReadOnly();
  const comp = useOpenComposition();
  const { layer, onMutated } = props;
  const current = layer.effects.filter((e) => e.enabled && isBackdropKind(e.kind)).at(-1);
  const kind = (current?.kind ?? null) as BackdropKind | null;
  const others = (comp?.tracks ?? []).flatMap((track) => (track.locked ? [] : track.layers)).filter((l) => !l.locked && takesBackdrop(l)).map((l) => l.id);
  const put = (ids: string[], next: BackdropKind | null, params: Record<string, number> = {}) =>
    void tryMutate(() => applyEffectSet(ids, "backdrop", next ? [{ kind: next, params }] : []).then(onMutated), "Change backdrop");
  return (
    <PropSection layerKind={layer.kind} sectionId="backdrop" title={t("backdrop.title")} defaultCollapsed={!kind}>
      <InspectorRow label={t("backdrop.fill")} reserveStopwatch>
        <div className="prop-flags" data-testid="backdrop-kinds">
          {[null, ...BACKDROP_KINDS].map((choice) => (
            <Button key={choice ?? "none"} size="xs" variant="ghost" className="prop-flag" disabled={readOnly} aria-pressed={choice === kind}
              onClick={() => { if (choice !== kind) put([layer.id], choice); }}>
              {t(`backdrop.${choice ?? "none"}`)}
            </Button>
          ))}
        </div>
      </InspectorRow>
      {kind && <Tuning key={kind} kind={kind} {...props} />}
      {kind && others.length > 1 && (
        <InspectorRow label="" reserveStopwatch>
          <Button size="xs" variant="outline" disabled={readOnly} onClick={() => put(others, kind,
            Object.fromEntries(Object.entries(current!.params).map(([key, track]) => [key, resolveAnimated(track, props.tInLayerUs, 0)])))}>
            {t("backdrop.apply_all")}
          </Button>
        </InspectorRow>
      )}
    </PropSection>
  );
}
