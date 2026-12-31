// Renderer-owned schema and validation for opaque Workspace layout slots.
// Main never interprets this shape; the persistence hook owns fallback
// selection and repair.

import type { SerializedDockview } from "dockview-react";

import {
  DOCK_COMPONENT_ID,
  DOCK_TAB_COMPONENT_ID,
  LIBRARY_PANEL_KINDS,
  panelMinimum,
  panelIdOf,
  panelTitle,
  parsePanelId,
  type DockPanelParams,
  type PanelId,
} from "./panelRegistry";

/** Schema version of a WeftCut layout snapshot. Bump on any incompatible change
 *  to the snapshot shape; a snapshot with a different version is discarded on
 *  read (falls through to the next fallback level) rather than misapplied. */
export const WEFTCUT_LAYOUT_VERSION = 6;

/** Recovery metadata for reopening a Panel: the Dock Group it last lived in
 *  (as sibling ids) and its tab index there. Mirrors the adapter's in-memory
 *  placement map so a closed Panel reopens at its remembered spot after restart. */
export interface PanelPlacement {
  siblings: PanelId[];
  index: number;
}

export type PanelPlacements = Partial<Record<PanelId, PanelPlacement>>;

/** A validated, versioned Dock arrangement. Opaque to everyone but the adapter
 *  (which restores it) and this module (which produces/validates it). The `empty`
 *  discriminant makes an intentionally empty Workspace a distinct valid state. */
export interface WeftCutLayout {
  version: number;
  empty: boolean;
  /** The normalized Dockview tree. Null iff `empty`. */
  dockview: SerializedDockview | null;
  /** Last-known placement of every Panel, open or closed. May be empty. */
  placements: PanelPlacements;
}

export interface WorkspaceLayoutCandidate {
  source: "current" | "saved";
  layout: WeftCutLayout;
}

// ── Internal loose tree shapes ───────────────────────────────────────────────
// We rebuild the grid tree from untrusted input, so we work with permissive local
// types and cast the finished, canonical object to SerializedDockview once — the
// Dockview enums (Orientation) are nominal and awkward to satisfy field-by-field.

interface NormalizedLeaf {
  type: "leaf";
  data: { views: PanelId[]; activeView: PanelId; id: string };
  size?: number;
  visible?: boolean;
}

interface NormalizedBranch {
  type: "branch";
  data: NormalizedNode[];
  size?: number;
  visible?: boolean;
}

type NormalizedNode = NormalizedLeaf | NormalizedBranch;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Regenerate a Panel definition from its id. Everything about a Panel but its
 *  address (title, components, params, constraints) follows from its kind, so
 *  the persisted `panels` record is derived here rather than trusted — a corrupt
 *  or stale entry can never carry a wrong component id or params into fromJSON. */
function synthesizePanel(id: PanelId) {
  const { kind, instance } = parsePanelId(id);
  const definition = panelMinimum(kind);
  const params: DockPanelParams = { kind, instance };
  return {
    id,
    contentComponent: DOCK_COMPONENT_ID,
    tabComponent: DOCK_TAB_COMPONENT_ID,
    title: panelTitle(kind),
    renderer: "always" as const,
    params,
    minimumWidth: definition.minimumWidth,
    minimumHeight: definition.minimumHeight,
  };
}

/** Re-address one Panel id on the way through a normalization pass. */
type Readdress = (id: PanelId) => PanelId;

/** This pass's re-addressing rule, from `NormalizeLayoutOptions.timelineInstance`. */
function readdressor(instance: string | null | undefined): Readdress {
  if (instance === undefined) return (id) => id;
  const timeline = panelIdOf("timeline", instance);
  return (id) => (parsePanelId(id).kind === "timeline" ? timeline : id);
}

/** An untrusted id as the address this pass will use it under, or null when the
 *  catalogue cannot resolve it. */
function panelIdIn(value: unknown, readdress: Readdress): PanelId | null {
  const parsed = parsePanelId(value);
  return parsed ? readdress(panelIdOf(parsed.kind, parsed.instance)) : null;
}

/**
 * Normalize one grid node. `seen` carries the ids already claimed by earlier
 * leaves so a duplicated singleton is reduced to its first placement. Returns
 * null for a node that contributes nothing (empty leaf / empty branch) so the
 * parent can prune it.
 */
