// Entrance and exit presets of a Text layer (`shared/textAnimation.ts`):
// which one, how long it runs and how it eases.
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  TEXT_ANIM_MAX_US,
  TEXT_EASINGS,
  TEXT_INTROS,
  TEXT_OUTROS,
  textAnimationSpans,
  textWords,
  type TextEasing,
} from "../../shared/textAnimation";
import { AppNumberField } from "../components/AppNumberField";
import { AppSelect } from "../components/AppSelect";
import { TEXT_UNITS } from "../../shared/effects/textLook";
import { splitApplies } from "../../shared/textAnimation";
import type { LayerSummary, TextPatch } from "../ipc";
import { letterCount } from "../render/text/letters";
import { AdjustRow } from "./AdjustRow";
import { useEffectEdit } from "./useEffectEdit";
import { Field } from "./Field";
import { PropSection } from "./PropSection";

const NONE = "none";
const DEFAULT = "default";
const WHOLE = "whole";

function SecondsField({ us, ariaLabel, onCommit }: { us: number; ariaLabel: string; onCommit: (us: number) => void }) {
  const [seconds, setSeconds] = useState(Math.round(us / 10_000) / 100);
  return (
    <AppNumberField
      value={seconds}
      step={0.1}
      min={0.05}
      max={TEXT_ANIM_MAX_US / 1_000_000}
      ariaLabel={ariaLabel}
      onValueChange={setSeconds}
      onCommit={(s) => {
        const next = Math.round(s * 1_000_000);
        // Rounding the shown value is not an edit.
        if (next > 0 && Math.abs(next - us) >= 10_000) onCommit(next);
      }}
    />
  );
}

export function TextAnimationFields({
  layer,
  v,
  commit,
  onMutated,
}: {
  layer: LayerSummary;
  v: Extract<LayerSummary["params"], { kind: "Text" }>;
  commit: (patch: TextPatch) => void;
  onMutated: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const split = useEffectEdit(layer, "text_split", 0, true, onMutated);
  const unit = split.effect ? TEXT_UNITS[Math.round(split.value("unit"))]! : WHOLE;
  const parts = unit === "letter" ? letterCount(v.content) : unit === "word" ? textWords(v.content).length : v.content.split("\n").length;
  // What plays now, so the duration field shows a number even on the default.
  const spans = textAnimationSpans(
    v.intro, v.outro, layer.t_end_us - layer.t_start_us, [...v.content].length,
    unit === WHOLE ? v : { ...v, split: { count: Math.max(1, parts), spread: split.value("spread") / 100 } }, textWords(v.content).length,
  );
  const edges = [
    { edge: "intro", title: t("property_panel.text_intro"), presets: TEXT_INTROS, preset: v.intro, easing: v.intro_easing, us: spans.intro },
    { edge: "outro", title: t("property_panel.text_outro"), presets: TEXT_OUTROS, preset: v.outro, easing: v.outro_easing, us: spans.outro },
  ] as const;

  return (
    <PropSection layerKind={layer.kind} sectionId="text_animation" title={t("property_panel.text_animation")}>
      {edges.map(({ edge, title, presets, preset, easing, us }) => (
        <div key={edge} data-testid={`text-anim-${edge}`}>
          <Field label={title}>
            <AppSelect
              value={preset ?? NONE}
              ariaLabel={title}
              onValueChange={(next) => commit({ [edge]: next === NONE ? null : next })}
              options={[NONE, ...presets].map((p) => ({ value: p, label: t(`property_panel.text_anim_${p}`) }))}
            />
          </Field>
          {preset ? (
            <>
              <Field label={t("property_panel.text_anim_seconds")}>
                <SecondsField
                  key={`${layer.id}:${us}`}
                  us={us}
                  ariaLabel={`${title} - ${t("property_panel.text_anim_seconds")}`}
                  onCommit={(next) => commit({ [`${edge}_us`]: next })}
                />
              </Field>
              <Field label={t("property_panel.text_anim_easing")}>
                <AppSelect
                  value={easing ?? DEFAULT}
                  ariaLabel={`${title} - ${t("property_panel.text_anim_easing")}`}
                  onValueChange={(next) => commit({ [`${edge}_easing`]: next === DEFAULT ? null : (next as TextEasing) })}
                  options={[DEFAULT, ...TEXT_EASINGS].map((e) => ({ value: e, label: t(`property_panel.text_ease_${e}`) }))}
                />
              </Field>
            </>
          ) : null}
        </div>
      ))}
      {splitApplies(v.intro, v.outro) && (
        <div data-testid="text-anim-split">
          <Field label={t("effects.text_split.name")}>
            <AppSelect
              value={unit}
              ariaLabel={t("effects.text_split.name")}
              onValueChange={(next) => void (next === WHOLE ? split.reset() : split.commit({ unit: TEXT_UNITS.indexOf(next as typeof TEXT_UNITS[number]) }))}
              options={[WHOLE, ...TEXT_UNITS].map((u) => ({ value: u, label: t(`text_look.by_${u}`) }))}
            />
          </Field>
          {split.effect && <AdjustRow edit={split} kind="text_split" param="spread" label={t("effects.text_split.params.spread")} layerId={layer.id} canKey={false} />}
        </div>
      )}
    </PropSection>
  );
}
