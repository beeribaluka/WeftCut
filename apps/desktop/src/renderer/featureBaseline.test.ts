// Nothing the editor could do before the workspace redesign may disappear:
// every command, menu row, panel, setting, theme and effect of the
// build it started from (`featureBaseline.fixture.json`) still exists here.
// Default keys may move; the action itself may not. MCP has its own half in
// e2e/personal/mcp-compat.spec.ts.
import { describe, expect, it } from "vitest";
import baseline from "./featureBaseline.fixture.json";
import { ACTION_DEFS } from "./shortcuts/defs";
import { KEYLESS_COMMAND_LABELS } from "./commands/keylessCommands";
import { MENU_SPEC } from "./menu/menuSpec";
import { PANEL_KINDS } from "../shared/panelKinds";
import { APP_SETTINGS_DEFAULTS } from "../shared/app-settings";
import { COLOR_THEME_IDS } from "../shared/color-themes";
import { EFFECT_KINDS } from "../shared/effects/params";

const missing = (wanted: readonly string[], have: Iterable<string>) => {
  const set = new Set(have);
  return wanted.filter((name) => !set.has(name));
};

describe("nothing was lost since the redesign started", () => {
  it.each([
    ["commands", Object.keys(baseline.actions), Object.keys(ACTION_DEFS)],
    ["keyless commands", baseline.keyless, Object.keys(KEYLESS_COMMAND_LABELS)],
    ["menu rows", Object.values(baseline.menus).flat(), MENU_SPEC.flatMap((m) => m.entries.map((e) => (typeof e === "string" ? e : e.id)))],
    ["panels", baseline.panels, PANEL_KINDS],
    ["settings", baseline.settings, Object.keys(APP_SETTINGS_DEFAULTS)],
    ["themes", baseline.themes, COLOR_THEME_IDS],
    ["effects", baseline.effects, EFFECT_KINDS],
  ] as [string, string[], readonly string[]][])("%s", (_name, wanted, have) => {
    expect(missing(wanted, have)).toEqual([]);
  });
});
