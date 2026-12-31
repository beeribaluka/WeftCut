import type { PanelKind } from "./panelKinds";

export const APP_MENU_COMMAND_IDS = [
  "addColorLayer",
  "addTextLayer",
  "toggleAgentMode",
  "createCheckpoint",
  "moveToNewTrack",
  "toggleMarkersVisible",
  "applyDefaultTransition",
] as const;

export const SELF_CONTAINED_COMMAND_IDS = [
  "fitLayerToFrame",
  "fillLayerFrame",
  "restoreLayerSize",
  "editCrop",
  "toggleSafeAreaGuides",
  "togglePreviewGrid",
  "togglePreviewSnap",
  "centerHorizontally",
  "centerVertically",
  "toggleTailSnap",
  "toggleTacksShown",
  "toggleChangesShown",
  "addTack",
  "setPlaybackResolutionFull",
  "setPlaybackResolutionHalf",
  "setPlaybackResolutionQuarter",
  "cyclePlaybackResolution",
  "previewZoomIn",
  "previewZoomOut",
  "shuttleBack",
  "shuttleStop",
  "shuttleForward",
  "stopPlayback",
  "toggleLoop",
  "toggleHoverScrub",
  "toggleMainTrackMagnet",
  "splitAllAtPlayhead",
  "cutSelected",
  "duplicateSelected",
  "toggleClipEnabled",
  "linkSelected",
  "unlinkSelected",
  "extractAudioSelected",
  "mirrorSelected",
  "rotateSelected",
  "freezeAtPlayhead",
  "reverseSelected",
  "selectBeforePlayhead",
  "selectAfterPlayhead",
  "seekPrevKeyframe",
  "seekNextKeyframe",
  "toggleBeats",
] as const;

export type ActionId =
  | (typeof APP_MENU_COMMAND_IDS)[number]
  | (typeof SELF_CONTAINED_COMMAND_IDS)[number]
  | "stopRecording"
  | "zoomTimelineFit"
  | "toggleKeyframeRows"
  | "focusClaude"
  | "openSpeed"
  | "save"
  | "saveAs"
  | "closeProject"
  | "undo"
  | "redo"
  | "togglePlay"
  | "selectAll"
  | "deselectAll"
  | "deleteSelected"
  | "rippleDeleteSelected"
  | "copySelected"
  | "pasteAtPlayhead"
  | "splitAtPlayhead"
  | "deleteStartToPlayhead"
  | "deleteEndFromPlayhead"
  | "importMedia"
  | "export"
  | "selectTool"
  | "toggleBladeMode"
  | "selectTextTool"
  | "selectHandTool"
  | "previewZoomFit"
  | "toggleLog"
  | "toggleDisplayMode"
  | "toggleFollowPlayhead"
  | "zoomTimelineIn"
  | "zoomTimelineOut"
  | "focusNextPanel"
  | "focusPreviousPanel"
  | "toggleMaximizePanel"
  | "groupSelected"
  | "ungroupSelected"
  | "toggleLinkSelected"
  | "toggleLinkOverride"
  | "nudgeBack"
  | "nudgeForward"
  | "nudgeLargeBack"
  | "nudgeLargeForward"
  | "seekFrameBack"
  | "seekFrameForward"
  | "seekSecondBack"
  | "seekSecondForward"
  | "seekPrevEdit"
  | "seekNextEdit"
  | "seekStart"
  | "seekEnd"
  | "markIn"
  | "markOut"
  | "addMarkerAtPlayhead"
  | "dragNewTack"
  | "seekPrevMarker"
  | "seekNextMarker"
  | "seekPrevChangedRange"
  | "seekNextChangedRange"
  | "playChangedRange"
  | "toggleConfirmChangedRange"
  | "clearRange"
  | "openSearchPalette"
  | "openSettings";

