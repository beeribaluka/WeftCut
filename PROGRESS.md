# Version 1 progress

Upstream base: WeftCut/WeftCut `main` at `721c030be408b0872a3a80ebe18b75b5c2122a83` (v0.9.3, 2026-12-25).

## Phase status
| Phase | Status |
| --- | --- |
| 0 Build foundation | VERIFIED |
| 1 Editing tools | Built and tested in the app on Linux; Windows installer build pending |
| 2 Hebrew, text, captions | 2.1, 2.2, 2.3 done on Linux; 2.4, 2.5 open |
| 3 Prompt-based editing | NOT STARTED |
| 4 Hardening | NOT STARTED |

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
| 2.4 Hebrew transcription model | NOT STARTED |
| 2.5 Word highlighting and SRT export | NOT STARTED |

Evidence: `apps/desktop/e2e/personal/` (run with `npx playwright test -c playwright.personal.config.ts`).

## Updates
- `UPSTREAM_UPDATES_ENABLED = false` (`src/main/updates.ts`): the personal build never offers upstream releases.

## Known issues
- Reverse renders only the stretch the clip plays plus 1 s each side; a reversed clip cannot be trimmed further than that.
- Reverse drops an alpha channel.
- Project schema is now v10. Merging upstream later needs care if upstream also adds a v9 or v10.
- Run 51773193720 (phase-1-editing) failed the upstream check `the snapshot has not drifted far from the directory`; fixed by keeping our specs in `e2e/personal`.

## Next action
Confirm the rerun of the installer workflow on `phase-1-editing`; then 2.4 (ivrit-ai model download) and 2.5 (word highlighting, SRT).
