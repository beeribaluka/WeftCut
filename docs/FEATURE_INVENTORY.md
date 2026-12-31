# Feature inventory

What Blink Editor could do before the workspace redesign (commit `8345423`,
branch `glass-design`, the installer of 27 December 2026), where each thing was,
where it is now, and what checks it. The machine-read half is
`apps/desktop/src/renderer/featureBaseline.fixture.json` (commands, menu rows,
panels, settings, themes, effects) and
`apps/desktop/e2e/personal/fixtures/mcp-tools-baseline.json` (every MCP tool with
its arguments); `featureBaseline.test.ts` and `e2e/personal/mcp-compat.spec.ts`
fail if one of them disappears.

## Baseline

Run on the unmodified commit, in a Linux container with 4 cores, no GPU and a
software renderer, on 31 December 2026:

| Check | Result |
|---|---|
| Unit tests (Vitest) | 14,913 passed, 24 skipped, 0 failed |
| Personal end-to-end tests (Playwright on the built app) | 14 of 14 passed |
| Not run | Real Windows hardware, a microphone, a signed-in Claude account |

## Editing with Claude

| Feature | Before | Now | Checked by |
|---|---|---|---|
| Chat with Claude through the local Claude Code | Purple header button, column on the side | Claude button in the title bar, same column; the Claude layout opens it | `chat.spec.ts` |
| Model and effort choice | Chat panel | Unchanged | `chat.spec.ts` |
| Live pointer over what Claude is changing | Timeline and player | Unchanged | `chat.spec.ts` |
| Undo a whole request as one step, stop | Chat panel | Unchanged | `chat.spec.ts` |
| Dictation, voice conversation | Chat panel | Unchanged | `voice.spec.ts` |
| Install and sign-in help | Chat panel | Unchanged | `chat.spec.ts` |
| Agent mode, tacks, reviewed changes, walkthrough, companion page | View menu, timeline | View menu inside the app menu, timeline | Vitest `src/renderer/agent` |

## Picture, sound and text

| Feature | Before | Now | Checked by |
|---|---|---|---|
| Media pool: import by button, folder, drop; bins, search, filter, sort, three layouts, relink, proxies | Media tab | Media tab | Vitest `src/renderer/panels` |
| Sound: import, mixer with roles, solo, mute, meters | Audio tab | Audio tab | Vitest, `round-fixes.spec.ts` |
| Text styles, motifs, color layer | Text tab | Text tab | `design-layout.spec.ts` |
| Transitions: cross dissolve, wipe, slide | Transitions tab, right click on a cut | Unchanged | Vitest `transitions` |
| Effects of the selected clip, masks (rectangle, ellipse, linear), chroma key, denoise | Effects tab | Effects tab | Vitest `effects` |
| Captions: transcription, SRT in and out, styles, fonts, entrance animations, word highlight, correction | Captions tab | Captions tab | `v1-captions`, `caption-looks`, `v1-text-animation` |
| Clip properties in tabs: video, sound, speed, animation, adjust; position sliders | Details panel | Unchanged | `round-fixes.spec.ts` |
| Freeze, reverse, mirror, rotate, crop, extract sound, cut to beat, copy attributes, speed | Toolbar when a clip is selected | Same place, icons with names on hover; named in the full tool list | `v1-editing-tools`, `design-layout` |
| Volume line, sound fades, video fades on the clip | Timeline | Unchanged | `design-layout`, `round-fixes` |
| Main track magnet, snapping, linkage, markers, recording | Second toolbar row | Right end of the one toolbar row (markers on the left) | `design-layout.spec.ts` |
| Taller and shorter rows, zoom slider, fit, back to the playhead | Second toolbar row | Right end of the toolbar row | `round-fixes.spec.ts` |
| Keyframe button | Second toolbar row | Left side of the toolbar row | `design-layout.spec.ts` |
| Preview quality, canvas ratio, magnify with a map, full screen | Own row under the player | Right end of the player's row | `round-fixes.spec.ts`, `workspace.spec.ts` |
| Grid, safe areas, snapping on the canvas | View menu | View menu and the player's own menu | Vitest |
| Export dialog with presets, progress, cancel | Export button | Export button | `v1-export-dialog.spec.ts` |
| Hebrew interface and right-to-left text in preview and export | Everywhere | Unchanged | `v1-hebrew-text`, `v1-hebrew-shots` |

