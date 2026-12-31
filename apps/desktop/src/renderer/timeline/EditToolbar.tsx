// The editing toolbar above the tracks: one row of icons, each named (with its
// key) by its tooltip. The editing side holds the everyday tools, then those of
// the selected clip, which scroll; the view side holds the timeline's switches
// and zoom. The full list opens beside them, with names. Commands resolve through the registry, so a button can never drift from its
// menu row or shortcut; the clip operations that had only an inspector button
// call the same IPC it calls.

import { useEffect, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { Popover } from "@base-ui/react/popover";
import { useTranslation } from "react-i18next";
import {
  Activity, AudioLines, Captions, ChevronLeft, ChevronRight, ChevronsDownUp, ChevronsUpDown,
  ClipboardPaste, Gauge, LayoutGrid, Mic, MoveHorizontal, Palette, Redo2, Sparkles, Trash2, Type,
  Undo2, ZoomIn, ZoomOut,
} from "lucide-react";
import type { LucideProps } from "lucide-react";
import {
  BladeToolIcon, CropIcon, FreezeIcon, KeyframeIcon, LinkageIcon, MainTrackMagnetIcon, MarkerIcon,
  MirrorIcon, PlayheadReturnIcon, ReverseIcon, RotateIcon, SelectToolIcon, SnapIcon, SplitIcon,
  TrimEndIcon, TrimStartIcon,
} from "../icons/editor";
import { AppTooltip } from "../components/AppTooltip";
import { useEffectiveBindings } from "../shortcuts/bindings-context";
import { resolveAccelerator } from "../shortcuts/match";
import { ACTION_DEFS, type ActionId } from "../shortcuts/defs";
import { AppIcon } from "@/components/AppIcon";
import { AppSlider } from "../components/AppSlider";
import { useTimelineViewControls, viewControlKey } from "./viewControlStore";
import { AppPopoverPositioner } from "../components/PopupPositioner";
import { canKeyframe, hasKeyframeAt, toggledKeyframes } from "../keyframe/toggleAtPlayhead";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";
import { useCanEditCrop } from "../commands/cropCommands";
import { logMutationFailure } from "../errors/tryMutate";
import { snapFrameRound } from "../frames";
import { extractAudio, frameLayers, freezeFrame, reverseClip, updateLayerParams, updateParamTracksMulti, type LayerSummary } from "../ipc";
import { requestPropSectionExpand } from "../properties/PropSection";
import { useCopiedAttributes } from "../properties/PasteAttributes";
import { useGaplessTimeline, useTailSnapEnabled, toggleGaplessTimeline } from "../settings/appSettingsStore";
import { useLinkOverride } from "../state/linkOverrideStore";
import { useOpenComposition, useProjectStore } from "../state/projectStore";
import { useFocusedPlayheadUsThrottled, focusedPlayheadUs } from "../state/playheadProjection";
import { useSelectedGap, useSelectedLayerIds, useSelectedTransitionId, usePrimaryLayerId } from "../state/selectionStore";
import { useActiveTool } from "../state/toolStore";
import { ROW_SCALES, stepRowScale, useRowScale } from "./rowScaleStore";
import { setKeyframeFocus } from "../keyframe/focusStore";
import type { PanelKind } from "../workspace/panelRegistry";

const FREEZE_US = 2_000_000;

interface Tool {
  id: string;
  icon: ComponentType<LucideProps>;
  label: string;
  title?: string | undefined;
  pressed?: boolean | undefined;
  disabled?: boolean | undefined;
  onClick: () => void;
}

function ToolButton({ id, icon, label, title, pressed, disabled, onClick, inSheet = false }: Tool & { inSheet?: boolean }) {
  const binding = useEffectiveBindings(id in ACTION_DEFS ? (id as ActionId) : undefined);
  const button = (
    <button
      type="button"
      className="edit-toolbar-button"
      // The sheet repeats the row's tools; only one of the two carries the id.
      {...(inSheet ? { "data-sheet-action": id } : { "data-toolbar-action": id })}
      aria-label={label}
      {...(pressed === undefined ? {} : { "aria-pressed": pressed })}
      {...(inSheet ? { title: title ?? label } : {})}
      disabled={disabled}
      onClick={onClick}
    >
      <AppIcon icon={icon} size="heading" aria-hidden />
      {inSheet && <span className="edit-toolbar-label">{label}</span>}
    </button>
  );
  return inSheet ? button : (
    <AppTooltip label={title ?? label} side="top" keyCap={binding ? resolveAccelerator(binding) : undefined}>{button}</AppTooltip>
  );
}

/** A row that scrolls sideways, with an arrow at each end that has more. */
function ScrollStrip({ children, back, forward }: { children: ReactNode; back: string; forward: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ back: false, forward: false });
  const measure = () => {
    const el = strip.current;
    if (!el) return;
    // Right-to-left rows count their scroll position downward from zero.
    const at = Math.abs(el.scrollLeft);
    const next = { back: at > 1, forward: at + el.clientWidth < el.scrollWidth - 1 };
    setMore((old) => (old.back === next.back && old.forward === next.forward ? old : next));
  };
  useEffect(() => {
    measure();
    if (typeof ResizeObserver === "undefined" || !strip.current) return;
    const observer = new ResizeObserver(measure);
    observer.observe(strip.current);
    return () => observer.disconnect();
  }, []);
  const scroll = (direction: 1 | -1) => () => {
    const el = strip.current;
    if (!el) return;
    const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollBy({ left: sign * direction * el.clientWidth * 0.7, behavior: "smooth" });
  };
  return (
    <div className="edit-toolbar-strip" data-more-back={more.back} data-more-forward={more.forward}>
      <button type="button" className="edit-toolbar-arrow" aria-label={back} title={back} disabled={!more.back} onClick={scroll(-1)}>
        <AppIcon icon={ChevronLeft} size="body" aria-hidden />
      </button>
      <div className="edit-toolbar-scroll" ref={strip} onScroll={measure}
        onWheel={(event) => {
          const el = strip.current;
          if (el && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
            const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
            el.scrollLeft += sign * event.deltaY;
          }
        }}>
        {children}
      </div>
      <button type="button" className="edit-toolbar-arrow" aria-label={forward} title={forward} disabled={!more.forward} onClick={scroll(1)}>
        <AppIcon icon={ChevronRight} size="body" aria-hidden />
      </button>
    </div>
  );
}

