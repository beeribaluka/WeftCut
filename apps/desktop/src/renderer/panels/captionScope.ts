// Which captions a style change reaches: every one, or only the selected ones.
import { useMemo } from "react";
import { create } from "zustand";
import { layerIdsOf, useSelectionStore } from "../state/selectionStore";
import { useOpenComposition } from "../state/projectStore";

export const useCaptionScope = create<{ onlySelected: boolean }>(() => ({ onlySelected: false }));

/** The selected captions, in time order. */
export function useSelectedCaptions(): string[] {
  const comp = useOpenComposition();
  const selection = useSelectionStore((s) => s.selection);
  return useMemo(() => {
    const ids = layerIdsOf(selection);
    return (comp?.tracks ?? []).filter((t) => t.role === "caption").flatMap((t) => t.layers)
      .filter((l) => l.params.kind === "Text" && ids.has(l.id)).sort((a, b) => a.t_start_us - b.t_start_us).map((l) => l.id);
  }, [comp, selection]);
}

/** The captions a style change goes to; null is all of them. */
export function useCaptionTargets(): string[] | null {
  const selected = useSelectedCaptions();
  const only = useCaptionScope((s) => s.onlySelected);
  return only && selected.length > 0 ? selected : null;
}
