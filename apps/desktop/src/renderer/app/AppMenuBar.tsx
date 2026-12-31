import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  CheckIcon, CloudAlertIcon, KeyboardIcon, LoaderCircleIcon, PanelsTopLeftIcon, Redo2Icon,
  SearchIcon, SettingsIcon, SparklesIcon, Undo2Icon, UploadIcon,
} from "lucide-react";
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from "../commands/registry";

import { AppTooltip } from "../components/AppTooltip";
import { WindowControls } from "../components/WindowControls";
import { AppMenu, Menu, MenuHeading, MenuItem, MenuSeparator } from "../menu/Menu";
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
import { COLOR_THEME_IDS } from "../../shared/color-themes";
import { renameProject } from "../ipc";
import { tryMutate } from "../errors/tryMutate";
import { useProjectStore } from "../state/projectStore";
import { useSaveStatusStore } from "../state/saveStatusStore";
import { panelIdOf } from "../workspace/panelRegistry";
import { LAYOUT_PRESETS } from "../workspace/workspaceLayout";
import { restoreCompositionTabs } from "../state/compositionAnchorStore";
import type { ActionId } from "../../shared/shortcutDefs";
import { ViewMenu, type ViewMenuWorkspaces } from "./ViewMenu";
import { useHelpMenu } from "./HelpMenu";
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
      <span>{t("header.export")}</span>
    </button>
  );
}

/// An icon in the header, its name and key in the tooltip.
function HeaderIcon({ id, icon, label, disabled, onClick, actionId }: {
  id: string;
  icon: typeof Undo2Icon;
  label: string;
  disabled?: boolean;
  onClick: () => void;
  actionId?: ActionId;
}) {
  const binding = useEffectiveBindings(actionId);
  return (
    <AppTooltip label={label} side="bottom" keyCap={binding ? resolveAccelerator(binding) : undefined}>
      <button
        type="button"
        className="header-icon"
        data-header-action={id}
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
      >
        <AppIcon icon={icon} size="heading" aria-hidden />
      </button>
    </AppTooltip>
  );
}

/// A menu command as an icon in the header.
function HeaderCommand({ id, icon, label }: { id: ActionId; icon: typeof Undo2Icon; label: string }) {
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion);
  const command = getCommand(id);
  return (
    <HeaderIcon
      id={id}
      icon={icon}
      label={label}
      actionId={id}
      disabled={!command || command.enabled?.() === false}
      onClick={() => void command?.run()}
    />
  );
}

/// The project's name, edited where it stands. Enter or leaving the field
/// renames, Esc puts the name back; the folder on disk keeps its own name.
function ProjectName() {
  const { t } = useTranslation();
  const name = useProjectStore((s) => s.summary?.name ?? "");
  const [draft, setDraft] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const editing = draft !== null;
  useEffect(() => { if (editing) field.current?.select(); }, [editing]);
  if (draft === null) {
    return (
      <button
        type="button"
        className="header-project"
        data-testid="project-name"
        title={t("header.project_name_hint")}
        disabled={!name}
        onClick={() => setDraft(name)}
      >
        <bdi>{name}</bdi>
      </button>
    );
  }
  const commit = () => {
    const next = draft.trim();
    setDraft(null);
    if (next !== "" && next !== name) void tryMutate(() => renameProject(next), "Rename project");
  };
  return (
    <input
      ref={field}
      className="header-project header-project--editing"
      data-testid="project-name-field"
      aria-label={t("header.project_name")}
      dir="auto"
      value={draft}
      spellCheck={false}
      autoFocus
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") { event.preventDefault(); commit(); }
        if (event.key === "Escape") setDraft(null);
      }}
    />
  );
}

