// What the edit toolbar needs of the timeline under it: the zoom it draws at
// and a way back to the playhead. The toolbar is the Timeline's sibling, so each
// Timeline publishes these under its composition.

import { create } from "zustand";

export interface TimelineViewControls {
  pxPerSec: number;
  /** The whole project in view. */
  minPxPerSec: number;
  maxPxPerSec: number;
  zoomTo: (pxPerSec: number) => void;
  revealPlayhead: () => void;
}

export const useTimelineViewControls = create<Record<string, TimelineViewControls>>(() => ({}));

export const viewControlKey = (compositionId: string | null): string => compositionId ?? "";

export function publishViewControls(compositionId: string | null, controls: TimelineViewControls): () => void {
  const key = viewControlKey(compositionId);
  useTimelineViewControls.setState({ [key]: controls });
  return () => {
    useTimelineViewControls.setState((state) => {
      if (state[key] !== controls) return state;
      const rest = { ...state };
      delete rest[key];
      return rest;
    }, true);
  };
}
