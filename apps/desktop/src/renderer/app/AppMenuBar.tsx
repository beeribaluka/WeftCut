import { useSyncExternalStore } from "react";
import { LayoutDashboardIcon, MoonIcon, Redo2Icon, SettingsIcon, SparklesIcon, SunIcon, Undo2Icon, UploadIcon } from "lucide-react";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { GlobeIcon, SearchIcon } from "lucide-react";

import { WindowControls } from "../components/WindowControls";
import { Menu, MenuBar, MenuItem } from "../menu/Menu";
import { CommandMenu } from "../menu/CommandMenu";
import { EDIT_MENU, FILE_MENU, INSERT_MENU } from "../menu/menuSpec";
import { resolveAccelerator } from "../shortcuts/match";
import { useEffectiveBindings } from "../shortcuts/bindings-context";
import {
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  type Locale,
} from "../i18n";
import { setAppSettings, setLocale, useColorTheme } from "../settings/appSettingsStore";
import { isDarkTheme } from "../../shared/color-themes";
import { panelIdOf } from "../workspace/panelRegistry";
import type { ActionId } from "../../shared/shortcutDefs";
import { ViewMenu, type ViewMenuWorkspaces } from "./ViewMenu";
import { HelpMenu } from "./HelpMenu";
import { openPerformanceMonitor } from "../render/performanceMonitorWindow";
import type {
  DockWorkspaceController,
  DockWorkspaceSnapshot,
} from "../workspace/dockWorkspaceAdapter";
import { AppIcon } from "@/components/AppIcon";

interface AppMenuBarProps {
  coreError: string | null;
  /// Palette open lives here rather than in the registry — the palette
  /// deliberately excludes "open the palette" (appCommands.ts).
  onOpenSearch: () => void;
  workspaceController: DockWorkspaceController | null;
  workspaceSnapshot: DockWorkspaceSnapshot;
  workspaceProfiles: ViewMenuWorkspaces | null;
  /// Dev menu › Motif cold start (`motifColdStart.ts`); absent, the item is disabled.
  onMotifColdStart?: () => void;
}

interface DevMenuProps {
  enabled?: boolean;
  onOpenPerformanceMonitor?: () => void;
  onMotifColdStart?: (() => void) | undefined;
}

/// Development diagnostics live behind their own dropdown so normal editor
/// chrome stays free of diagnostic controls. `import.meta.env.DEV` is static at
/// build time, so the entire trigger and entry are absent from release builds.
export function DevMenu({
  enabled = import.meta.env.DEV,
  onOpenPerformanceMonitor = () => {
    void openPerformanceMonitor().catch((error) => {
      console.error("[weftcut/performance-monitor] failed to open:", error);
    });
  },
  onMotifColdStart,
}: DevMenuProps) {
  const { t } = useTranslation();
  if (!enabled) return null;
  return (
    <Menu label={t("dev.menu")}>
      <MenuItem
        label={t("dev.performance_monitor")}
        onSelect={onOpenPerformanceMonitor}
      />
      <MenuItem
        label={t("dev.motif_cold_start")}
        onSelect={onMotifColdStart ?? (() => {})}
        disabled={!onMotifColdStart}
      />
    </Menu>
  );
}

/// The header's one prominent action, the same command as File › Export.
function ExportButton() {
  const { t } = useTranslation();
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  const command = getCommand("export");
  if (!command) return null;
  return (
    <button
      type="button"
      className="header-export"
      disabled={command.enabled?.() === false}
      onClick={() => void command.run()}
    >
      <AppIcon icon={UploadIcon} size="body" aria-hidden />
      <span>{t("edit_toolbar.export")}</span>
    </button>
  );
}

/// A menu command as an icon in the header.
function HeaderCommand({ id, icon, label }: { id: ActionId; icon: typeof Undo2Icon; label: string }) {
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  const command = getCommand(id);
  return (
    <button
      type="button"
      className="header-icon"
      data-header-action={id}
      title={label}
      aria-label={label}
      disabled={!command || command.enabled?.() === false}
      onClick={() => void command?.run()}
    >
      <AppIcon icon={icon} size="title" aria-hidden />
    </button>
  );
}

/// Light and dark, one press apart. The other themes stay in Settings.
function ThemeToggle() {
  const { t } = useTranslation();
  const dark = isDarkTheme(useColorTheme());
  const label = t(dark ? "header.light" : "header.dark");
  return (
    <button
      type="button"
      className="header-icon"
      data-header-action="toggleTheme"
      title={label}
      aria-label={label}
      onClick={() => void setAppSettings({ color_theme: dark ? "glass" : "glass-dark" }).catch(console.warn)}
    >
      <AppIcon icon={dark ? SunIcon : MoonIcon} size="title" aria-hidden />
    </button>
  );
}

/// Puts every panel back where it started. Always on screen, because a layout
/// that was dragged apart is exactly when a menu is hard to find.
function ResetLayoutButton({ onReset }: { onReset: (() => void) | null }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="header-reset"
      data-testid="reset-layout-button"
      title={t("header.reset_layout_hint")}
      disabled={!onReset}
      onClick={() => onReset?.()}
    >
      <AppIcon icon={LayoutDashboardIcon} size="title" aria-hidden />
      <span>{t("header.reset_layout")}</span>
    </button>
  );
}

