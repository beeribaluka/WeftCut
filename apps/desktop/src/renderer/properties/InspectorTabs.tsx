// The details column sorted into tabs, the way a consumer editor lays it out.
// Every pane stays mounted and only its visibility changes, so a half-typed
// value survives a look at another tab.

import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { onPropSectionRequest } from "./PropSection";

export type InspectorTabId = "text" | "video" | "audio" | "speed" | "animation" | "adjust" | "details";

export interface InspectorTab {
  id: InspectorTabId;
  content: ReactNode;
}

/** Where each section a command can ask for lives, first match wins. */
const SECTION_TAB: Record<string, InspectorTabId[]> = {
  transform: ["video"],
  tools: ["video"],
  audio: ["audio"],
  cut_to_beat: ["audio"],
  sound_tools: ["audio"],
  pauses: ["audio"],
  timing: ["speed", "details"],
  text_animation: ["animation"],
  effects: ["animation", "audio"],
};

/** The last tab chosen for each kind of layer, for this run. */
const tabMemory = new Map<string, InspectorTabId>();

export function clearInspectorTabMemory(): void {
  tabMemory.clear();
}

export function InspectorTabs({ layerKind, tabs }: { layerKind: string; tabs: InspectorTab[] }) {
  const { t } = useTranslation();
  const [, setRevision] = useState(0);
  const remembered = tabMemory.get(layerKind);
  const active = tabs.some((tab) => tab.id === remembered) ? remembered! : tabs[0]!.id;
  const choose = (id: InspectorTabId) => {
    tabMemory.set(layerKind, id);
    setRevision((n) => n + 1);
  };

  const shown = tabs.map((tab) => tab.id).join(" ");
  useEffect(() => onPropSectionRequest((key) => {
    const [kind, section] = key.split(":");
    const wanted = kind === layerKind && section ? SECTION_TAB[section] : undefined;
    const tab = wanted?.find((id) => shown.split(" ").includes(id));
    if (!tab) return;
    tabMemory.set(layerKind, tab);
    setRevision((n) => n + 1);
  }), [layerKind, shown]);

  return (
    <>
      <div className="inspector-tabs" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`inspector-tab-${tab.id}`}
            aria-selected={tab.id === active}
            aria-controls={`inspector-pane-${tab.id}`}
            onClick={() => choose(tab.id)}
          >
            {t(`inspector_tabs.${tab.id}`)}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className="inspector-pane"
          role="tabpanel"
          id={`inspector-pane-${tab.id}`}
          aria-labelledby={`inspector-tab-${tab.id}`}
          hidden={tab.id !== active}
        >
          {tab.content}
        </div>
      ))}
    </>
  );
}
