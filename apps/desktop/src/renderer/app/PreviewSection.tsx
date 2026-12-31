import { AppMenuPositioner, AppPopoverPositioner } from "../components/PopupPositioner";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Menu } from "@base-ui/react/menu";
import { Popover } from "@base-ui/react/popover";
import {
  LoaderCircleIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  SkipBackIcon,
  SkipForwardIcon,
  MenuIcon,
  SearchIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";

import { type ProjectSummary } from "../ipc";
import { formatTimecode } from "../frames";
import {
  setPreviewRenderTarget,
  usePreviewRenderTargetId,
  usePreviewTargetChoice,
} from "../state/compositionAnchorStore";
import {
  useComposition,
  useCompositionRefCounts,
  useGroupOrdinals,
  useProjectSummary,
} from "../state/projectStore";
import {
  previewClockUs,
  seekPreviewLocalUs,
} from "../state/playheadProjection";
import { AppSelect } from "../components/AppSelect";
import { AppSlider } from "../components/AppSlider";
import { AppTimecodeField } from "../components/AppTimecodeField";
import {
  PreviewSurface,
  type PreviewSurfaceHandle,
} from "../preview/PreviewSurface";
import {
  previewTargetOptions,
  targetOptionChoice,
  targetOptionValue,
} from "../preview/previewTargetOptions";
import { PlayheadTimecode } from "../preview/PlayheadTimecode";
import { DroppedFramesIndicator } from "../preview/DroppedFramesIndicator";
import { RendererLimitIndicator } from "../preview/RendererLimitIndicator";
import { MotifProposalIndicator } from "../motifs/MotifProposalIndicator";
import { AudioPlaybackStatus } from "../preview/AudioPlaybackStatus";
import { usePlaybackStore } from "../state/playbackStore";
import { toggleLoop, useLoopEnabled, useShuttleStore } from "../state/shuttle";
import {
  PREVIEW_ZOOM_STEPS,
  setPreviewZoom,
  usePreviewViewStore,
} from "../state/previewViewStore";
import { AppIcon } from "@/components/AppIcon";
import { PreviewGridToolbar } from "./PreviewGridToolbar";
import { FullscreenButton, QualityControl, RatioControl } from "./PreviewControls";
import { PreviewMiniMap } from "./PreviewMiniMap";
import { MenuItem, MenuSeparator } from "../menu/Menu";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";
import { captureFrameImage } from "../preview/frameImage";
import { save as saveDialog } from "@/bridge/dialog";
import { writeFile } from "@/bridge/fs";
import { notify } from "../pack/packJobs";
import type { ActionId } from "../shortcuts/defs";

interface PreviewSectionProps {
  previewRef: React.RefObject<PreviewSurfaceHandle | null>;
  summary: ProjectSummary | null;
  onTogglePlay: () => void;
  previewDecodableOf: (id: string) => boolean;
  visible: boolean;
  editingLocked?: boolean;
  backgroundExportActive?: boolean;
}

/// The preview quadrant: the render-target control, `PreviewSurface`, and the
/// transport strip (editable timecode, skip/play buttons, canvas + duration
/// meta). Owns the timecode-edit state — purely local to this transport UI.
/// Playback state comes directly from the session transport store.
export function PreviewSection({
  previewRef,
  summary,

  onTogglePlay,
  previewDecodableOf,
  visible,
  editingLocked = false,
  backgroundExportActive = false,
}: PreviewSectionProps) {
  const { t } = useTranslation();
  const phase = usePlaybackStore((s) => s.phase);
  const playbackError = usePlaybackStore((s) => s.error);
  const playHint = t(phase === "error" ? "transport.retry_playback" : phase === "preparing" ? "transport.cancel_playback" : "transport.play_pause_hint");
  // Timecode-edit state doubles as the field's seed value: capturing the
  // playhead at the moment editing opens (instead of live-updating the field
  // from a React-subscribed time) keeps the edit box stable during playback.
  const [tcEditUs, setTcEditUs] = useState<number | null>(null);
  // The transport and the meta line describe what is ON THE CANVAS — the render
  // target, which is the composition being edited only while the preview
  // follows focus. Every time on this strip is therefore that composition's own
  // clock, and reaches the one moment through `seekPreviewLocalUs`. `summary`
  // stays for the project-wide bits.
  const comp = useComposition(usePreviewRenderTargetId());
  const sectionRef = useRef<HTMLElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);

  return (
    <section className="preview" ref={sectionRef}>
      {/* A toolbar row, not a header bar — the Panel's title is its dock tab. */}
      <div className="preview-target-bar">
        <RenderTargetControl />
        <PreviewGridToolbar />
        <PlayerMenu projectName={summary?.name ?? ""} />
      </div>
      <div id="video-surface" className="video-surface" ref={surfaceRef}>
        <PreviewSurface
          ref={previewRef}
          hasContent={(summary?.layer_count ?? 0) > 0}
          previewDecodableOf={previewDecodableOf}
          visible={visible}
          editingLocked={editingLocked}
          backgroundExportActive={backgroundExportActive}
        />
        <PreviewMiniMap surfaceRef={surfaceRef} />
      </div>
      {/* One row, the same places in every language: the clock, the transport,
          then how the picture is shown. */}
      <div className="preview-transport" dir="ltr" role="toolbar" aria-label={t("preview.options_label")}>
        <span className="preview-clock">
        {tcEditUs !== null ? (
          <AppTimecodeField
            className="preview-timecode"
            valueUs={tcEditUs}
            fpsNum={comp?.fps_num ?? 30}
            fpsDen={comp?.fps_den ?? 1}
            autoFocus
            ariaLabel={t("transport.timecode_label")}
            onCommit={(us) => {
              setTcEditUs(null);
              seekPreviewLocalUs(us);
            }}
            onCancel={() => setTcEditUs(null)}
          />
        ) : (
          <PlayheadTimecode
            fpsNum={comp?.fps_num ?? 30}
            fpsDen={comp?.fps_den ?? 1}
            visible={visible}
            editHint={t("transport.timecode_edit_hint")}
            onActivate={() => setTcEditUs(previewClockUs())}
          />
        )}
          {comp && (
            <span className="preview-duration" title={t("preview.duration")}>
              {formatTimecode(comp.duration_us, comp.fps_num, comp.fps_den)}
            </span>
          )}
          <ShuttleRate />
          <AudioPlaybackStatus phase={phase} error={playbackError} />
          <RendererLimitIndicator />
          <MotifProposalIndicator />
          <DroppedFramesIndicator />
        </span>
        <div className="transport-buttons">
          <button
            type="button"
            onClick={() => seekPreviewLocalUs(0)}
            title={t("transport.to_start_hint")}
            aria-label={t("transport.to_start_hint")}
          >
            <AppIcon icon={SkipBackIcon} size="heading" aria-hidden />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            title={playHint}
            aria-label={playHint}
            disabled={(summary?.layer_count ?? 0) === 0}
            aria-busy={phase === "preparing"}
          >
            {phase === "preparing" ? (
              <AppIcon icon={LoaderCircleIcon} size="heading" className="animate-spin" aria-hidden />
            ) : phase !== "playing" ? (
              <AppIcon icon={PlayIcon} size="heading" aria-hidden />
            ) : (
              <AppIcon icon={PauseIcon} size="heading" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={() => seekPreviewLocalUs(comp?.duration_us ?? 0)}
            title={t("transport.to_end_hint")}
            aria-label={t("transport.to_end_hint")}
            disabled={!comp || comp.duration_us === 0}
          >
            <AppIcon icon={SkipForwardIcon} size="heading" aria-hidden />
          </button>
        </div>
        <span className="preview-view-controls">
          <LoopButton />
          <QualityControl />
          <PreviewZoomControl />
          <RatioControl composition={comp ?? null} />
          <FullscreenButton target={sectionRef} />
        </span>
      </div>
    </section>
  );
}

/// How fast J or L is running the picture; nothing while it plays normally.
function ShuttleRate() {
  const { t } = useTranslation();
  const rate = useShuttleStore((s) => s.rate);
  if (rate === 0) return null;
  return <span className="player-rate" data-testid="player-rate" title={t("transport.speed_now", { rate })}>{rate}×</span>;
}

function LoopButton() {
  const { t } = useTranslation();
  const on = useLoopEnabled();
  return (
    <button type="button" className="player-button" data-testid="player-loop" aria-pressed={on} title={t("transport.loop")} aria-label={t("transport.loop")} onClick={toggleLoop}>
      <AppIcon icon={RepeatIcon} size="heading" aria-hidden />
    </button>
  );
}

/// Magnifying the picture: a button that opens the slider and the labelled
/// scales. The percentage is composition pixels per device pixel, so 100 % is
/// the actual detail, and Fit follows the panel's size.
///
/// Scales are plain rows, not a Select: the wheel zooms continuously and lands
/// between them, and a Select must render its value from its items.
function PreviewZoomControl() {
  const { t } = useTranslation();
  const zoom = usePreviewViewStore((s) => s.zoom);
  const fit = usePreviewViewStore((s) => s.fit);
  const percent = (scale: number) =>
    t("preview.zoom_percent", { percent: Math.round(scale * 100) });
  const scale = zoom === "fit" ? fit : zoom;
  const least = Math.min(fit, PREVIEW_ZOOM_STEPS[0]);
  const most = PREVIEW_ZOOM_STEPS[PREVIEW_ZOOM_STEPS.length - 1]!;
  const span = Math.log(most / least);
  const at = Math.round((Math.log(Math.min(most, Math.max(least, scale)) / least) / span) * 100);
  const step = (direction: 1 | -1) => setPreviewZoom(Math.min(most, Math.max(least, scale * (direction > 0 ? 1.25 : 0.8))));
  return (
    <Popover.Root>
      <Popover.Trigger
        className="player-button"
        data-testid="preview-zoom"
        aria-label={t("preview.zoom_label")}
        title={`${t("preview.zoom_label")} · ${zoom === "fit" ? t("preview.zoom_fit") : percent(zoom)}`}
        data-changed={zoom !== "fit" || undefined}
      >
        <AppIcon icon={SearchIcon} size="heading" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <AppPopoverPositioner side="top" align="center" sideOffset={8} className="app-popup-positioner">
          <Popover.Popup className="player-zoom" dir="ltr" data-testid="preview-zoom-popup">
            <div className="player-zoom-slider">
              <button type="button" className="player-button" aria-label={t("preview.zoom_out")} title={t("preview.zoom_out")} onClick={() => step(-1)}>
                <AppIcon icon={ZoomOutIcon} size="heading" aria-hidden />
              </button>
              <AppSlider
                ariaLabel={t("preview.zoom_label")}
                min={0}
                max={100}
                value={at}
                onValueChange={(value) => setPreviewZoom(least * Math.exp((value / 100) * span))}
              />
              <button type="button" className="player-button" aria-label={t("preview.zoom_in")} title={t("preview.zoom_in")} onClick={() => step(1)}>
                <AppIcon icon={ZoomInIcon} size="heading" aria-hidden />
              </button>
            </div>
            <div className="player-zoom-steps" role="group" aria-label={t("preview.zoom_label")}>
              <button type="button" aria-pressed={zoom === "fit"} onClick={() => setPreviewZoom("fit")}>{t("preview.zoom_fit")}</button>
              {PREVIEW_ZOOM_STEPS.map((rung) => (
                <button key={rung} type="button" aria-pressed={zoom === rung} onClick={() => setPreviewZoom(rung)}>{percent(rung)}</button>
              ))}
            </div>
          </Popover.Popup>
        </AppPopoverPositioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

/// What the player draws over the picture, and the frame as a file.
function PlayerMenu({ projectName }: { projectName: string }) {
  const { t } = useTranslation();
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  const switches: ActionId[] = ["togglePreviewGrid", "toggleSafeAreaGuides", "togglePreviewSnap"];
  const saveFrame = async () => {
    try {
      const image = await captureFrameImage({ type: "image/png" });
      if (!image) return;
      const path = await saveDialog({
        title: t("preview.save_frame_title"),
        defaultPath: `${projectName.replace(/[\\/:*?"<>|]/g, "").trim() || "frame"}.png`,
        filters: [{ name: "PNG", extensions: ["png"] }],
      });
      if (path) await writeFile(path, new Uint8Array(await image.arrayBuffer()));
    } catch (error) {
      console.warn("[preview] save frame failed:", error);
      notify({ id: "save-frame", outcome: "error", title: t("preview.save_frame_title"), body: t("preview.save_frame_failed") });
    }
  };
  return (
    <Menu.Root>
      <Menu.Trigger className="player-button player-menu" aria-label={t("preview.menu")} title={t("preview.menu")} data-testid="player-menu">
        <AppIcon icon={MenuIcon} size="heading" aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <AppMenuPositioner align="end" sideOffset={4} className="app-popup-positioner">
          <Menu.Popup className="app-menu-list">
            {switches.map((id) => {
              const command = getCommand(id);
              return command && (
                <MenuItem
                  key={id}
                  label={t(command.labelKey)}
                  actionId={id}
                  checked={command.checked?.() ?? false}
                  disabled={command.enabled?.() === false}
                  onSelect={command.run}
                />
              );
            })}
            <MenuSeparator />
            <MenuItem label={t("preview.save_frame")} testId="save-frame" onSelect={saveFrame} />
          </Menu.Popup>
        </AppMenuPositioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/// What the preview renders: *follow focus*, or one named composition it holds
/// on to while the keyboard edits somewhere else (ADR 0053 decision 3).
///
/// Shows the raw CHOICE rather than the resolved target, so following reads as
/// following rather than as whichever composition happens to have focus.
function RenderTargetControl() {
  const { t } = useTranslation();
  const summary = useProjectSummary();
  const ordinals = useGroupOrdinals();
  const refCounts = useCompositionRefCounts();
  const choice = usePreviewTargetChoice();
  const panelTitle = t("dock_workspace.panels.timeline");
  const options = useMemo(
    () => previewTargetOptions(summary, ordinals, refCounts, panelTitle, t),
    [summary, ordinals, refCounts, panelTitle, t],
  );
  // One timeline: nothing to choose, so the row names what it is.
  if (options.length <= 2 && choice === null) return <span className="preview-title">{t("preview.title")}</span>;
  return (
    <AppSelect
      className="preview-target-select"
      popupClassName="preview-select-popup"
      ariaLabel={t("preview.target_label")}
      value={targetOptionValue(choice)}
      onValueChange={(value) => setPreviewRenderTarget(targetOptionChoice(value))}
      options={options.map((option) => ({
        value: targetOptionValue(option.compositionId),
        label: option.isolated ? (
          // The media pool's own treatment of an orphan, down to the word: a
          // dimmed entry carrying an `isolated` badge.
          <span className="flex min-w-0 items-center gap-2 opacity-55">
            <span className="min-w-0 truncate">{option.label}</span>
            <span
              data-testid="preview-target-isolated"
              className="shrink-0 rounded bg-amber-500/20 px-1 text-[length:var(--font-size-fine)] font-semibold uppercase text-amber-200"
            >
              {t("media_pool.groups_isolated")}
            </span>
          </span>
        ) : (
          option.label
        ),
      }))}
    />
  );
}
