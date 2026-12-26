# Version 1 progress

Upstream base: WeftCut/WeftCut `main` at `721c030be408b0872a3a80ebe18b75b5c2122a83` (v0.9.3, 2026-12-25).

## Phase status
| Phase | Status |
| --- | --- |
| 0 Build foundation | VERIFIED |
| 1 Editing tools | Built and tested in the app on Linux; Windows installer built |
| 2 Hebrew, text, captions | Built and tested on Linux; Windows installer built |
| 3 Prompt-based editing | 7 scenarios PASS, captions PARTIAL (no transcription in app); installer: run 51785811263 |
| 4 Hardening | Built and tested on Linux; final installer built |

## Decisions
- Work on phase branches. The existing `electron-ci.yml` runs on pushes and PRs to `main`, so anything committed to `main` uses `[skip ci]`.
- Installer workflow: `.github/workflows/personal-windows-installer.yml`, manual dispatch only, Windows x64.

## Evidence (unmodified app, Linux dev container, Node 24.20.0, Rust 1.98.1)
- `npm run typecheck`: pass.
- `npm test`: 14746 passed, 11 skipped, 1 failed, 2 files not run because `out/cli/weftcut` was not built yet.
- After `npm run build:cli`, `vitest run src/cli`: 53 passed.
- The one failure (`export-decode-native.integration.test.ts`, `colorRange` undefined) happens with the container's system FFmpeg 6.1 headers; the project pins FFmpeg 8.1. To confirm on the Windows runner.

## Phase 0 gate
- Run https://github.com/beeribaluka/WeftCut/actions/runs/51759777922 (2026-12-25): typecheck, lint, unit tests, build-script tests, packaging and packaged-CLI check all passed on `windows-latest`; artifact `installer-windows-x64` (260 MB) uploaded.
- The Linux-only `colorRange` failure above did not reproduce on Windows, so it was the container's FFmpeg 6.1.
- `electron-ci.yml` and `mutation.yml` are disabled in the fork's Actions settings (they are multi-OS).

## Phase 1 features (branch `phase-1-editing`)
| Feature | UI | MCP | Status |
| --- | --- | --- | --- |
| 1.1 Freeze frame | Clip tools | `freeze_frame` | VERIFIED on Linux |
| 1.2 Reverse, sound reversed or muted | Clip tools | `reverse_clip` | VERIFIED on Linux |
| 1.3 Image crop/mirror, Fit/Fill/Center/Rotate/Reset | Properties | `frame_layers`, `update_layer_params` | VERIFIED for mirror and crop; Fit/Fill/Center/Rotate by unit test only |
| 1.4 Extract audio, save WAV/MP3 | Clip tools | `detach_audio`, `save_clip_audio` | PARTIAL: MCP and file checked; audio not listened to |
| 1.5 Paste attributes | Copy attributes | `paste_attributes` | VERIFIED on Linux |
| 1.6 Rectangle/ellipse/linear masks | Clip tools, on-canvas handles | `add_effect`, `update_effect` | VERIFIED for rectangle export and ellipse handles; linear and feather not inspected |

