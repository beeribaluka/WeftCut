# Gap map

Sections 5 to 11 of the workspace specification against the editor. *Before* is
the baseline (`8345423`); *Now* is updated as phases land. "Missing" things are
hidden in the interface, never shown as empty tiles.

| Mark | Meaning |
|---|---|
| ✅ | Works, and a test or a run shows it |
| 🟡 | Partly there; the note says what is not |
| ❌ | Missing |
| ⛔ | Not feasible or out of scope; the note says why |

## Where things sit

The layout follows how the common desktop short-video editors are arranged, from
public tutorials and the owner's photos. Only places and workflow are matched.
Icons, colors, wording and assets are this project's own.

- Title bar: app menu, undo and redo, save state; project name in the middle; layouts, shortcuts, search, settings, Claude, Export.
- Assets top left with one row of section tabs; player in the middle; inspector on the right; timeline across the bottom.
- Player: name and menu above; one row below with the clock on the left, play in the middle, quality, magnify, ratio and full screen on the right.
- Timeline: one row of icons; editing on the left, view and switches on the right.

## 5 Workspace

| Item | Before | Now | Note |
|---|---|---|---|
| Home: new, open, recents | 🟡 | ✅ | Grid with cover, length, change date, search, sort |
| Home: rename, duplicate, delete with a question, recover autosave | ❌ | ✅ | Delete moves the folder to the recycle bin |
| Title bar with editable name and save state | ❌ | ✅ | |
| Layout presets and reset | 🟡 | ✅ | Default, vertical video, timeline focus, captions, Claude |
| Draggable dividers, minimum sizes, layout kept between launches | ✅ | ✅ | |
| Claude beside the inspector, never over the timeline or player | ✅ | ✅ | |

## 6 Assets

| Item | Before | Now | Note |
|---|---|---|---|
| Media: import, bins, sort, filter, relink, proxies, reveal | ✅ | ✅ | |
| Media: source In and Out before inserting | ❌ | ❌ | Phase 4 |
| Media: gradient item, unused filter | ❌ | ❌ | Phase 4 |
| Audio: waveforms, voice-over, beat detection, extracted audio | ✅ | ✅ | |
| Audio: own folders as categories | ❌ | ❌ | Phase 4 |
| Text: 16 styles, 10 title templates, own fonts, own presets | 🟡 | 🟡 | Styles and fonts exist; phase 4 |
| Stickers and shapes | ❌ | ❌ | Phase 6 |
| Effects library | 🟡 | 🟡 | Blur, sharpen, masks, key, color; phase 6 |
| Transitions | 🟡 | 🟡 | Cross dissolve, wipe, slide; phase 6 |
| Captions: automatic, SRT, styles, word highlight, correction | ✅ | ✅ | |
| Captions: find and replace, split, merge from the list | 🟡 | 🟡 | Phase 4 |
| Filters, `.cube` LUT | ❌ | ❌ | Phase 6 |
| Adjustment layers | ❌ | ❌ | Phase 6 |
| Templates | ❌ | ❌ | Phase 6 |

## 7 Player

| Item | Before | Now | Note |
|---|---|---|---|
| Play, frame step, In and Out, editable timecode, full screen, quality | ✅ | ✅ | |
| J K L, loop | ❌ | ✅ | Loop runs between In and Out when they are marked |
| Preview quality auto | ❌ | ✅ | Steps down after a play that fell behind |
| Rulers | ❌ | ❌ | The grid covers most of it |
| Zoom, pan, map | ✅ | ✅ | Slider added |
| Ratios | 🟡 | ✅ | 9:16, 16:9, 1:1, 4:5, 3:4, 21:9 and a size of one's own; one undo step, clips move with the frame |
| On-canvas select, move, scale, rotate, crop, mask handles, text in place | ✅ | ✅ | |
| Snapping, grid, safe areas | ✅ | ✅ | |
| Save the frame as PNG | ❌ | ✅ | Player menu |

## 8 Timeline

| Item | Before | Now | Note |
|---|---|---|---|
| Toolbar | 🟡 | ✅ | Hover preview, beats |
| Snap to playhead, cuts, markers, beats | 🟡 | ✅ | Markers and beats added |
| Right-click menus: clip, gap, track, ruler | 🟡 | ✅ | |
| Every edit one undo step | 🟡 | ✅ | A cut through several clips and a new frame shape were not |
| Track lock, hide, mute, solo, rename, resize, reorder | ✅ | ✅ | |
| Trim, ripple trim, group, link, extract, marquee, duplicate, paste attributes | ✅ | ✅ | |
| Roll, slip, slide, compound clip | 🟡 | 🟡 | Groups act as compound clips |
| Name, length, badges, disable by key | 🟡 | ✅ | Speed, backward, effects, keyframes, off |
| New media fills the frame | ❌ | ✅ | Fitted and centred; a set size or position wins |

## 9 Inspector

| Item | Before | Now | Note |
|---|---|---|---|
| Position, scale, rotation, anchor, opacity, crop, mirror, keyframes | ✅ | ✅ | |
| Reset, edge and centre buttons, fit, fill | 🟡 | ✅ | |
| Blend modes | ❌ | ✅ | Normal and seven more; the same in preview and export |
| Background: blur, color, gradient, one for all clips | ❌ | ✅ | An image as background is a clip on a lower track |
| Project background color | ❌ | ✅ | In the project details |
| Masks | 🟡 | ✅ | Rectangle, circle, linear, band, star, heart; a free-drawn shape is not there |
| Color: brightness, contrast, gamma, highlights, saturation, temperature, tint, sharpness | ✅ | ✅ | |
| Color: exposure, shadows, whites, blacks, vibrance, clarity, fade, vignette, grain, HSL, curves, wheels, saved looks | ❌ | ✅ | `.cube` files are phase 6 |
| Audio: volume, fades, denoise, pan | ✅ | ✅ | |
| Audio: even loudness, clearer voice, equalizer, pitch, side, echo, lower under speech | ❌ | ✅ | |
| Speed 0.1 to 10 times, keep pitch | ✅ | ✅ | |
| Text: two colors, glow, background with padding and radius, curve | ❌ | ✅ | |
| Text: entrance and exit by line, word or letter | 🟡 | ✅ | Vowel points stay with their letter; joined scripts move by the word |
| Clip animations in, out, along the clip | ❌ | ✅ | |
| Several clips: shared values, "mixed" where they differ | ❌ | ✅ | Position, scale, rotation, opacity, volume |
| Nothing selected: project details | 🟡 | ✅ | |
| Automatic background removal | ❌ | ⛔ | No free local model was measured on the target laptop |
| Stabilization | ❌ | ❌ | Not built |
| Speed curves | ⛔ | ⛔ | Out of scope by request |

## 10 Claude

| Item | Before | Now | Note |
|---|---|---|---|
| Chat, model, effort, live pointer, undo as one step | ✅ | ✅ | |
| Context chips, suggested actions by selection | 🟡 | 🟡 | Phase 5 |
| Compare before and after | ❌ | ❌ | Phase 5 |

## 11 Export, settings, shortcuts

| Item | Before | Now | Note |
|---|---|---|---|
| Export dialog, presets, H.264 and more, hardware encoding, progress | ✅ | ✅ | |
| Cover frame, GIF, sound only | 🟡 | 🟡 | Phase 7 |
| Default keys of the specification | 🟡 | ✅ | They work with the Hebrew keyboard layout on; the earlier keys are one preset away |