/// Whether the work is on disk. The failure itself is explained, with its way
/// out, in the status bar's own pill.
function SaveState() {
  const { t } = useTranslation();
  const failing = useSaveStatusStore((s) => s.status.state === "failing");
  const { unsaved, saved_at: savedAt } = useSaveStatusStore((s) => s.activity);
  const state = failing ? "failed" : unsaved ? "saving" : "saved";
  const time = savedAt && new Date(savedAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  return (
    <span
      className="header-save"
      data-testid="save-state"
      data-state={state}
      data-drag-region
      title={state === "saved" && time ? t("header.saved_at", { time }) : undefined}
    >
      <AppIcon
        icon={failing ? CloudAlertIcon : unsaved ? LoaderCircleIcon : CheckIcon}
        size="body"
        {...(unsaved && !failing ? { className: "animate-spin" } : {})}
        aria-hidden
      />
      <span data-drag-region>{t(failing ? "header.save_failed" : unsaved ? "header.saving" : "header.saved")}</span>
    </span>
  );
}

/// The code-owned layouts, the user's own, and the way back to the first one.
/// Always on screen, because a layout that was dragged apart is exactly when a
/// menu is hard to find.
function LayoutMenu({ controller, profiles }: {
  controller: DockWorkspaceController | null;
  profiles: ViewMenuWorkspaces | null;
}) {
  const { t } = useTranslation();
  const mine = profiles?.profiles.filter((profile) => !profile.isBuiltin) ?? [];
  const reset = profiles?.onReset ?? (controller ? () => controller.resetWorkspace() : null);
  return (
    <span className="header-layout" data-testid="layout-menu">
      <AppIcon icon={PanelsTopLeftIcon} size="heading" aria-hidden />
      <Menu label={t("header.layout")} hint={t("header.layout_hint")}>
        {LAYOUT_PRESETS.map((preset) => (
          <MenuItem
            key={preset}
            label={t(`header.layout_${preset}`)}
            disabled={!controller}
            testId={`layout-${preset}`}
            onSelect={() => {
              controller?.applyPreset(preset);
              void restoreCompositionTabs();
            }}
          />
        ))}
        <MenuSeparator />
        {mine.length > 0 && <MenuHeading label={t("header.layout_mine")} />}
        {mine.map((profile) => (
          <MenuItem
            key={profile.id}
            label={profile.name}
            checked={profile.id === profiles?.activeId}
            onSelect={() => profiles?.onSwitch(profile.id)}
          />
        ))}
        <MenuItem
          label={t("view.save_workspace_as")}
          disabled={!profiles}
          onSelect={() => profiles?.onSaveAs()}
        />
        <MenuItem
          label={t("header.reset_layout")}
          hint={t("header.reset_layout_hint")}
          testId="reset-layout-button"
          disabled={!reset}
          onSelect={() => reset?.()}
        />
      </Menu>
    </span>
  );
}

/// Opens and closes the Claude column beside the editor.
function ClaudeButton({ controller, open }: { controller: DockWorkspaceController | null; open: boolean }) {
  const { t } = useTranslation();
  return (
    <AppTooltip label={t("header.ask_claude")} side="bottom">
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
        <span>{t("header.claude")}</span>
      </button>
    </AppTooltip>
  );
}

/// Color theme and language, the two settings worth a menu of their own.
function AppearanceMenus() {
  const { t, i18n } = useTranslation();
  const theme = useColorTheme();
  return (
    <>
      <Menu label={t("settings.color_theme")}>
        {COLOR_THEME_IDS.map((id) => (
          <MenuItem
            key={id}
            label={t(`settings.color_themes.${id}`)}
            checked={id === theme}
            onSelect={() => void setAppSettings({ color_theme: id }).catch(console.warn)}
          />
        ))}
      </Menu>
      <Menu label={t("header.language")}>
        {SUPPORTED_LOCALES.map((locale: Locale) => (
          <MenuItem
            key={locale}
            label={LOCALE_LABELS[locale]}
            checked={locale === i18n.resolvedLanguage}
            onSelect={() => setLocale(locale)}
          />
        ))}
      </Menu>
    </>
  );
}

/// The frameless window's title bar: the app menu, undo and the save state on
/// the left, the project's name in the middle, and layouts, shortcuts, search,
/// settings, Claude and Export on the right. The places are the same in every
/// language, because the hands that learned them do not change language; the
/// words inside follow the interface's direction. The menus are `menuSpec.ts`
/// projected through the command registry, so no project state is read there.
export function AppMenuBar({
  coreError,
  onOpenSearch,
  workspaceController,
  workspaceSnapshot,
  workspaceProfiles,
  onMotifColdStart,
}: AppMenuBarProps) {
  const { t } = useTranslation();
  const help = useHelpMenu();
  const openSearch = useCallback(() => onOpenSearch(), [onOpenSearch]);
  return (
    /* The drag-region attribute only fires when the mousedown target IS the
       carrying element, so it sits on the header AND its non-interactive
       children — menus and buttons stay clickable. */
    <header className="app-header" dir="ltr" data-drag-region>
      <div className="header-left" data-drag-region>
        <h1 className="sr-only">{t("app.title")}</h1>
        <AppMenu
          label={t("header.menu")}
          icon={<img className="app-header-logo" src="./icons/icon.svg" alt="" aria-hidden width={18} height={18} />}
        >
          <CommandMenu section={FILE_MENU} />
          <CommandMenu section={EDIT_MENU} />
          <ViewMenu
            workspaceController={workspaceController}
            workspaceSnapshot={workspaceSnapshot}
            workspaceProfiles={workspaceProfiles}
          />
          <CommandMenu section={INSERT_MENU} />
          <MenuSeparator />
          <AppearanceMenus />
          <MenuSeparator />
          {help.menu}
          <DevMenu onMotifColdStart={onMotifColdStart} />
        </AppMenu>
        <span className="header-group">
          <HeaderCommand id="undo" icon={Undo2Icon} label={t("edit_toolbar.undo")} />
          <HeaderCommand id="redo" icon={Redo2Icon} label={t("edit_toolbar.redo")} />
        </span>
        <SaveState />
      </div>
      <ProjectName />
      <div className="header-right" data-drag-region>
        {coreError !== null && (
          <span className="ping" data-drag-region>
            {t("app.core_error", { error: coreError })}
          </span>
        )}
        <LayoutMenu controller={workspaceController} profiles={workspaceProfiles} />
        <span className="header-group">
          <HeaderIcon id="shortcuts" icon={KeyboardIcon} label={t("header.shortcuts")} onClick={help.openShortcuts} />
          <HeaderIcon id="search" icon={SearchIcon} label={t("header.search")} actionId="openSearchPalette" onClick={openSearch} />
          <HeaderCommand id="openSettings" icon={SettingsIcon} label={t("header.settings")} />
        </span>
        <ClaudeButton controller={workspaceController} open={workspaceSnapshot.openKinds.has("chat")} />
        <ExportButton />
        <WindowControls />
      </div>
      {help.dialogs}
    </header>
  );
}