Evidence: `apps/desktop/e2e/personal/v1-editing-tools.spec.ts` drives the built app (xvfb, software GL): edits over MCP and by clicking,
reads pixels from the preview composite and from the exported MP4, saves, relaunches, reopens and undoes. It passed on 2026-12-25.
It ran without the native decode addon (the addon built against the container's system FFmpeg crashes under Electron), so preview used WebCodecs.
It found two bugs, both fixed: paste attributes failed inside the actor (`structuredClone` of an immer draft), and the mask shader
did not compile under WebGL (a variable named `step`), which blacked out the masked layer.

## Phase 2 features (branch `phase-2-hebrew`)
| Feature | Status |
| --- | --- |
| 2.1 Hebrew interface, right-to-left layout, left-to-right timeline | VERIFIED on Linux (screenshots) |
| 2.2 Right-to-left titles, captions, Motifs | VERIFIED on Linux for the four test strings and nikud, preview and export frames |
| 2.3 Entrance/exit panel, Pop, Scale In, Blur In, word by word, duration and easing (schema v10) | VERIFIED on Linux: panel, MCP, preview and export frames; reopen covered by unit tests only |
| 2.4 Hebrew transcription model (optional download, ivrit.ai, Apache-2.0) | VERIFIED: model file checksum, format and Hebrew output on a Windows runner (run 51779808903); the in-app download and transcribe flow is UNTESTED |
| 2.5 Word highlighting, box, background, words per line, height, SRT | VERIFIED on Linux (preview and export frames, SRT file read back); the Save dialog button itself is not clicked by a test |

Evidence: `apps/desktop/e2e/personal/` (run with `npx playwright test -c playwright.personal.config.ts`).

Model check (branch `model-check`, not for merging): pinned `ggml-model.bin` is 1,624,555,275 bytes, SHA-256 `c8090411113357097bfafc2b8e228ec1639fa7f5fe4ecb5d054ac0ccef8641b1`;
on a 4-thread Windows runner a 24 s FLEURS recording took 34 s including model load and matched the reference text.

## Phase 3 features (branch `phase-3-prompts`)
| Feature | Status |
| --- | --- |
| 3.1 Eight requests over real MCP calls | 7 PASS, captions PARTIAL: see `docs/v1/phase-3-gate.md` |
| 3.2 New tools | `set_caption_highlight`, `cut_to_beat` |
| 3.3 Agent edits reviewable, revertible as one unit | VERIFIED: the session checkpoint restores the project |
| 3.4 State the assumption, read back before claiming success | Written in the server instructions and skill; a model's behaviour is UNTESTED |
| 3.5 "Cut to beat" button (beat interval, sensitivity) | VERIFIED by unit tests and MCP; the button itself is not clicked by a test |
| 3.6 Hebrew guide | `docs/he/agent-editing.md`; the Windows connection steps are UNTESTED |

The scenario run found that Cut to beat could leave the first clip 0.5 s long when the analysis missed the first beat; fixed
(the grid is carried back to the start, and no piece is shorter than half the asked interval unless the source is).

## Phase 4 (branch `phase-4-hardening`)
| Item | Status |
| --- | --- |
| Export sizes 1080x1920, 1080x1080, 1920x1080 and custom, fit or fill | VERIFIED on Linux from the exported files; the dialog controls by component tests and typecheck only |
| 24/30/60 fps and custom rate and bitrate | VERIFIED on Linux. A rate above the canvas repeats video frames; the dialog says so |
| 1080x1920 and 1080x1080 canvas presets | VERIFIED by component test |
| 4K proxy recommendation in the media pool | VERIFIED by component test; not seen with a real 4K file in the app |
| 20 s sample project (video, image, masks, keyframes, colour, music, Hebrew titles, captions) | VERIFIED: `e2e/personal/v1-sample-project.spec.ts` |
| Duration, size, rate, frames, Hebrew text | 600 frames, 20.000 s; frames inspected |
| Audio sync | flash at 17.000 s, beep at 17.005 s |
| Save, close, reopen, undo/redo, cancelled export | VERIFIED |
| 1080p30 with 3 video, 2 text layers and colour on the i5 laptop | UNVERIFIED |

Behaviour changed from upstream: export now accepts a frame rate above the canvas rate (upstream refused it) and an
exact output size; the tests that asserted the refusals were updated, and `CanvasSection` tests use another
off-list size.

## Redesign (branch `design-classic`)
- Classic layout: library tabs, player, details, full-width timeline with one toolbar row. Workspace layout version 2 resets a saved layout once.
- Six color themes plus the original dark one, in Settings; classic is the default. Frank Ruhl Libre is bundled (OFL-1.1).
- Main track magnet (`gapless_timeline`, on by default): user edits leave no gaps on the A roll. New sound tracks sit under the picture.
- Checked on Linux: `e2e/personal/` 9 of 9 pass, `npm run typecheck` pass, unit tests pass except the known container FFmpeg failure. Not tried on the laptop.
- Missing compared with the mockup: stickers and filters tabs, AI generation, preview on hover, share button, media sub-menu. Dragging a clip between two adjacent clips does not reorder them.

## Chat and caption looks (branch `chat-and-captions`)
- "Claude chat" tab beside the details panel; the toolbar AI button opens it. Each message is a `claude -p` run of the user's own installed Claude Code, signed in with their subscription; API key variables are removed. The model gets the editor's MCP tools and the CLI's tool search only. Project switching and work sessions are blocked. Undo/redo per answer.
- Captions panel: ready styles, fonts on separate Hebrew and English buttons, entrances, a transcribe button and a one-press download of the Hebrew model. 37 title families are bundled for Text layers (not for Motifs). New MCP tool `set_caption_look`. Workspace layout version 3 resets a saved layout once.
- Checked on Linux: unit tests pass except the known container FFmpeg failure, `tsc`, lint, `e2e/personal/chat.spec.ts` (real CLI 2.1.358, scripted model) and `caption-looks.spec.ts` (preview and export frames compared by eye). Not checked: a signed-in Claude answering, Windows, the user's laptop.
- The personal workflow also downloads the pinned Hebrew model and checks its SHA-256.
- Shown name is now Blink Editor (installer, shortcuts, window, in-app, icon). Executable, `appId`, profile folder (`WeftCut`), file types, CLI and MCP server names are unchanged, so an install over the old one keeps settings and agent connections. The launch screens show the still icon; the old animated mark and its generator were removed. LICENSE and upstream copyright unchanged; About says it is built on WeftCut.

## Updates
- `UPSTREAM_UPDATES_ENABLED = false` (`src/main/updates.ts`): the personal build never offers upstream releases (the constant lives in `src/shared/updates.ts`; its Settings switch is hidden).

## Known issues
- Reverse renders only the stretch the clip plays plus 1 s each side; a reversed clip cannot be trimmed further than that.
- Reverse drops an alpha channel.
- Whisper often gives Hebrew words the same start time; highlighting shares such an instant between the words by length.
- Catalog byte budget of the MCP description test raised by 1,500 B for the new fields and `set_caption_highlight`.
- Project schema is now v10. Merging upstream later needs care if upstream also adds a v9 or v10.
- Run 51773193720 (phase-1-editing) failed the upstream check `the snapshot has not drifted far from the directory`; fixed by keeping our specs in `e2e/personal`.

## Next action
Stop here. Wait for the test on the laptop.

Version 1 installer: run https://github.com/beeribaluka/WeftCut/actions/runs/51789174782 (commit aa13d9e).

Phase 1 installer: run https://github.com/beeribaluka/WeftCut/actions/runs/51777715698 (commit a51f531), all steps passed.
Phase 2 installer: run https://github.com/beeribaluka/WeftCut/actions/runs/51782709415 (commit 35549dd), all steps passed.