function normalizeNode(
  node: unknown,
  seen: Set<PanelId>,
  readdress: Readdress,
): NormalizedNode | null {
  if (!isRecord(node)) return null;

  const size = sizeOf(node.size);

  if (node.type === "branch") {
    if (!Array.isArray(node.data)) return null;
    const children: NormalizedNode[] = [];
    for (const child of node.data) {
      const normalized = normalizeNode(child, seen, readdress);
      if (normalized) children.push(normalized);
    }
    if (children.length === 0) return null;
    // A branch with a single surviving child is degenerate; hoist the child and
    // carry this branch's size so the remaining split keeps its proportion.
    if (children.length === 1) {
      const only = children[0]!;
      const kept = size ?? only.size;
      return kept === undefined ? only : { ...only, size: kept };
    }
    return { type: "branch", data: children, ...(size === undefined ? {} : { size }) };
  }

  // Leaf (default): a Dock Group with one or more tabbed Panels.
  const data = node.data;
  if (!isRecord(data)) return null;
  const rawViews = Array.isArray(data.views) ? data.views : [];
  const views: PanelId[] = [];
  for (const view of rawViews) {
    const id = panelIdIn(view, readdress);
    if (id !== null && !seen.has(id)) {
      views.push(id);
      seen.add(id);
    }
  }
  const first = views[0];
  if (first === undefined) return null;
  const requestedActive = panelIdIn(data.activeView, readdress);
  const activeView =
    requestedActive !== null && views.includes(requestedActive)
      ? requestedActive
      : first;
  const id = typeof data.id === "string" && data.id ? data.id : `group-${first}`;
  return {
    type: "leaf",
    data: { views, activeView, id },
    ...(size === undefined ? {} : { size }),
    ...(node.visible === false ? { visible: false } : {}),
  };
}

function sizeOf(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : undefined;
}

function normalizeDockview(
  raw: unknown,
  readdress: Readdress,
): SerializedDockview | null {
  if (!isRecord(raw)) return null;
  const grid = raw.grid;
  if (!isRecord(grid)) return null;

  const seen = new Set<PanelId>();
  const root = normalizeNode(grid.root, seen, readdress);
  // A layout that claimed to be non-empty but lost every Panel to
  // unknown-kind/duplicate pruning is corrupt, not intentionally empty — reject
  // it so the caller falls through to the next fallback level.
  if (!root || seen.size === 0) return null;

  const panels: Record<string, ReturnType<typeof synthesizePanel>> = {};
  for (const id of seen) panels[id] = synthesizePanel(id);

  const orientation = grid.orientation === "VERTICAL" ? "VERTICAL" : "HORIZONTAL";
  const width = sizeOf(grid.width) ?? 1_000;
  const height = sizeOf(grid.height) ?? 720;
  const normalized = {
    grid: { root, orientation, width, height },
    panels,
  };
  return normalized as unknown as SerializedDockview;
}

function normalizePlacements(
  raw: unknown,
  readdress: Readdress,
): PanelPlacements {
  const out: PanelPlacements = {};
  if (!isRecord(raw)) return out;
  for (const [key, value] of Object.entries(raw)) {
    const id = panelIdIn(key, readdress);
    if (id === null || !isRecord(value)) continue;
    const siblings = Array.isArray(value.siblings)
      ? value.siblings.flatMap((sibling) => {
          const resolved = panelIdIn(sibling, readdress);
          return resolved === null ? [] : [resolved];
        })
      : [];
    if (siblings.length === 0) continue;
    const index =
      typeof value.index === "number" && value.index >= 0
        ? Math.floor(value.index)
        : 0;
    out[id] = { siblings, index };
  }
  return out;
}

export interface NormalizeLayoutOptions {
  /**
   * Re-address every timeline Panel found, whatever address it arrived under: a
   * composition id binds the row to that composition, `null` folds it back to
   * the single `timeline` slot a snapshot stores (ADR 0053). Omitting the field
   * — which is not the same as passing `null` — leaves each id exactly as found,
   * which is what a caller with no opinion wants: the persistence layer
   * validating a document off disk has no composition to name.
   */
  timelineInstance?: string | null;
}

/**
 * Validate + normalize an untrusted persisted layout value. Returns a canonical
 * WeftCutLayout, or null when the value is missing/corrupt/unrecoverable.
 */
export function normalizeLayout(
  raw: unknown,
  options: NormalizeLayoutOptions = {},
): WeftCutLayout | null {
  if (!isRecord(raw)) return null;
  if (raw.version !== WEFTCUT_LAYOUT_VERSION) return null;
  const readdress = readdressor(options.timelineInstance);
  const placements = normalizePlacements(raw.placements, readdress);
  if (raw.empty === true) {
    return { version: WEFTCUT_LAYOUT_VERSION, empty: true, dockview: null, placements };
  }
  const dockview = normalizeDockview(raw.dockview, readdress);
  if (!dockview) return null;
  return { version: WEFTCUT_LAYOUT_VERSION, empty: false, dockview, placements };
}

/** The code-owned arrangements the header's Layout menu offers. */
export const LAYOUT_PRESETS = ["default", "vertical", "timeline", "captions", "claude"] as const;
export type LayoutPreset = (typeof LAYOUT_PRESETS)[number];

/** The Editing baseline's proportions, shared by the declarative reset tree and
 *  the adapter's first-boot build. */
export function editingSizes(width: number, height: number) {
  const libraryWidth = Math.round(width * 0.29);
  const detailsWidth = Math.round(width * 0.25);
  return {
    editorHeight: Math.round(height * 0.55),
    libraryWidth,
    detailsWidth,
    previewWidth: width - libraryWidth - detailsWidth,
  };
}

