export const PANEL_KINDS = [
  "media",
  "text",
  "transitions",
  "filters",
  "preview",
  "timeline",
  "quick-actions",
  "attribute",
  "chat",
  "caption",
  "marker",
  "role-mixer",
  "effect",
  "playhead",
  "agent",
  "history",
  "shots",
] as const;

export type PanelKind = (typeof PANEL_KINDS)[number];