## Window and project

| Feature | Before | Now | Checked by |
|---|---|---|---|
| File, Edit, View, Insert, Help | Menu bar | Submenus of the one app menu, title bar left | `workspace.spec.ts` |
| Search and commands | Search box in the header | Magnifier icon in the title bar, same key | `workspace.spec.ts` |
| Undo, redo | Header | Title bar and toolbar | `workspace.spec.ts` |
| Reset layout | Header button | Layout menu, title bar right | `round-fixes.spec.ts` |
| Named workspaces: save, rename, delete | View menu | View menu, and listed in the Layout menu | Vitest `workspace` |
| Light and dark switch | Header icon | App menu, color theme list with every theme | `design-layout.spec.ts` |
| Language | Header button | App menu, Language | Vitest |
| Settings | Header icon | Title bar icon | `v1-hebrew-shots.spec.ts` |
| New project, open, recent list, remove from the list | Start screen, three rows | Home screen grid: cover, length, last change, search, sort, rename, duplicate, backups, recycle bin | `workspace.spec.ts`, `StartupScreen.test.tsx` |
| Project packs, portability check, trust, save as | File menu | Unchanged | Vitest |


## Commands and keys

Every command, with the keys it had. Default keys that changed since are listed in
`docs/GAP_MAP.md`; a key the user set keeps working.