interface BaselineNode {
  type: "leaf" | "branch";
  size: number;
  data: unknown;
}

const leaf = (id: string, views: readonly PanelId[], size: number, activeView = views[0]): BaselineNode =>
  ({ type: "leaf", size, data: { id, views, activeView } });
const branch = (size: number, data: BaselineNode[]): BaselineNode => ({ type: "branch", size, data });

/** One arrangement's tree. A branch's children are sized along the axis its
 *  depth alternates to, starting from the root's `orientation`. */
function presetTree(preset: LayoutPreset, width: number, height: number): { orientation: "VERTICAL" | "HORIZONTAL"; root: BaselineNode } {
  const library: PanelId[] = [...LIBRARY_PANEL_KINDS];
  const row = (share: number, columns: BaselineNode[]) => {
    const top = Math.round(height * share);
    return { orientation: "VERTICAL" as const, root: branch(height, [branch(top, columns), leaf("editing-timeline", ["timeline"], height - top)]) };
  };
  switch (preset) {
    // A tall player down the whole right side, everything else beside it.
    case "vertical": {
      const player = Math.max(Math.round(width * 0.3), 320);
      const rest = width - player;
      const top = Math.round(height * 0.52);
      const assets = Math.round(rest * 0.54);
      return {
        orientation: "HORIZONTAL",
        root: branch(width, [
          branch(rest, [
            branch(top, [leaf("editing-media", library, assets), leaf("editing-context", ["attribute"], rest - assets)]),
            leaf("editing-timeline", ["timeline"], height - top),
          ]),
          leaf("editing-preview", ["preview"], player),
        ]),
      };
    }
    case "captions": {
      const captions = Math.round(width * 0.36);
      const details = Math.round(width * 0.24);
      return row(0.6, [
        leaf("editing-media", library, captions, "caption"),
        leaf("editing-preview", ["preview"], width - captions - details),
        leaf("editing-context", ["attribute"], details),
      ]);
    }
    case "claude": {
      const chat = Math.max(Math.round(width * 0.25), 300);
      const side = Math.round((width - chat) * 0.3);
      return row(0.58, [
        leaf("editing-media", library, side),
        leaf("editing-preview", ["preview"], width - chat - side * 2),
        leaf("editing-context", ["attribute"], side),
        leaf("editing-claude", ["chat"], chat),
      ]);
    }
    case "timeline":
    case "default": {
      const { libraryWidth, previewWidth, detailsWidth } = editingSizes(width, height);
      return row(preset === "timeline" ? 0.38 : 0.55, [
        leaf("editing-media", library, libraryWidth),
        leaf("editing-preview", ["preview"], previewWidth),
        leaf("editing-context", ["attribute"], detailsWidth),
      ]);
    }
  }
}

/**
 * Produce an immutable, code-owned arrangement as a complete Dockview
 * snapshot; `default` is the Editing baseline. Reset applies this snapshot in
 * one Dockview load transaction; it must not clear the tree and then rebuild
 * Panels one at a time because a transiently missing reference Panel would
 * strand the Workspace half-built.
 */
export function createEditingLayout(
  viewport: { width?: number; height?: number } = {},
  preset: LayoutPreset = "default",
): WeftCutLayout {
  const width = sizeOf(viewport.width) ?? 1_000;
  const height = sizeOf(viewport.height) ?? 720;
  const library: PanelId[] = [...LIBRARY_PANEL_KINDS];
  const placements: PanelPlacements = {
    ...Object.fromEntries(library.map((id, index) => [id, { siblings: library, index }])),
    preview: { siblings: ["preview"], index: 0 },
    attribute: { siblings: ["attribute"], index: 0 },
    timeline: { siblings: ["timeline"], index: 0 },
  };
  const layout = normalizeLayout({
    version: WEFTCUT_LAYOUT_VERSION,
    empty: false,
    // normalizeLayout derives trusted definitions for every referenced Panel.
    dockview: { grid: { ...presetTree(preset, width, height), width, height }, panels: {} },
    placements,
  });
  if (!layout) throw new Error("Built-in Editing layout is invalid");
  return layout;
}

/**
 * Turn a Workspace profile's opaque layout slots into the ordered restore
 * candidates: `current` first, then the saved baseline. Each is included only
 * when it normalizes to a valid layout. An empty result means the caller should
 * fall back to the built-in Editing baseline.
 */
export function resolveWorkspaceLayout(
  slots: { current?: unknown; saved?: unknown } | null | undefined,
): WorkspaceLayoutCandidate[] {
  const candidates: WorkspaceLayoutCandidate[] = [];
  const current = normalizeLayout(slots?.current);
  if (current) candidates.push({ source: "current", layout: current });
  const saved = normalizeLayout(slots?.saved);
  if (saved) candidates.push({ source: "saved", layout: saved });
  return candidates;
}