interface ActionDef {
  defaultKeys: string[];
  system?: boolean;
  labelKey: string;
  /// A second, muted line under the label in Settings → Keyboard. For the
  /// actions whose handler DISPATCHES on which selection is armed, where the
  /// label can only name one of the two things the key does: without the hint
  /// the panel is not merely terse, it is wrong about half the presses.
  /// Nothing else earns one — a label that already says what the key does
  /// gains nothing from a sentence repeating it.
  hintKey?: string;
  /// While an `<input>` / `<textarea>` / `contentEditable` is focused,
  /// bindings that type nothing (Ctrl/Meta/Alt chords, function keys) fire by
  /// default and bare keys don't (derived at `resolveEntries`). Set only to
  /// force the opposite for one action — e.g. copy/paste stay native inside
  /// text fields.
  fireWhenEditing?: boolean;
  /// Key-repeat events (`e.repeat === true`) re-fire the handler only
  /// when true; otherwise repeats are consumed without firing — letting
  /// one through would re-arm the focused control's native Space
  /// activation. Set for bindings the user holds down (undo/redo,
  /// arrow seeks).
  repeatable?: boolean;
  /// Dispatch in the keydown CAPTURE phase so the binding wins over a
  /// focused chrome control that would otherwise consume the key
  /// (NLE-style transport). The dispatcher still yields to text editors
  /// and open transient widgets — see `useShortcuts`. Reserve for bare
  /// single keys that read as global app commands.
  captureGlobal?: boolean;
  /// The Panels whose focus arms the key (ADR 0041). Two kinds of action have
  /// one: an edit of the timeline's clips, so that a key pressed in another
  /// Panel never cuts or deletes them, and an action whose key another Panel
  /// uses for its own counterpart (the two magnets). Everything else is global:
  /// view aids and zoom need no press in a Panel first, and a scope would only
  /// demand one.
  ///
  /// The gate is STRICT: a scoped action yields whenever the active focus
  /// region is not in its list, `null` (app chrome, a dialog, the startup
  /// screen) included.
  scope?: readonly PanelKind[];
}

/// Editing the selected clips works from the player and the inspector too:
/// that is where a clip is picked and adjusted. The assets, whose own items
/// these keys would seem to act on, stay out.
const CLIPS: readonly PanelKind[] = ["timeline", "preview", "attribute"];
const PREVIEW: readonly PanelKind[] = ["preview"];

