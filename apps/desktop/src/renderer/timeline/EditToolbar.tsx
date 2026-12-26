// The one editing toolbar above the tracks: tools, cuts, clip operations, smart
// edits and the three timeline magnets. Commands resolve through the registry,
// so a button can never drift from its menu row or shortcut; the clip
// operations that had only an inspector button call the same IPC it calls.

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Activity, AudioLines, Bookmark, Captions, ClipboardPaste, Crop, FlipHorizontal2,
  Gauge, Link2, Magnet, Maximize2, Mic, MousePointer2, Redo2, Rewind, RotateCw,
  Scissors, Snowflake, Sparkles, SquareSplitHorizontal, Trash2, Undo2, ZoomIn,
  ZoomOut, ArrowLeftToLine, ArrowRightToLine, AlignHorizontalJustifyStart,
  type LucideIcon,
} from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";
import { useCanEditCrop } from "../commands/cropCommands";
import { logMutationFailure } from "../errors/tryMutate";
import { snapFrameRound } from "../frames";
import { extractAudio, frameLayers, freezeFrame, reverseClip, updateLayerParams, type LayerSummary } from "../ipc";
import { requestPropSectionExpand } from "../properties/PropSection";
import { useCopiedAttributes } from "../properties/PasteAttributes";
import { useGaplessTimeline, useTailSnapEnabled, toggleGaplessTimeline } from "../settings/appSettingsStore";
import { useLinkOverride } from "../state/linkOverrideStore";
import { useOpenComposition, useProjectStore } from "../state/projectStore";
import { useFocusedPlayheadUsThrottled, focusedPlayheadUs } from "../state/playheadProjection";
import { useSelectedGap, useSelectedLayerIds, useSelectedTransitionId, usePrimaryLayerId } from "../state/selectionStore";
import { useActiveTool } from "../state/toolStore";
import type { PanelKind } from "../workspace/panelRegistry";

const FREEZE_US = 2_000_000;

interface ButtonProps {
  id: string;
  icon: LucideIcon;
  label: string;
  title?: string | undefined;
  pressed?: boolean | undefined;
  disabled?: boolean | undefined;
  onClick: () => void;
}

function ToolButton({ id, icon, label, title, pressed, disabled, onClick }: ButtonProps) {
  return (
    <button
      type="button"
      className="edit-toolbar-button"
      data-toolbar-action={id}
      aria-label={label}
      {...(pressed === undefined ? {} : { "aria-pressed": pressed })}
      title={title ?? label}
      disabled={disabled}
      onClick={onClick}
    >
      <AppIcon icon={icon} size="heading" aria-hidden />
      <span className="edit-toolbar-label">{label}</span>
    </button>
  );
}

const Group = ({ children }: { children: ReactNode }) => <div className="edit-toolbar-group">{children}</div>;

