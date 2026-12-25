import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { AppTimecodeField } from "../components/AppTimecodeField";
import { save as saveDialog } from "@/bridge/dialog";
import { extractAudio, freezeFrame, saveClipAudio, setLayersEnabled, type LayerSummary } from "../ipc";
import { useOpenComposition } from "../state/projectStore";
import { setLayerSelection } from "../state/selectionStore";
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
  // The sound this clip plays: an audio layer of the same media linked to it.
  const comp = useOpenComposition();
  const members = comp?.links.find((l) => l.layer_ids.includes(layer.id))?.layer_ids ?? [];
  const mediaId = layer.params.kind === "VideoClip" ? layer.params.media_id : null;
  const audio = comp?.tracks.flatMap((tr) => tr.layers)
    .find((l) => members.includes(l.id) && l.params.kind === "Audio" && l.params.media_id === mediaId) ?? null;
  const act = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
      await onMutated();
    } finally {
      setBusy(false);
    }
  };
  const run = (mode: "insert" | "overlay") => act(async () => {
    const at = snapFrameRound(focusedPlayheadUs(), fpsNum, fpsDen);
    await freezeFrame(layer.id, Math.min(Math.max(at, layer.t_start_us), layer.t_end_us), durationUs, mode);
  });
  return (
    <PropSection layerKind={layer.kind} sectionId="tools" title={t("clip_tools.title")}>
      <InspectorRow label={t("clip_tools.audio")} reserveStopwatch>
        <div className="prop-flags">
          <Button size="xs" variant="ghost" className="prop-flag" disabled={busy} title={t("clip_tools.extract_hint")} onClick={() => void act(() => extractAudio(layer.id))}>{t("clip_tools.extract")}</Button>
          {audio ? <>
            <Button size="xs" variant="ghost" className="prop-flag" disabled={busy} aria-pressed={!audio.enabled} onClick={() => void act(() => setLayersEnabled([audio.id], !audio.enabled))}>{t("clip_tools.mute")}</Button>
            <Button size="xs" variant="ghost" className="prop-flag" title={t("clip_tools.volume_hint")} onClick={() => setLayerSelection(audio.id, [audio.id])}>{t("clip_tools.volume")}</Button>
          </> : null}
        </div>
      </InspectorRow>
      <InspectorRow label={t("clip_tools.save_audio")} reserveStopwatch>
        <div className="prop-flags">
          {(["wav", "mp3"] as const).map((format) => (
            <Button key={format} size="xs" variant="ghost" className="prop-flag" disabled={busy} onClick={() => void act(async () => {
              const path = await saveDialog({ defaultPath: `audio.${format}`, filters: [{ name: format.toUpperCase(), extensions: [format] }] });
              if (path) await saveClipAudio(layer.id, path, format);
            })}>{format.toUpperCase()}</Button>
          ))}
        </div>
      </InspectorRow>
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