/** The slider runs on a log scale: each step magnifies by the same ratio. */
const ZOOM_SLIDER_STEPS = 1000;

function ZoomSlider({ compositionId, label }: { compositionId: string | null; label: string }) {
  const view = useTimelineViewControls((s) => s[viewControlKey(compositionId)]);
  if (!view) return null;
  const span = Math.log(view.maxPxPerSec / view.minPxPerSec);
  if (!(span > 0)) return null;
  const at = Math.round((Math.log(view.pxPerSec / view.minPxPerSec) / span) * ZOOM_SLIDER_STEPS);
  return (
    <AppSlider
      className="edit-toolbar-zoom"
      ariaLabel={label}
      min={0}
      max={ZOOM_SLIDER_STEPS}
      value={Math.min(ZOOM_SLIDER_STEPS, Math.max(0, at))}
      onValueChange={(step) => view.zoomTo(view.minPxPerSec * Math.exp((step / ZOOM_SLIDER_STEPS) * span))}
    />
  );
}

export function EditToolbar({ compositionId = null, fpsNum, fpsDen, locked, onMutated, openPanel }: {
  fpsNum: number;
  fpsDen: number;
  locked: boolean;
  onMutated: () => Promise<void>;
  openPanel: (kind: PanelKind) => void;
  /** The timeline this toolbar sits on. */
  compositionId?: string | null;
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
  const rowScale = useRowScale((s) => s.scale);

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

  const fixed: Tool[] = [
    { ...command("selectTool"), icon: SelectToolIcon, label: L("select"), pressed: tool === "select" },
    { ...command("toggleBladeMode"), icon: BladeToolIcon, label: L("blade"), pressed: tool === "blade", disabled: off || !hasLayers },
    { ...command("splitAtPlayhead"), icon: SplitIcon, label: L("split"), disabled: off || !hasLayers },
    { ...command("deleteSelected"), icon: Trash2, label: L("delete"),
      disabled: off || (selectedIds.size === 0 && transitionId === null && gap === null) },
  ];

  const clip: Record<string, Tool> = Object.fromEntries(([
    { ...command("deleteStartToPlayhead"), icon: TrimStartIcon, label: L("trim_start"), disabled: off || !hasLayers },
    { ...command("deleteEndFromPlayhead"), icon: TrimEndIcon, label: L("trim_end"), disabled: off || !hasLayers },
    { id: "speed", icon: Gauge, label: L("speed"), title: needs(retimable, L("speed"), "needs_clip"),
      disabled: locked || !primary || !retimable, onClick: primary ? reveal(primary, "timing") : () => {} },
    { ...command("editCrop"), icon: CropIcon, label: L("crop"), title: needs(canCrop, L("crop"), "needs_picture"), disabled: off || !canCrop },
    { id: "mirror", icon: MirrorIcon, label: L("mirror"), title: needs(flippable.length > 0, L("mirror"), "needs_picture"),
      disabled: off || flippable.length === 0,
      onClick: act("Mirror clip", () => Promise.all(flippable.map((l) => {
        const p = l.params as Extract<LayerSummary["params"], { kind: "VideoClip" | "ImageOverlay" }>;
        return updateLayerParams(l.id, { kind: p.kind, flip_h: !p.flip_h });
      }))) },
    { id: "rotate", icon: RotateIcon, label: L("rotate"), title: needs(framable.length > 0, L("rotate"), "needs_picture"),
      disabled: off || framable.length === 0, onClick: act("Rotate clip", () => frameLayers(framable.map((l) => l.id), "rotate_90")) },
    { id: "freeze", icon: FreezeIcon, label: L("freeze"),
      title: needs(!!video && playheadInside, L("freeze"), "needs_video_under_playhead"),
      disabled: off || !video || !playheadInside,
      onClick: act("Freeze frame", async () => {
        const at = snapFrameRound(focusedPlayheadUs(), fpsNum, fpsDen);
        await freezeFrame(video!.id, Math.min(Math.max(at, video!.t_start_us), video!.t_end_us), FREEZE_US, "insert");
      }) },
    { id: "reverse", icon: ReverseIcon, label: L("reverse"), title: needs(!!video, L("reverse"), "needs_video"),
      pressed: video?.reversed === true, disabled: off || !video,
      onClick: act("Reverse clip", () => reverseClip(video!.id, !video!.reversed, "reverse")) },
    { id: "extract", icon: AudioLines, label: L("extract_audio"), title: needs(!!video, L("extract_audio"), "needs_video"),
      disabled: off || !video, onClick: act("Extract audio", () => extractAudio(video!.id)) },
    { ...command("autoCaptionSelected"), icon: Captions, label: L("transcribe"),
      title: needs(!command("autoCaptionSelected").disabled, L("transcribe"), "needs_sound") },
    { id: "beat", icon: Activity, label: L("beat"), title: needs(kind === "Audio", L("beat"), "needs_music"),
      disabled: locked || kind !== "Audio", onClick: primary ? reveal(primary, "cut_to_beat") : () => {} },
    { id: "attributes", icon: ClipboardPaste, label: L("attributes"), title: needs(!!primary, L("attributes_hint"), "needs_clip"),
      disabled: locked || !primary,
      onClick: () => {
        if (!primary) return;
        if (!useCopiedAttributes.getState().sourceId) useCopiedAttributes.setState({ sourceId: primary.id });
        reveal(primary, "attributes")();
      } },
  ] satisfies Tool[]).map((entry) => [entry.id, entry]));

  // What the selection can use comes first in the scrolling row.
  const order = kind === "Audio"
    ? ["speed", "beat", "autoCaptionSelected", "attributes", "extract", "crop", "editCrop", "mirror", "rotate", "freeze", "reverse"]
    : ["speed", "editCrop", "mirror", "rotate", "freeze", "reverse", "extract", "autoCaptionSelected", "attributes", "beat"];
  // A clip tool shows only once a clip it can work on is selected.
  const hasClip = !!primary || selected.length > 0;
  const applies: Record<string, boolean> = {
    speed: retimable,
    editCrop: flippable.length > 0,
    mirror: flippable.length > 0,
    rotate: framable.length > 0,
    freeze: !!video,
    reverse: !!video,
    extract: !!video,
    autoCaptionSelected: kind === "VideoClip" || kind === "Audio",
    beat: kind === "Audio",
  };
  const shows = (tool: Tool) => hasClip && (applies[tool.id] ?? true);
  const scrolling = order.flatMap((id) => (clip[id] && shows(clip[id]!) ? [clip[id]!] : []));

  const keyed = !!primary && hasKeyframeAt(primary, playheadUs);
  const switches: Tool[] = [
    { id: "magnet", icon: MainTrackMagnetIcon, label: L("magnet"), title: L("magnet_hint"),
      pressed: magnet, disabled: locked, onClick: () => void toggleGaplessTimeline() },
    { ...command("toggleTailSnap"), icon: SnapIcon, label: L("snap"), title: L("snap_hint"), pressed: snapping },
    { ...command("toggleLinkOverride"), icon: LinkageIcon, label: L("link"), title: L("link_hint"), pressed: !linkOverride },
    { ...command("addMarkerAtPlayhead"), icon: MarkerIcon, label: L("marker") },
    { ...command("record"), icon: Mic, label: L("record") },
    { id: "keyframe", icon: KeyframeIcon, label: L("keyframe"), pressed: keyed,
      title: needs(!!primary && canKeyframe(primary, playheadUs), L("keyframe_hint"), "needs_clip_under_playhead"),
      disabled: off || !primary || !canKeyframe(primary, playheadUs),
      onClick: act("Toggle keyframe", async () => {
        const at = snapFrameRound(focusedPlayheadUs(), fpsNum, fpsDen);
        const entries = toggledKeyframes(primary!, at);
        await updateParamTracksMulti(entries);
        // The clip draws the diamonds of the focused property.
        if (entries[0]) setKeyframeFocus(entries[0][0], entries[0][1]);
      }) },
  ];
  const zoom: Tool[] = [
    { id: "rowsShorter", icon: ChevronsDownUp, label: L("rows_shorter"), disabled: rowScale === ROW_SCALES[0], onClick: () => stepRowScale(-1) },
    { id: "rowsTaller", icon: ChevronsUpDown, label: L("rows_taller"), disabled: rowScale === ROW_SCALES[ROW_SCALES.length - 1], onClick: () => stepRowScale(1) },
    { ...command("zoomTimelineOut"), icon: ZoomOut, label: L("zoom_out") },
    { ...command("zoomTimelineIn"), icon: ZoomIn, label: L("zoom_in") },
    { ...command("zoomTimelineFit"), icon: MoveHorizontal, label: L("zoom_fit") },
  ];

  const sheet: [string, Tool[]][] = [
    ["cut", [fixed[1]!, fixed[2]!, clip.deleteStartToPlayhead!, clip.deleteEndFromPlayhead!, fixed[3]!]],
    ["picture", [clip.editCrop!, clip.mirror!, clip.rotate!, clip.freeze!]],
    ["time", [clip.speed!, clip.reverse!, clip.extract!, clip.autoCaptionSelected!, clip.beat!]],
    ["layers", [
      { ...command("addTextLayer"), icon: Type, label: L("add_text") },
      { ...command("addColorLayer"), icon: Palette, label: L("add_color") },
      { id: "chat", icon: Sparkles, label: L("ai"), title: L("ai_hint"), onClick: () => openPanel("chat") },
    ]],
    ["arrange", [
      fixed[0]!,
      { ...command("undo"), icon: Undo2, label: L("undo"), disabled: off || !canUndo },
      { ...command("redo"), icon: Redo2, label: L("redo"), disabled: off || !canRedo },
      clip.attributes!,
      ...switches.slice(0, 3),
    ]],
    ["mark", [...switches.slice(3), ...zoom]],
  ];

  const separator = <span className="edit-toolbar-separator" aria-hidden />;
  const byId = (tools: Tool[], ...ids: string[]) => ids.map((id) => tools.find((tool) => tool.id === id)!);
  const editing: Tool[] = [
    fixed[0]!, fixed[1]!,
    { ...command("undo"), icon: Undo2, label: L("undo"), disabled: off || !canUndo },
    { ...command("redo"), icon: Redo2, label: L("redo"), disabled: off || !canRedo },
  ];
  return (
    <div className="edit-toolbar" dir="ltr" role="toolbar" aria-label={L("label")}>
      <div className="edit-toolbar-side">
        {editing.map((entry) => <ToolButton key={entry.id} {...entry} />)}
        {separator}
        {[fixed[2]!, clip.deleteStartToPlayhead!, clip.deleteEndFromPlayhead!, fixed[3]!, ...byId(switches, "addMarkerAtPlayhead", "keyframe")]
          .map((entry) => <ToolButton key={entry.id} {...entry} />)}
        {hasClip && scrolling.length > 0 && separator}
        {hasClip && (
          <ScrollStrip back={L("scroll_back")} forward={L("scroll_forward")}>
            {scrolling.map((entry) => <ToolButton key={entry.id} {...entry} />)}
          </ScrollStrip>
        )}
        <AllTools label={L("all_tools")}>
          {(close) => sheet
            .map(([group, tools]): [string, Tool[]] => [group, tools.filter((tool) => !clip[tool.id] || shows(tool))])
            .filter(([, tools]) => tools.length > 0)
            .map(([group, tools]) => (
            <section key={group} className="tool-sheet-group">
              <h3>{L(`group.${group}`)}</h3>
              <div>
                {tools.map((entry) => (
                  <ToolButton key={entry.id} {...entry} inSheet onClick={() => { close(); entry.onClick(); }} />
                ))}
              </div>
            </section>
          ))}
        </AllTools>
      </div>
      <div className="edit-toolbar-side edit-toolbar-side--view">
        {byId(switches, "record", "magnet", "toggleTailSnap", "toggleLinkOverride").map((entry) => <ToolButton key={entry.id} {...entry} />)}
        {separator}
        <ToolButton
          id="revealPlayhead"
          icon={PlayheadReturnIcon}
          label={L("to_playhead")}
          title={L("to_playhead_hint")}
          onClick={() => useTimelineViewControls.getState()[viewControlKey(compositionId)]?.revealPlayhead()}
        />
        {byId(zoom, "rowsShorter", "rowsTaller").map((entry) => <ToolButton key={entry.id} {...entry} />)}
        {separator}
        {byId(zoom, "zoomTimelineFit", "zoomTimelineOut").map((entry) => <ToolButton key={entry.id} {...entry} />)}
        <ZoomSlider compositionId={compositionId} label={L("zoom_slider")} />
        {byId(zoom, "zoomTimelineIn").map((entry) => <ToolButton key={entry.id} {...entry} />)}
      </div>
    </div>
  );
}

/** The button that opens every tool at once, grouped. */
function AllTools({ label, children }: { label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className="edit-toolbar-button edit-toolbar-all" data-toolbar-action="allTools" aria-label={label} title={label}>
        <AppIcon icon={LayoutGrid} size="heading" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <AppPopoverPositioner side="top" align="center" sideOffset={8} className="app-popup-positioner">
          <Popover.Popup className="tool-sheet" dir={document.documentElement.dir || undefined} data-testid="tool-sheet">
            {children(() => setOpen(false))}
          </Popover.Popup>
        </AppPopoverPositioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
