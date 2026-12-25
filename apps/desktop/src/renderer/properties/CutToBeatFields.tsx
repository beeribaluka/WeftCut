// "Cut to beat" on a music layer: every video and image clip, one after
// another, each ending on a beat (`cut_to_beat`). One undo step.
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { BEAT_INTERVALS } from "../../shared/beatCuts";
import { AppNumberField } from "../components/AppNumberField";
import { AppSelect } from "../components/AppSelect";
import { Button } from "../components/ui/button";
import { cutToBeat, type LayerSummary } from "../ipc";
import { Field } from "./Field";
import { PropSection } from "./PropSection";

type Outcome = { ok: true; text: string } | { ok: false; text: string } | null;

export function CutToBeatFields({ layer, onMutated }: { layer: LayerSummary; onMutated: () => Promise<void> }) {
  const { t } = useTranslation();
  const [every, setEvery] = useState(2);
  const [sensitivity, setSensitivity] = useState(100);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  const run = async () => {
    setBusy(true);
    setOutcome(null);
    try {
      const result = await cutToBeat(layer.id, every, sensitivity);
      await onMutated();
      const off = result.clips.filter((c) => !c.on_beat).length;
      setOutcome({
        ok: true,
        text: [t("property_panel.cut_to_beat_done", { count: result.clips.length }), off > 0 ? t("property_panel.cut_to_beat_off", { count: off }) : ""].filter(Boolean).join(" "),
      });
    } catch (error) {
      setOutcome({ ok: false, text: error instanceof Error ? error.message : String(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PropSection layerKind={layer.kind} sectionId="cut_to_beat" title={t("property_panel.cut_to_beat")}>
      <Field label={t("property_panel.beat_interval")}>
        <AppSelect
          value={String(every)}
          ariaLabel={t("property_panel.beat_interval")}
          onValueChange={(v) => setEvery(Number(v))}
          options={BEAT_INTERVALS.map((n) => ({ value: String(n), label: t("property_panel.beats", { count: n }) }))}
        />
      </Field>
      <Field label={t("property_panel.beat_sensitivity")} hint={t("property_panel.beat_sensitivity_hint")}>
        <AppNumberField
          value={sensitivity}
          step={10}
          min={0}
          max={100}
          ariaLabel={t("property_panel.beat_sensitivity")}
          onValueChange={(v) => setSensitivity(Math.round(Math.min(100, Math.max(0, v))))}
        />
      </Field>
      <Button variant="outline" disabled={busy} onClick={() => void run()}>
        {t(busy ? "property_panel.cut_to_beat_busy" : "property_panel.cut_to_beat")}
      </Button>
      {outcome ? (
        <p className="prop-hint" role={outcome.ok ? "status" : "alert"} data-testid="cut-to-beat-outcome">
          {outcome.text}
        </p>
      ) : null}
    </PropSection>
  );
}
