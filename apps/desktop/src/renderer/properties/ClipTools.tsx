import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { AppTimecodeField } from "../components/AppTimecodeField";
import { freezeFrame, type LayerSummary } from "../ipc";
import { snapFrameRound } from "../frames";
import { focusedPlayheadUs } from "../state/playheadProjection";
import { InspectorRow } from "./InspectorRow";
import { PropSection } from "./PropSection";

/** One-shot clip operations that have no parameter of their own. */
export function ClipTools({ layer, fpsNum, fpsDen, currentTimeUs, onMutated }: {
  layer: LayerSummary;
  fpsNum: number;
  fpsDen: number;
  currentTimeUs: number;
  onMutated: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [durationUs, setDurationUs] = useState(2_000_000);
  const [busy, setBusy] = useState(false);
  // The clip's end is allowed: it freezes the last frame.
  const inside = currentTimeUs >= layer.t_start_us && currentTimeUs <= layer.t_end_us;
  const run = async (mode: "insert" | "overlay") => {
    setBusy(true);
    try {
      const at = snapFrameRound(focusedPlayheadUs(), fpsNum, fpsDen);
      await freezeFrame(layer.id, Math.min(Math.max(at, layer.t_start_us), layer.t_end_us), durationUs, mode);
      await onMutated();
    } finally {
      setBusy(false);
    }
  };
  return (
    <PropSection layerKind={layer.kind} sectionId="tools" title={t("clip_tools.title")}>
      <InspectorRow label={t("clip_tools.freeze_duration")} reserveStopwatch>
        <AppTimecodeField valueUs={durationUs} fpsNum={fpsNum} fpsDen={fpsDen} ariaLabel={t("clip_tools.freeze_duration")}
          onCommit={(us) => { if (us > 0) setDurationUs(us); }} />
      </InspectorRow>
      <InspectorRow label={t("clip_tools.freeze")} reserveStopwatch>
        <div className="prop-flags">
          <Button size="xs" variant="ghost" className="prop-flag" disabled={!inside || busy} title={t("clip_tools.freeze_insert_hint")} onClick={() => void run("insert")}>{t("clip_tools.freeze_insert")}</Button>
          <Button size="xs" variant="ghost" className="prop-flag" disabled={!inside || busy} title={t("clip_tools.freeze_overlay_hint")} onClick={() => void run("overlay")}>{t("clip_tools.freeze_overlay")}</Button>
        </div>
      </InspectorRow>
    </PropSection>
  );
}