| Command | Menu | Keys at baseline |
|---|---|---|
| Save (`save`) | File | Mod+S |
| Save as… (`saveAs`) | File | Mod+Shift+S |
| Save and Close (`closeProject`) | File | Mod+W |
| Undo (`undo`) | Edit | Mod+Z |
| Redo (`redo`) | Edit | Mod+Shift+Z |
| Play / pause (`togglePlay`) |  | Space |
| Select all clips (`selectAll`) |  | Mod+A |
| Deselect all (`deselectAll`) |  | Mod+Shift+A |
| Delete selected clip (`deleteSelected`) | Edit | Delete, Backspace |
| Ripple delete (`rippleDeleteSelected`) | Edit | Shift+Delete, Shift+Backspace |
| Copy selected clip (`copySelected`) |  | Mod+C |
| Paste clip at playhead (`pasteAtPlayhead`) |  | Mod+V |
| Split at playhead (`splitAtPlayhead`) | Edit | Mod+B |
| Delete start to playhead (`deleteStartToPlayhead`) | Edit | Q |
| Delete end from playhead (`deleteEndFromPlayhead`) | Edit | W |
| Import media… (`importMedia`) | File | Mod+I |
| Export… (`export`) | File | Mod+E |
| Selection tool (`selectTool`) | Edit | V |
| Blade tool (`toggleBladeMode`) | Edit | C |
| Text tool (`selectTextTool`) | Edit | T |
| Hand tool (`selectHandTool`) | Edit | H |
| Toggle activity log (`toggleLog`) |  | Mod+` |
| Toggle A/B Roll / All Tracks (`toggleDisplayMode`) |  | Shift+T |
| Toggle timeline auto-scroll (`toggleFollowPlayhead`) |  | Shift+F |
| Fit timeline to window (`zoomTimelineFit`) |  | Mod+0 |
| Zoom timeline in (`zoomTimelineIn`) |  | =, Mod+=, Mod+Shift++, Mod++ |
| Zoom timeline out (`zoomTimelineOut`) |  | -, Mod+- |
| Fit preview to window (`previewZoomFit`) |  | Z |
| Focus next Panel (`focusNextPanel`) |  | Ctrl+Shift+Period |
| Focus previous Panel (`focusPreviousPanel`) |  | Ctrl+Shift+Comma |
| Maximize / restore Panel (`toggleMaximizePanel`) |  | Backquote |
| Group selected clips (`groupSelected`) | Edit | Mod+G |
| Ungroup (`ungroupSelected`) | Edit | Mod+Shift+G |
| Link / Unlink selected clips (`toggleLinkSelected`) |  | Mod+L |
| Toggle link override (`toggleLinkOverride`) |  | Alt+Shift+G |
| Nudge earlier (`nudgeBack`) |  | Alt+ArrowLeft |
| Nudge later (`nudgeForward`) |  | Alt+ArrowRight |
| Nudge earlier (large) (`nudgeLargeBack`) |  | Alt+Shift+ArrowLeft |
| Nudge later (large) (`nudgeLargeForward`) |  | Alt+Shift+ArrowRight |
| Step back one frame (`seekFrameBack`) |  | ArrowLeft |
| Step forward one frame (`seekFrameForward`) |  | ArrowRight |
| Step back one second (`seekSecondBack`) |  | Shift+ArrowLeft |
| Step forward one second (`seekSecondForward`) |  | Shift+ArrowRight |
| Go to previous edit point (`seekPrevEdit`) |  | ArrowUp |
| Go to next edit point (`seekNextEdit`) |  | ArrowDown |
| Go to start (`seekStart`) |  | Home |
| Go to end (`seekEnd`) |  | End |
| Mark in point (`markIn`) |  | I |
| Mark out point (`markOut`) |  | O |
| Add marker at playhead (`addMarkerAtPlayhead`) |  | M |
| New tack on the timeline (`dragNewTack`) |  | N |
| Go to previous marker (`seekPrevMarker`) |  | Mod+Shift+M |
| Go to next marker (`seekNextMarker`) |  | Shift+M |
| Go to previous changed range (`seekPrevChangedRange`) |  | Alt+ArrowUp |
| Go to next changed range (`seekNextChangedRange`) |  | Alt+ArrowDown |
| Play changed range (`playChangedRange`) |  | Shift+Space |
| Confirm or unconfirm changed range (`toggleConfirmChangedRange`) |  | Alt+Enter |
| Clear in/out points (`clearRange`) |  | Alt+X |
| Search everything… (`openSearchPalette`) |  | Mod+K |
| Settings… (`openSettings`) | File | Mod+Comma |
| Color clip (`addColorLayer`) | Insert |  |
| Text (`addTextLayer`) | Insert |  |
| Switch between editor and Agent Mode (`toggleAgentMode`) |  |  |
| Create Checkpoint… (`createCheckpoint`) | Edit |  |
| Move to a new track (`moveToNewTrack`) | Edit |  |
| Toggle timeline markers (`toggleMarkersVisible`) |  |  |
| Apply default transition (crossfade) (`applyDefaultTransition`) |  |  |
| Fit to frame (`fitLayerToFrame`) |  |  |
| Fill frame (`fillLayerFrame`) |  |  |
| Restore original size (`restoreLayerSize`) |  |  |
| Crop in preview (`editCrop`) |  |  |
| Toggle safe-area guides (`toggleSafeAreaGuides`) |  |  |
| Toggle grid (`togglePreviewGrid`) |  |  |
| Toggle canvas snapping (`togglePreviewSnap`) |  |  |
| Center horizontally (`centerHorizontally`) |  |  |
| Center vertically (`centerVertically`) |  |  |
| Toggle clip snapping (`toggleTailSnap`) |  |  |
| Toggle tacks (`toggleTacksShown`) |  |  |
| Toggle changes (`toggleChangesShown`) |  |  |
| New tack… (`addTack`) |  |  |
| Playback resolution: Full (`setPlaybackResolutionFull`) |  |  |
| Playback resolution: 1/2 (`setPlaybackResolutionHalf`) |  |  |
| Playback resolution: 1/4 (`setPlaybackResolutionQuarter`) |  |  |
| Cycle playback resolution (`cyclePlaybackResolution`) |  |  |
| Zoom in preview (`previewZoomIn`) |  |  |
| Zoom out preview (`previewZoomOut`) |  |  |
| Stop recording (`stopRecording`) |  | Mod+Alt+R |
| Open group (`openGroup`) | Edit | |
| Add to Group (`addToGroup`) | Edit | |
| Move to timeline (`moveToComposition`) | Edit | |
| Transcribe selected clip (`autoCaptionSelected`) | Edit | |
| Detect pauses in selected clip… (`detectPausesSelected`) | Edit | |
| Describe selected clip content (`describeSelected`) | Edit | |
| Review shots… (`reviewShots`) |  | |
| Motifs… (`openMotifPicker`) | Insert | |
| Open Agent Panel (`openAgentPanel`) |  | |
| Voiceover… (`openVoiceoverDialog`) | Edit | |
| Record… (`record`) | File | |
| Check portability… (`checkPortability`) | File | |
| Trust this project… (`projectTrust`) | File | |
| Pack project… (`packProject`) | File | |
| Open project… (`openProject`) | File | |
| Reset crop (`resetCrop`) |  | |

## Panels

`media`, `text`, `transitions`, `filters`, `preview`, `timeline`, `quick-actions`, `attribute`, `chat`, `caption`, `marker`, `role-mixer`, `effect`, `playhead`, `agent`, `history`, `shots`.

## Settings

`export_presets`, `default_export_preset_id`, `export_auto_overwrite`, `auto_install_updates_on_quit`, `layout_theme`, `color_theme`, `design_generation`, `resource_policy`, `resource_allocation`, `performance`, `performance_budget`, `performance_policy`, `performance_automatic_budget`, `performance_test_profile`, `performance_test_compatible`, `performance_calibration`, `performance_calibration_tier`, `pause_presets`, `display_mode`, `delta_window_us`, `tail_snap_enabled`, `gapless_timeline`, `tail_snap_strength_px`, `preview_snap_enabled`, `preview_snap_strength_px`, `preview_grid`, `recording`, `prebake_motifs`, `preview_effects_enabled`, `decode_engine`, `playback_resolution`, `build_quick_proxies_on_import`, `media_pool_layout`, `timeline_wheel_axis`, `timeline_follow_playhead`, `auto_delete_empty_tracks`, `markers_visible`, `safe_area_guides_visible`, `data_root`, `language`, `default_text_font`.

Settings pages: general, performance, project, keyboard, transcription, video understanding, voiceover, recording, agent.

## Color themes

`glass`, `glass-dark`, `classic`, `cream`, `modern`, `tech`, `soft`, `nature`, `dark`.

## MCP tools

112 tools, all kept with their arguments:

`analyze_audio`, `analyze_rhythm`, `detect_pauses`, `analyze_clip`, `compare_frames`, `import_media`, `extract_clip_audio`, `transcribe_clip`, `synthesize_speech`, `list_voices`, `describe_clip`, `set_position`, `translate_position`, `add_track`, `delete_track`, `rename_track`, `move_track`, `set_track_flags`, `paste_layers`, `frame_layers`, `paste_attributes`, `rename_layer`, `set_layer_flags`, `update_layer_params`, `move_layers`, `shift_layers`, `restack_layer`, `retime_layers`, `trim_layer`, `delete_layers`, `create_link`, `delete_link`, `update_link`, `create_group`, `add_group_members`, `move_layers_to_composition`, `ungroup_layer`, `rename_composition`, `delete_composition`, `add_effect`, `update_effect`, `move_effect`, `delete_effect`, `add_transition`, `update_transition`, `delete_transition`, `update_composition`, `set_project_settings`, `update_marker`, `delete_marker`, `set_marker_anchor`, `delete_media`, `undo`, `jump_to`, `redo`, `restyle_to_taste`, `merge_captions`, `set_caption_highlight`, `set_caption_look`, `set_role_gain`, `set_role_flags`, `add_layers`, `cut_to_beat`, `apply_transcripts`, `correct_caption_text`, `split_layer`, `add_marker`, `set_keyframe`, `get_param_track`, `delete_keyframe`, `update_keyframe`, `set_param_track`, `create_checkpoint`, `export_captions`, `restore_checkpoint`, `end_agent_session`, `begin_agent_session`, `check_composition`, `create_tacks`, `update_tack`, `reply_tack`, `delete_tacks`, `apply_subtitles`, `auto_split_by_shot`, `freeze_frame`, `reverse_clip`, `detach_audio`, `save_clip_audio`, `remove_pauses`, `read_project`, `open_project`, `create_project`, `open_side_preview`, `show_walkthrough`, `list_motifs`, `create_motif`, `read_motif`, `update_motif_files`, `preview_motif`, `install_motif`, `export_motif`, `delete_motif`, `list_export_presets`, `create_export_preset`, `update_export_preset`, `delete_export_preset`, `get_export_options`, `start_export`, `render_frames`, `get_export_status`, `retry_export`, `cancel_export`.

## Added since the baseline

MCP tools: `apply_effect_set`, `normalize_loudness`, `duck_music`. `frame_layers`
also aligns to an edge or a centre line, and `update_layer_params` takes
`blend_mode`. Every tool above keeps its name and arguments.