export const ACTION_DEFS: Record<ActionId, ActionDef> = {
  save:            { defaultKeys: ["Mod+S"],               labelKey: "actions.save" },
  saveAs:          { defaultKeys: ["Mod+Alt+S"],         labelKey: "actions.save_as" },
  closeProject:    { defaultKeys: ["Mod+W"],               labelKey: "actions.save_and_close" },
  // Project history, and only outside a text field: inside one, Cmd+Z means
  // "undo my typing", which the platform already does — the macOS Edit menu's
  // `role: 'undo'` and Chromium's own editor elsewhere. Consuming the chord
  // there (the chord default) suppressed both and silently reverted a project
  // edit instead. Same reasoning as copy/paste below.
  undo:            { defaultKeys: ["Mod+Z"],               labelKey: "actions.undo", repeatable: true, fireWhenEditing: false },
  redo:            { defaultKeys: ["Mod+Shift+Z", "Mod+Y"],         labelKey: "actions.redo", repeatable: true, fireWhenEditing: false },
  // captureGlobal: Space must toggle playback even when focus is parked on a
  // menubar trigger / toolbar button after a click — a Base UI trigger would
  // otherwise treat Space as "open the menu".
  togglePlay:      { defaultKeys: ["Space"],               labelKey: "actions.toggle_play", captureGlobal: true },
  // Whole-selection commands, at the keys Premiere, Resolve and FCP all agree
  // on. Nothing else in this app claims `Mod+A`.
  //
  // `fireWhenEditing: false` for the copy/paste reason, and here it is what
  // makes text selection work at all: inside a rename field or a numeric input
  // `Mod+A` has to stay the platform's "select all text". Standing down WITHOUT
  // `preventDefault` is also what lets the chord fall through to the macOS
  // `role: 'editMenu'` Select All (`main/appMenu.ts`).
  //
  // `scope` matches `deleteSelected` — with the media pool focused, `Mod+A` is
  // not "select every clip in the timeline". The handlers live in Timeline
  // rather than App's catalogue because Timeline is the only place that knows
  // which tracks are RENDERED: A/B Roll display mode hides role-less tracks, and
  // a Select All reaching them would arm a Delete for clips that are off screen.
  selectAll:       { defaultKeys: ["Mod+A"],               labelKey: "actions.select_all",   fireWhenEditing: false, scope: CLIPS },
  deselectAll:     { defaultKeys: ["Mod+Shift+A"],         labelKey: "actions.deselect_all", fireWhenEditing: false, scope: CLIPS },
  deleteSelected:  { defaultKeys: ["Delete", "Backspace"], labelKey: "actions.delete_selected", hintKey: "hints.delete_selected", fireWhenEditing: false, scope: CLIPS },
  // Delete that also CLOSES the span — Premiere's default chord, and bare
  // Delete stays the lift: Premiere, Resolve and CapCut all keep it that way,
  // and a new feature does not repurpose a key every existing user already
  // presses. Both spellings for `deleteSelected`'s reason — a full keyboard
  // sends `Delete`, a laptop's `Fn`-less one sends `Backspace`.
  rippleDeleteSelected: { defaultKeys: ["Shift+Delete", "Shift+Backspace"], labelKey: "actions.ripple_delete_selected", hintKey: "hints.ripple_delete_selected", fireWhenEditing: false, scope: CLIPS },
  // Clipboard actions belong to the timeline, not an active text editor. The
  // explicit false preserves native copy/paste inside inputs and text fields;
  // `scope` is the coarser statement of the same idea — with the preview or the
  // media pool focused, Ctrl+C is not "copy my timeline selection".
  copySelected:    { defaultKeys: ["Mod+C"],               labelKey: "actions.copy_selected", hintKey: "hints.copy_selected", fireWhenEditing: false, scope: CLIPS },
  pasteAtPlayhead: { defaultKeys: ["Mod+V"],               labelKey: "actions.paste_at_playhead", hintKey: "hints.paste_at_playhead", fireWhenEditing: false, scope: CLIPS },
  cutSelected:     { defaultKeys: ["Mod+X"],               labelKey: "actions.cut_selected", fireWhenEditing: false, scope: CLIPS },
  duplicateSelected: { defaultKeys: ["Mod+D"],             labelKey: "actions.duplicate_selected", fireWhenEditing: false, scope: CLIPS },
  // Cut at the playhead, the Blade's keyboard half (the tool can only cut where
  // the pointer is). `fireWhenEditing: false` for the copy/paste reason above and one
  // more: inside a text field the platform reads Ctrl+B as "bold", and a clip
  // silently splitting while a layer is being renamed is the worst version of
  // this key. `scope` matches `deleteSelected`: with another Panel focused,
  // Ctrl+B is not an edit to the timeline.
  splitAtPlayhead: { defaultKeys: ["Mod+B"],               labelKey: "actions.split_at_playhead", fireWhenEditing: false, scope: CLIPS },
  toggleBeats:      { defaultKeys: [],                       labelKey: "actions.toggle_beats", fireWhenEditing: false, scope: CLIPS },
  splitAllAtPlayhead: { defaultKeys: ["Mod+Shift+B"],      labelKey: "actions.split_all_at_playhead", fireWhenEditing: false, scope: CLIPS },
  // A split at the playhead plus a ripple delete of one side, for trimming a
  // rough cut by ear (docs/features.md#delete-start-or-end). `Q` / `W` are
  // Premiere's keys for the same edit, and bare letters for the tool keys'
  // reason: a cleanup pass presses them at most cuts. `fireWhenEditing: false`
  // is for the presets that put a chord here; `scope` matches Split's.
  deleteStartToPlayhead: { defaultKeys: ["Q"],             labelKey: "actions.delete_start_to_playhead", fireWhenEditing: false, scope: CLIPS },
  deleteEndFromPlayhead: { defaultKeys: ["W"],             labelKey: "actions.delete_end_from_playhead", fireWhenEditing: false, scope: CLIPS },
  importMedia:     { defaultKeys: ["Mod+I"],               labelKey: "actions.import_media" },
  export:          { defaultKeys: ["Mod+E"],               labelKey: "actions.export" },
  // Modal timeline tools, one key per tool (`toolStore.ts`): `A` arms
  // Selection, `B` arms the Blade. Both are IDEMPOTENT — pressing a tool's
  // key twice keeps that tool. `Esc` also returns to Selection (handled in
  // Timeline). While the Blade is armed, clicking a layer splits it at the
  // click point (snapped to the composition-frame grid) instead of
  // selecting/dragging it. Bare-letter chords don't fire in text inputs.
  //
  // `toggleBladeMode` keeps its historical id so users' persisted keybinding
  // overrides survive; it no longer toggles — it selects the Blade.
  //
  // `T` arms the Text tool, Premiere's Type-tool key: a preview click edits
  // the Text layer under the pointer or creates one at the click point
  // (`preview/TextToolOverlay.tsx`). Every tool key is a bare letter because a
  // tool switch is a reflex; the display-mode toggle that used to hold `T` is
  // not one, so it moved to the chord below.
  selectTool:      { defaultKeys: ["A"],                   labelKey: "actions.select_tool" },
  toggleBladeMode: { defaultKeys: ["B"],                   labelKey: "actions.toggle_blade_mode" },
  selectTextTool:  { defaultKeys: ["T"],                   labelKey: "actions.select_text_tool" },
  selectHandTool:  { defaultKeys: ["H"],                   labelKey: "actions.select_hand_tool" },
  toggleLog:       { defaultKeys: ["Mod+`"],               labelKey: "actions.toggle_log" },
  // `Shift+T` flips the app-level `display_mode` (A/B Roll ↔ All Tracks, see
  // `shared/app-settings.ts`). A chord and not a bare letter for the reason
  // `toggleFollowPlayhead` gives: a view toggle is not a reflex, and the bare
  // `T` went to the Text tool. Rebindable through Settings → Keyboard; a user's
  // persisted override is keyed by this id and survives the move.
  toggleDisplayMode: { defaultKeys: ["Shift+T"],           labelKey: "actions.toggle_display_mode" },
  // Whether the timeline pages its view to keep the playhead on screen
  // (`timeline/followPlayhead.ts`). Shift+F rather than a bare letter: the
  // single-key space is reserved for the tools and mark points a user hits
  // hundreds of times a session, and this is a preference they flip when a
  // manual inspection needs the view to hold still.
  toggleFollowPlayhead: { defaultKeys: ["Shift+F"],        labelKey: "actions.toggle_follow_playhead" },
  // Timeline zoom, at the Premiere/FCP7 key positions. One press is one
  // doubling, anchored on the playhead (`timeline/zoom.ts`) — the wheel gesture
  // anchors the cursor, and a key press has no pointer to anchor.
  //
  // Zoom the last focused timeline even when the preview has focus.
  zoomTimelineFit: { defaultKeys: ["Shift+Z", "Mod+0"], labelKey: "actions.zoom_timeline_fit", fireWhenEditing: false },
  zoomTimelineIn:  { defaultKeys: ["=", "Mod+=", "Mod+Shift++", "Mod++"], fireWhenEditing: false, labelKey: "actions.zoom_timeline_in" },
  zoomTimelineOut: { defaultKeys: ["-", "Mod+-"], fireWhenEditing: false, labelKey: "actions.zoom_timeline_out" },
  // The preview's one key: back to Fit, recentred — Resolve's `Z` on its
  // viewer, and the one preview-zoom operation worth a key, since every other
  // scale is a wheel notch away and the readout menu names the rest. Zoom
  // in/out are unbound by default (`appCommands.ts`).
  previewZoomFit:  { defaultKeys: ["Z"],                   labelKey: "actions.preview_zoom_fit" },
  focusNextPanel: {
    defaultKeys: ["Ctrl+Shift+Period"],
    labelKey: "actions.focus_next_panel",
    fireWhenEditing: false,
  },
  focusPreviousPanel: {
    defaultKeys: ["Ctrl+Shift+Comma"],
    labelKey: "actions.focus_previous_panel",
    fireWhenEditing: false,
  },
  toggleMaximizePanel: {
    defaultKeys: ["Backquote"],
    labelKey: "actions.toggle_maximize_panel",
    fireWhenEditing: false,
  },
  // A Group is one clip that holds a timeline of its own (docs/features.md#groups),
  // what other editors call a compound clip; `Mod+G` holds clips together without
  // nesting them, which is a link. Two commands and not one toggle each: their
  // preconditions are not inverses (`timeline/groupEligibility.ts`).
  //
  // `fireWhenEditing: false`: restructuring the timeline is never what a key
  // pressed in the middle of a value means.
  groupSelected:          { defaultKeys: ["Alt+G"],        labelKey: "actions.group_selected", fireWhenEditing: false, scope: CLIPS },
  ungroupSelected:        { defaultKeys: ["Alt+Shift+G"],  labelKey: "actions.ungroup_selected", fireWhenEditing: false, scope: CLIPS },
  linkSelected:           { defaultKeys: ["Mod+G"],        labelKey: "actions.link_selected", fireWhenEditing: false, scope: CLIPS },
  unlinkSelected:         { defaultKeys: ["Mod+Shift+G"],  labelKey: "actions.unlink_selected", fireWhenEditing: false, scope: CLIPS },
  // `docs/features.md#links` — Ctrl/Cmd+L toggles the link on the current
  // selection, Premiere's Link: two or more unlinked layers link, a selection
  // inside one link unlinks it (`timeline/linkEligibility.ts` decides).
  // Handler lives in Timeline.tsx, while the complete selection itself is
  // renderer-global. Surfaced here so the Keyboard Shortcuts panel shows it
  // and the user can rebind.
  toggleLinkSelected:     { defaultKeys: ["Mod+L"],        labelKey: "actions.toggle_link_selected", fireWhenEditing: false, scope: CLIPS },
  // Link override — the held-`Alt` escape as a switch (`linkOverrideStore.ts`).
  toggleLinkOverride:     { defaultKeys: ["Mod+Shift+L"],  labelKey: "actions.toggle_link_override", fireWhenEditing: false, scope: CLIPS },
  // Nudge — one key, two subjects: a keyframe selection moves by frames, and
  // with none armed the same key slips the selected audio's source (ADR 0038). The pair
  // of tiers serves both, because ONE SAMPLE is 0.042 px at the 2000 px/s zoom
  // ceiling — sample precision is unreachable by dragging, so keys and numbers
  // are the entry points, and a single-sample step alone would be unusable for
  // a real ~ms sync fix. Alt+Arrow is free (bare arrows are the playhead seek).
  // Repeatable so holding the key walks; each audio press steps by an INDEX, so
  // 10 000 presses out and back land on the original sample exactly.
  //
  // Timeline-scoped: both subjects move in TIME, and over the picture an arrow
  // would mean moving the layer in the frame. `fireWhenEditing: false` because
  // Option+Arrow moves the caret by a word on macOS.
  nudgeBack:         { defaultKeys: ["Alt+ArrowLeft"],        labelKey: "actions.nudge_back",         hintKey: "hints.nudge_back",         repeatable: true, scope: ["timeline"], fireWhenEditing: false },
  nudgeForward:      { defaultKeys: ["Alt+ArrowRight"],       labelKey: "actions.nudge_forward",      hintKey: "hints.nudge_forward",      repeatable: true, scope: ["timeline"], fireWhenEditing: false },
  nudgeLargeBack:    { defaultKeys: ["Alt+Shift+ArrowLeft"],  labelKey: "actions.nudge_large_back",   hintKey: "hints.nudge_large_back",   repeatable: true, scope: ["timeline"], fireWhenEditing: false },
  nudgeLargeForward: { defaultKeys: ["Alt+Shift+ArrowRight"], labelKey: "actions.nudge_large_forward", hintKey: "hints.nudge_large_forward", repeatable: true, scope: ["timeline"], fireWhenEditing: false },
  // Playhead movement — composition-frame grid. Repeatable so holding
  // the arrow steps continuously.
  seekFrameBack:     { defaultKeys: ["ArrowLeft"],         labelKey: "actions.seek_frame_back",     repeatable: true },
  seekFrameForward:  { defaultKeys: ["ArrowRight"],        labelKey: "actions.seek_frame_forward",  repeatable: true },
  seekSecondBack:    { defaultKeys: ["Shift+ArrowLeft"],   labelKey: "actions.seek_second_back",    repeatable: true },
  seekSecondForward: { defaultKeys: ["Shift+ArrowRight"],  labelKey: "actions.seek_second_forward", repeatable: true },
  // Edit-point navigation (Premiere-style ↑/↓): parks the playhead ON the
  // cut, which displays the incoming clip's first frame; one ← from there
  // shows the outgoing clip's last frame. See docs/data-model.md (boundary
  // semantics).
  seekPrevEdit:      { defaultKeys: ["ArrowUp"],           labelKey: "actions.seek_prev_edit",      repeatable: true },
  seekNextEdit:      { defaultKeys: ["ArrowDown"],         labelKey: "actions.seek_next_edit",      repeatable: true },
  seekStart:         { defaultKeys: ["Home"],              labelKey: "actions.seek_start" },
  seekEnd:           { defaultKeys: ["End"],               labelKey: "actions.seek_end" },
  // Timeline in/out points (`rangeStore.ts`) at the Premiere/Resolve key
  // positions. Bare letters, so they stay dead inside text fields. NOT
  // captureGlobal: unlike Space, `I`/`O` mean nothing to a focused button, so
  // there is no chrome control to win the key back from.
  //
  // Each is IDEMPOTENT — pressing `I` twice at one playhead leaves the same in
  // point — so neither is `repeatable`; holding the key marks nothing new.
  markIn:            { defaultKeys: ["I"],                 labelKey: "actions.mark_in" },
  markOut:           { defaultKeys: ["O"],                 labelKey: "actions.mark_out" },
  // Marker at the playhead, at the key every NLE gives it. Same shape as
  // `markIn`/`markOut` and for the same reasons: bare letter (dead in text
  // fields), not captureGlobal, deliberately UNSCOPED — the preview is where a
  // user watches, so a scoped M would be dead exactly where marking happens.
  // Not `repeatable`: the second press on a marked frame OPENS RENAME rather
  // than stacking a duplicate, so holding the key must not re-fire.
  addMarkerAtPlayhead: { defaultKeys: ["M"],               labelKey: "actions.add_marker_at_playhead" },
  // The user's own tack over a frame they click or a range they drag (ADR
  // 0185): arms the next timeline press (`timeline/TackDragOverlay.tsx`),
  // once. Unscoped like `M` for the same reason, and not
  // repeatable: arming twice is still one press.
  dragNewTack:       { defaultKeys: ["Shift+N"],                 labelKey: "actions.drag_new_tack", hintKey: "hints.drag_new_tack" },
  // Walking the marks, at Premiere's pairing for it. UNSCOPED for the reason
  // `M` is: you step between marks while WATCHING, so a timeline-scoped binding
  // would be dead exactly where the walk is used. WHICH composition gets walked
  // is answered by reading focus at press time (`state/navigation.ts`), never by
  // a registration scope.
  //
  // Repeatable, unlike `M`: neither direction has a second-press meaning to
  // re-arm, and the walk does not wrap, so a held key stops at the end of the
  // list instead of cycling.
  //
  // `fireWhenEditing: false` so that neither key moves the film while you name
  // a marker, whatever chord it is bound to.
  seekPrevMarker:    { defaultKeys: ["Mod+Shift+M"],       labelKey: "actions.seek_prev_marker",    repeatable: true, fireWhenEditing: false },
  seekNextMarker:    { defaultKeys: ["Shift+M"],           labelKey: "actions.seek_next_marker",    repeatable: true, fireWhenEditing: false },
  // Walking the changed ranges (ADR 0169; `agent/rangeWalk.ts`): the ↑/↓ of
  // edit points with Alt, since Alt+←/→ are the nudges. Unscoped and
  // repeatable for the marker walk's reasons above — reviewing is watching —
  // and it does not wrap either. Unlike a review focus, a walk seeks.
  //
  // `fireWhenEditing: false` because a chord otherwise fires in a text field,
  // where Alt+↑/↓ is the platform's own paragraph move.
  seekPrevChangedRange: { defaultKeys: ["Alt+ArrowUp"],    labelKey: "actions.seek_prev_changed_range", repeatable: true, fireWhenEditing: false },
  seekNextChangedRange: { defaultKeys: ["Alt+ArrowDown"],  labelKey: "actions.seek_next_changed_range", repeatable: true, fireWhenEditing: false },
  // Play the focused changed range, or the one under or after the playhead,
  // and pause after it: Space's twin, so `captureGlobal` for Space's reason —
  // a focused button (the panel's range bar) would otherwise take the key.
  // Not repeatable: a held key would restart the play on every repeat.
  playChangedRange:  { defaultKeys: ["Shift+Space"],       labelKey: "actions.play_changed_range",  captureGlobal: true },
  // Confirm the focused range, or take the mark back (ADR 0195): Enter of
  // the Alt family that walks the ranges. A play never confirms, so this and
  // the heading's ring are the only ways. Not in a text field, where
  // Alt+Enter may be the platform's own.
  toggleConfirmChangedRange: { defaultKeys: ["Alt+Enter"], labelKey: "actions.toggle_confirm_changed_range", fireWhenEditing: false },
  clearRange:        { defaultKeys: ["Alt+X"],             labelKey: "actions.clear_range" },
  // Global search palette. A chord, so it fires while a text input is
  // focused (default chord behavior) — expected for a Spotlight-style UI.
  openSearchPalette: { defaultKeys: ["Mod+F"], labelKey: "actions.open_search" },
  // App preferences, at the Mac convention. Catalogued rather than hard-wired
  // into the macOS App menu that projects it, so the chord is rebindable,
  // listed in Settings → Keyboard, and the same on every platform.
  openSettings: { defaultKeys: ["Mod+Comma"], labelKey: "actions.settings" },
  addColorLayer: { defaultKeys: [], labelKey: "actions.add_color_layer", fireWhenEditing: false },
  addTextLayer: { defaultKeys: ["Mod+T"], labelKey: "actions.add_text_layer", fireWhenEditing: false },
  // One action for both directions, so one key takes the user to the agent view and back.
  toggleAgentMode: { defaultKeys: [], labelKey: "actions.toggle_agent_mode", fireWhenEditing: false },
  createCheckpoint: { defaultKeys: [], labelKey: "actions.create_checkpoint", fireWhenEditing: false },
  moveToNewTrack: { defaultKeys: [], labelKey: "actions.move_to_new_track", fireWhenEditing: false, scope: CLIPS },
  toggleMarkersVisible: { defaultKeys: [], labelKey: "actions.toggle_markers_visible" },
  applyDefaultTransition: { defaultKeys: [], labelKey: "actions.apply_default_transition", fireWhenEditing: false },
  fitLayerToFrame: { defaultKeys: [], labelKey: "layer_scale.fit", fireWhenEditing: false },
  fillLayerFrame: { defaultKeys: [], labelKey: "layer_scale.fill", fireWhenEditing: false },
  restoreLayerSize: { defaultKeys: [], labelKey: "layer_scale.original", fireWhenEditing: false },
  editCrop: { defaultKeys: [], labelKey: "crop.edit", fireWhenEditing: false },
  toggleSafeAreaGuides: { defaultKeys: [], labelKey: "actions.toggle_safe_area_guides" },
  togglePreviewGrid: { defaultKeys: [], labelKey: "actions.toggle_preview_grid" },
  togglePreviewSnap: { defaultKeys: [], labelKey: "actions.toggle_preview_snap", scope: PREVIEW },
  centerHorizontally: { defaultKeys: [], labelKey: "actions.center_horizontally", fireWhenEditing: false },
  centerVertically: { defaultKeys: [], labelKey: "actions.center_vertically", fireWhenEditing: false },
  // The two magnets sit side by side in the tool row and on the keyboard.
  toggleTailSnap: { defaultKeys: ["N"], labelKey: "actions.toggle_tail_snap", scope: ["timeline"] },
  toggleTacksShown: { defaultKeys: [], labelKey: "actions.toggle_tacks_shown" },
  toggleChangesShown: { defaultKeys: [], labelKey: "actions.toggle_changes_shown" },
  addTack: { defaultKeys: [], labelKey: "actions.add_tack", fireWhenEditing: false },
  setPlaybackResolutionFull: { defaultKeys: [], labelKey: "actions.playback_resolution_full" },
  setPlaybackResolutionHalf: { defaultKeys: [], labelKey: "actions.playback_resolution_half" },
  setPlaybackResolutionQuarter: { defaultKeys: [], labelKey: "actions.playback_resolution_quarter" },
  cyclePlaybackResolution: { defaultKeys: [], labelKey: "actions.playback_resolution_cycle" },
  previewZoomIn: { defaultKeys: [], labelKey: "actions.preview_zoom_in" },
  previewZoomOut: { defaultKeys: [], labelKey: "actions.preview_zoom_out" },
  toggleMainTrackMagnet: { defaultKeys: ["P"], labelKey: "actions.toggle_main_track_magnet" },
  toggleHoverScrub: { defaultKeys: ["S"], labelKey: "actions.toggle_hover_scrub" },
  // The shuttle every editor has: J and L run back and on, faster with each
  // press, and K stops. The keys win over a focused button for Space's reason.
  shuttleBack: { defaultKeys: ["J"], labelKey: "actions.shuttle_back", captureGlobal: true },
  shuttleStop: { defaultKeys: ["K"], labelKey: "actions.shuttle_stop", captureGlobal: true },
  shuttleForward: { defaultKeys: ["L"], labelKey: "actions.shuttle_forward", captureGlobal: true },
  stopPlayback: { defaultKeys: ["Shift+K"], labelKey: "actions.stop_playback" },
  toggleLoop: { defaultKeys: [], labelKey: "actions.toggle_loop" },
  toggleClipEnabled: { defaultKeys: ["V"], labelKey: "actions.toggle_clip_enabled", scope: CLIPS },
  openSpeed: { defaultKeys: ["Mod+R"], labelKey: "actions.open_speed", fireWhenEditing: false, scope: CLIPS },
  extractAudioSelected: { defaultKeys: ["Mod+Shift+S"], labelKey: "actions.extract_audio", fireWhenEditing: false },
  mirrorSelected: { defaultKeys: [], labelKey: "actions.mirror", fireWhenEditing: false, scope: CLIPS },
  rotateSelected: { defaultKeys: [], labelKey: "actions.rotate", fireWhenEditing: false, scope: CLIPS },
  freezeAtPlayhead: { defaultKeys: [], labelKey: "actions.freeze", fireWhenEditing: false, scope: CLIPS },
  reverseSelected: { defaultKeys: [], labelKey: "actions.reverse", fireWhenEditing: false, scope: CLIPS },
  selectBeforePlayhead: { defaultKeys: ["["], labelKey: "actions.select_before_playhead", fireWhenEditing: false, scope: CLIPS },
  selectAfterPlayhead: { defaultKeys: ["]"], labelKey: "actions.select_after_playhead", fireWhenEditing: false, scope: CLIPS },
  toggleKeyframeRows: { defaultKeys: ["Alt+K"], labelKey: "actions.toggle_keyframe_rows", fireWhenEditing: false },
  seekPrevKeyframe: { defaultKeys: ["Alt+J"], labelKey: "actions.seek_prev_keyframe", repeatable: true, fireWhenEditing: false },
  seekNextKeyframe: { defaultKeys: ["Alt+L"], labelKey: "actions.seek_next_keyframe", repeatable: true, fireWhenEditing: false },
  focusClaude: { defaultKeys: ["Mod+K"], labelKey: "actions.focus_claude" },
  stopRecording: { defaultKeys: ["Mod+Alt+R"], labelKey: "keybindings.stop_recording", system: true },
};

export const ACTION_IDS = Object.keys(ACTION_DEFS) as ActionId[];

/// The actions whose keys also work while the Performance Monitor has focus:
/// playback and playhead jumps, so one can watch the numbers and still run the
/// film. Nothing that edits, closes or opens reaches a window the user cannot
/// see from there.
export const MONITOR_ACTION_IDS: ReadonlySet<ActionId> = new Set<ActionId>([
  "togglePlay",
  "seekFrameBack", "seekFrameForward", "seekSecondBack", "seekSecondForward",
  "seekPrevEdit", "seekNextEdit", "seekPrevMarker", "seekNextMarker",
  "seekPrevChangedRange", "seekNextChangedRange", "playChangedRange",
  "seekStart", "seekEnd", "shuttleBack", "shuttleStop", "shuttleForward", "stopPlayback",
]);
