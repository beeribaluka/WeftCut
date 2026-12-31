import { COLOR_PALETTES, isDarkTheme, readColorTheme, type ColorPalette } from "../../shared/color-themes";

/** Every variable a palette overrides, so switching themes (or back to the
 * upstream dark one) leaves nothing of the previous theme behind. */
function variables(p: ColorPalette): Record<string, string> {
  const ink = p.light ? "31, 42, 68" : "255, 255, 255";
  return {
    "--background": p.raised,
    "--foreground": p.text,
    "--card": p.panel,
    "--card-foreground": p.text,
    "--popover": p.panel,
    "--popover-foreground": p.text,
    "--primary": p.accent,
    "--primary-foreground": p.onAccent,
    "--secondary": p.soft,
    "--secondary-foreground": p.text,
    "--muted": p.soft,
    "--muted-foreground": p.muted,
    "--accent": p.soft,
    "--accent-foreground": p.accentDeep,
    "--destructive": p.light ? "#B3261E" : "#F87171",
    "--border": p.line2,
    "--border-soft": p.line,
    "--input": p.line2,
    "--ring": p.accent,
    "--sidebar": p.panel,
    "--sidebar-foreground": p.text,
    "--sidebar-primary": p.accent,
    "--sidebar-primary-foreground": p.onAccent,
    "--sidebar-accent": p.soft,
    "--sidebar-accent-foreground": p.accentDeep,
    "--sidebar-border": p.line,
    "--sidebar-ring": p.accent,
    "--surface-sunken": p.track,
    "--surface-raised": p.raised,
    "--track-lane": p.track,
    "--selection-bg": `color-mix(in srgb, ${p.accent} 18%, transparent)`,
    "--selection-border": `color-mix(in srgb, ${p.accent} 55%, transparent)`,
    "--hover-neutral": `rgba(${ink}, 0.06)`,
    "--hover-neutral-strong": `rgba(${ink}, 0.10)`,
    "--active-neutral": `rgba(${ink}, 0.16)`,
    "--surface-tint": `rgba(${ink}, 0.04)`,
    "--shadow-menu": p.light ? "0 4px 16px rgba(31, 42, 68, 0.16)" : "0 4px 16px rgba(0, 0, 0, 0.35)",
    "--shadow-popover": p.light ? "0 8px 28px rgba(31, 42, 68, 0.20)" : "0 8px 28px rgba(0, 0, 0, 0.45)",
    "--shadow-modal": p.light ? "0 16px 48px rgba(31, 42, 68, 0.28)" : "0 16px 48px rgba(0, 0, 0, 0.55)",
    "--success": p.light ? "#1E7A3C" : "#46C46A",
    "--warning": p.light ? "#A65F00" : "#F0A020",
    "--keyframe": p.light ? "#A87C00" : "#FACC15",
    "--workspace-gap": p.gap,
    "--stage": p.stage,
    "--clip-video": p.clip.video,
    "--clip-audio": p.clip.audio,
    "--clip-image": p.clip.image,
    "--clip-text": p.clip.text,
    "--clip-motif": p.clip.motif,
    "--clip-group": p.clip.group,
    // Pale shades are text colors on the dark theme; on light panels they need
    // their dark counterparts to stay readable.
    ...(p.light
      ? {
          "--color-slate-200": "#334155", "--color-slate-300": "#334155", "--color-slate-400": "#475569",
          "--color-gray-300": "#374151", "--color-zinc-200": "#3f3f46", "--color-zinc-300": "#3f3f46",
          "--color-zinc-400": "#52525b", "--color-blue-200": "#1e40af", "--color-blue-300": "#1d4ed8",
          "--color-blue-400": "#2563eb", "--color-red-200": "#991b1b", "--color-red-300": "#b91c1c",
          "--color-amber-200": "#92400e", "--color-amber-300": "#a16207", "--color-amber-400": "#b45309",
          "--color-green-300": "#15803d", "--color-emerald-400": "#047857", "--color-violet-300": "#6d28d9",
          "--color-purple-300": "#7e22ce", "--color-sky-300": "#0369a1", "--color-pink-300": "#be185d",
        }
      : {}),
  };
}

let applied: string[] = [];

/** Put the theme on the document root. Inline declarations outrank the `.dark`
 * class rules, which stay in force for `dark` and for anything not overridden. */
export function applyColorTheme(value: unknown, root: HTMLElement = document.documentElement): void {
  const theme = readColorTheme(value);
  for (const name of applied) root.style.removeProperty(name);
  applied = [];
  root.dataset.colorTheme = theme;
  root.dataset.colorScheme = isDarkTheme(theme) ? "dark" : "light";
  if (theme === "dark") {
    root.style.removeProperty("color-scheme");
    return;
  }
  const palette = COLOR_PALETTES[theme];
  for (const [name, color] of Object.entries(variables(palette))) {
    root.style.setProperty(name, color);
    applied.push(name);
  }
  root.style.colorScheme = palette.light ? "light" : "dark";
}