export function EditToolbar({ fpsNum, fpsDen, locked, onMutated, openPanel }: {
  fpsNum: number;
  fpsDen: number;
  locked: boolean;
  onMutated: () => Promise<void>;
  openPanel: (kind: PanelKind) => void;
}) {
  const { t } = useTranslation();
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  const tool = useActiveTool();
  const primaryId = usePrimaryLayerId();
  const selectedIds = useSelectedLayerIds();
  const transitionId = useSelectedTransitionId();
  const gap = useSelectedGap();
  const canUndo = useProjectStore((s) => !!s.summary?.history.can_undo);
  const canRedo = useProjectStore((s) => !!s.summary?.history.can_redo);
  const hasLayers = useProjectStore((s) => (s.summary?.layer_count ?? 0) > 0);
  const comp = useOpenComposition();
  const magnet = useGaplessTimeline();
  const snapping = useTailSnapEnabled();
  const linkOverride = useLinkOverride();
  const canCrop = useCanEditCrop();
  const playheadUs = useFocusedPlayheadUsThrottled(200, true);
  const [busy, setBusy] = useState(false);

  const layers: LayerSummary[] = comp?.tracks.flatMap((track) => track.layers) ?? [];
  const primary = layers.find((l) => l.id === primaryId) ?? null;
  const kind = primary?.params.kind;
  const selected = layers.filter((l) => selectedIds.has(l.id));
  const flippable = selected.filter((l) => l.params.kind === "VideoClip" || l.params.kind === "ImageOverlay");
  const framable = selected.filter((l) => flippable.includes(l) || l.params.kind === "CompositionRef");
  const video = kind === "VideoClip" ? primary : null;
  const retimable = kind === "VideoClip" || kind === "Audio" || kind === "CompositionRef";
  const playheadInside = !!primary && playheadUs >= primary.t_start_us && playheadUs <= primary.t_end_us;

  const command = (id: string) => {
    const def = getCommand(id);
    return {
      id,
      disabled: locked || !def || def.enabled?.() === false,
      onClick: () => void def?.run(),
    };
  };
  const act = (context: string, work: () => Promise<unknown>) => () => {
    setBusy(true);
    void work()
      .then(onMutated)
      .catch((err: unknown) => logMutationFailure(err, context))
      .finally(() => setBusy(false));
  };
  const reveal = (layer: LayerSummary, section: string) => () => {
    requestPropSectionExpand(layer.kind, section);
    openPanel("attribute");
  };
  /** A clip button says what it needs while nothing suitable is selected. */
  const needs = (ok: boolean, label: string, key: string) => (ok ? label : `${label} · ${t(`edit_toolbar.${key}`)}`);
  const L = (key: string) => t(`edit_toolbar.${key}`);
  const off = locked || busy;

  return (
    <div className="edit-toolbar" role="toolbar" aria-label={L("label")}>
      <Group>
        <ToolButton {...command("selectTool")} icon={MousePointer2} label={L("select")} pressed={tool === "select"} />
        <ToolButton {...command("undo")} icon={Undo2} label={L("undo")} disabled={off || !canUndo} />
        <ToolButton {...command("redo")} icon={Redo2} label={L("redo")} disabled={off || !canRedo} />
      </Group>
      <Group>
        <ToolButton {...command("toggleBladeMode")} icon={Scissors} label={L("blade")} pressed={tool === "blade"} disabled={off || !hasLayers} />
        <ToolButton {...command("splitAtPlayhead")} icon={SquareSplitHorizontal} label={L("split")} disabled={off || !hasLayers} />
        <ToolButton {...command("deleteStartToPlayhead")} icon={ArrowLeftToLine} label={L("trim_start")} disabled={off || !hasLayers} />
        <ToolButton {...command("deleteEndFromPlayhead")} icon={ArrowRightToLine} label={L("trim_end")} disabled={off || !hasLayers} />
        <ToolButton {...command("deleteSelected")} icon={Trash2} label={L("delete")}
          disabled={off || (selectedIds.size === 0 && transitionId === null && gap === null)} />
      </Group>
      <Group>
        <ToolButton id="mirror" icon={FlipHorizontal2} label={L("mirror")} title={needs(flippable.length > 0, L("mirror"), "needs_picture")}
          disabled={off || flippable.length === 0}
          onClick={act("Mirror clip", () => Promise.all(flippable.map((l) => {
            const p = l.params as Extract<LayerSummary["params"], { kind: "VideoClip" | "ImageOverlay" }>;
            return updateLayerParams(l.id, { kind: p.kind, flip_h: !p.flip_h });
          })))} />
        <ToolButton id="rotate" icon={RotateCw} label={L("rotate")} title={needs(framable.length > 0, L("rotate"), "needs_picture")}
          disabled={off || framable.length === 0}
          onClick={act("Rotate clip", () => frameLayers(framable.map((l) => l.id), "rotate_90"))} />
        <ToolButton {...command("editCrop")} icon={Crop} label={L("crop")} title={needs(canCrop, L("crop"), "needs_picture")} disabled={off || !canCrop} />
        <ToolButton id="freeze" icon={Snowflake} label={L("freeze")}
          title={needs(!!video && playheadInside, L("freeze"), "needs_video_under_playhead")}
          disabled={off || !video || !playheadInside}
          onClick={act("Freeze frame", async () => {
            const at = snapFrameRound(focusedPlayheadUs(), fpsNum, fpsDen);
            await freezeFrame(video!.id, Math.min(Math.max(at, video!.t_start_us), video!.t_end_us), FREEZE_US, "insert");
          })} />
        <ToolButton id="reverse" icon={Rewind} label={L("reverse")} title={needs(!!video, L("reverse"), "needs_video")}
          pressed={video?.reversed === true} disabled={off || !video}
          onClick={act("Reverse clip", () => reverseClip(video!.id, !video!.reversed, "reverse"))} />
        <ToolButton id="speed" icon={Gauge} label={L("speed")} title={needs(retimable, L("speed"), "needs_clip")}
          disabled={locked || !primary || !retimable} onClick={primary ? reveal(primary, "timing") : () => {}} />
      </Group>
      <Group>
        <ToolButton id="chat" icon={Sparkles} label={L("ai")} title={L("ai_hint")} onClick={() => openPanel("chat")} />
        <ToolButton id="beat" icon={Activity} label={L("beat")} title={needs(kind === "Audio", L("beat"), "needs_music")}
          disabled={locked || kind !== "Audio"} onClick={primary ? reveal(primary, "cut_to_beat") : () => {}} />
        <ToolButton {...command("autoCaptionSelected")} icon={Captions} label={L("transcribe")}
          title={needs(!command("autoCaptionSelected").disabled, L("transcribe"), "needs_sound")} />
        <ToolButton id="extract" icon={AudioLines} label={L("extract_audio")} title={needs(!!video, L("extract_audio"), "needs_video")}
          disabled={off || !video} onClick={act("Extract audio", () => extractAudio(video!.id))} />
        <ToolButton id="attributes" icon={ClipboardPaste} label={L("attributes")} title={needs(!!primary, L("attributes_hint"), "needs_clip")}
          disabled={locked || !primary}
          onClick={() => {
            if (!primary) return;
            if (!useCopiedAttributes.getState().sourceId) useCopiedAttributes.setState({ sourceId: primary.id });
            reveal(primary, "attributes")();
          }} />
        <ToolButton {...command("addMarkerAtPlayhead")} icon={Bookmark} label={L("marker")} />
        <ToolButton {...command("record")} icon={Mic} label={L("record")} />
      </Group>
      <span className="edit-toolbar-spacer" />
      <Group>
        <ToolButton id="magnet" icon={AlignHorizontalJustifyStart} label={L("magnet")} title={L("magnet_hint")}
          pressed={magnet} disabled={locked} onClick={() => void toggleGaplessTimeline()} />
        <ToolButton {...command("toggleTailSnap")} icon={Magnet} label={L("snap")} title={L("snap_hint")} pressed={snapping} />
        <ToolButton {...command("toggleLinkOverride")} icon={Link2} label={L("link")} title={L("link_hint")} pressed={!linkOverride} />
      </Group>
      <Group>
        <ToolButton {...command("zoomTimelineOut")} icon={ZoomOut} label={L("zoom_out")} />
        <ToolButton {...command("zoomTimelineIn")} icon={ZoomIn} label={L("zoom_in")} />
        <ToolButton {...command("zoomTimelineFit")} icon={Maximize2} label={L("zoom_fit")} />
      </Group>
    </div>
  );
}
