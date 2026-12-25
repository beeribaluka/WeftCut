# Version 1 progress

Upstream base: WeftCut/WeftCut `main` at `721c030be408b0872a3a80ebe18b75b5c2122a83` (v0.9.3, 2026-12-25).

## Phase status
| Phase | Status |
| --- | --- |
| 0 Build foundation | VERIFIED |
| 1 Editing tools | IN PROGRESS |
| 2 Hebrew, text, captions | NOT STARTED |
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

## Known issues
- The packaged app checks the upstream GitHub releases for updates (`electron-builder.yml` `publish`, `src/main/updates.ts`). An accepted update would replace this personal build with upstream WeftCut. Disable it before the first installer handed to the user.

## Next action
Phase 1: image crop/flip (schema v9), freeze frame, reverse, audio extraction, paste attributes, masks.
