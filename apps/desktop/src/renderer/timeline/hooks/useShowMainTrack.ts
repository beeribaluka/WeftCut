import { useEffect } from "react";
import type { TrackSummary } from "../../ipc";
import { trackRowPx } from "../geometry";

/** Tall rows can leave the main video below the fold, on a small screen above
 *  all. When its row appears or changes height, scroll down as far as keeps its
 *  top in view, which also shows the sound under it. */
export function useShowMainTrack(
  rootRef: React.RefObject<HTMLDivElement | null>,
  laneEls: React.RefObject<Map<string, HTMLElement>>,
  main: TrackSummary | undefined,
  trackHeights: Record<string, number>,
  rowScale: number,
): void {
  const id = main?.id;
  const height = main ? trackRowPx(main, trackHeights[main.id], rowScale) : 0;
  useEffect(() => {
    if (id === undefined) return;
    const frame = requestAnimationFrame(() => {
      const root = rootRef.current;
      const lane = laneEls.current?.get(id);
      if (!root || !lane) return;
      const top = lane.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
      const end = root.scrollHeight - root.clientHeight;
      if (end > 0) root.scrollTop = Math.min(top, end);
    });
    return () => cancelAnimationFrame(frame);
  }, [rootRef, laneEls, id, height]);
}