/// Opens and closes the Claude column beside the editor.
function ClaudeButton({ controller, open }: { controller: DockWorkspaceController | null; open: boolean }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="header-claude"
      data-testid="claude-button"
      aria-pressed={open}
      disabled={!controller}
      onClick={() => {
        if (open) controller?.closePanel(panelIdOf("chat"));
        else controller?.openPanel("chat");
      }}
    >
      <AppIcon icon={SparklesIcon} size="title" aria-hidden />
      <span>{t("header.ask_claude")}</span>
    </button>
  );
}

/// The frameless-window header: app title, menu bar, core-status pill,
/// locale toggle, window controls. Pure chrome — the File/Edit/Insert
/// dropdowns are `menuSpec.ts` projected through the command registry
/// (labels, handlers, enabled/checked state and shortcut hints all come
/// from the catalog), so no project state is read here. Locale cycling
/// lives here because it only touches i18n.
export function AppMenuBar({
  coreError,
  onOpenSearch,
  workspaceController,
  workspaceSnapshot,
  workspaceProfiles,
  onMotifColdStart,
}: AppMenuBarProps) {
  const { t, i18n } = useTranslation();

  // The header search button shows the *effective* palette binding, so a
  // user remap in Settings → Keyboard is reflected here immediately.
  const searchBinding = useEffectiveBindings("openSearchPalette");
  const searchAccelerator = searchBinding
    ? resolveAccelerator(searchBinding)
    : "";

  const cycleLocale = useCallback(() => {
    const current = i18n.language as Locale;
    const idx = SUPPORTED_LOCALES.indexOf(current);
    const next =
      SUPPORTED_LOCALES[(idx + 1) % SUPPORTED_LOCALES.length] ?? "en-US";
    // Persists to app_settings.json AND switches i18next (see setLocale).
    setLocale(next);
  }, [i18n]);

  return (
    /* Frameless window: the header doubles as the title bar. The
       drag-region attribute only fires when the mousedown target IS
       the carrying element, so it sits on the header AND its
       non-interactive children — menus and buttons stay clickable. */
    <header className="app-header" data-drag-region>
      <div className="header-left" data-drag-region>
        {/* Logo + wordmark hug each other as one brand group; .header-left's
            16px gap then separates the group from the menus. Decorative image
            (aria-hidden) — the <h1> carries the accessible name. The
            data-drag-region keeps the mark part of the window drag handle. */}
        <span className="app-brand" data-drag-region>
          <img
            className="app-header-logo"
            src="./icons/icon.svg"
            alt=""
            aria-hidden
            width={18}
            height={18}
            data-drag-region
          />
          <h1 data-drag-region>{t("app.title")}</h1>
        </span>
        <MenuBar>
          <CommandMenu section={FILE_MENU} />
          <CommandMenu section={EDIT_MENU} />

          <ViewMenu
            workspaceController={workspaceController}
            workspaceSnapshot={workspaceSnapshot}
            workspaceProfiles={workspaceProfiles}
          />

          <CommandMenu section={INSERT_MENU} />

          <HelpMenu />

          <DevMenu onMotifColdStart={onMotifColdStart} />
        </MenuBar>
      </div>
      {/* Spotlight-style entry: a button skinned as an input box, pushed
          against the right header group by an auto left margin (see
          .header-search in misc.css). No data-drag-region — it must
          stay clickable. */}
      <button
        type="button"
        className="header-search"
        onClick={onOpenSearch}
        aria-label={t("actions.open_search")}
      >
        <AppIcon icon={SearchIcon} size="body" aria-hidden />
        <span className="header-search-label">{t("actions.search")}</span>
        {searchAccelerator && (
          <kbd className="header-search-kbd" aria-hidden>
            {searchAccelerator}
          </kbd>
        )}
      </button>
      <div className="header-right" data-drag-region>
        {coreError !== null && (
          <span className="ping" data-drag-region>
            {t("app.core_error", { error: coreError })}
          </span>
        )}
        <HeaderCommand id="undo" icon={Undo2Icon} label={t("edit_toolbar.undo")} />
        <HeaderCommand id="redo" icon={Redo2Icon} label={t("edit_toolbar.redo")} />
        <ResetLayoutButton
          onReset={workspaceProfiles?.onReset ?? (workspaceController ? () => workspaceController.resetWorkspace() : null)}
        />
        <ThemeToggle />
        <HeaderCommand id="openSettings" icon={SettingsIcon} label={t("header.settings")} />
        <ClaudeButton controller={workspaceController} open={workspaceSnapshot.openKinds.has("chat")} />
        <ExportButton />
        <button
          type="button"
          className="locale-toggle"
          onClick={cycleLocale}
          title={t("language.switch_label")}
          aria-label={t("language.switch_label")}
        >
          <AppIcon icon={GlobeIcon} className="globe-icon" size="title" aria-hidden />
          <span className="locale-toggle-label">
            {LOCALE_LABELS[(i18n.resolvedLanguage ?? "en-US") as Locale] ??
              "English"}
          </span>
        </button>
        <WindowControls />
      </div>
    </header>
  );
}
