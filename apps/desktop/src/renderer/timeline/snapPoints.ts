// What a drag on the timeline lands on besides clip edges and the playhead:
// the markers, and the beats shown on music clips. Read when the pointer moves.

import { compositionOrRoot, useProjectStore } from "../state/projectStore";
import { shownBeatsUs } from "./beats";

export function snapPointsUs(compositionId: string | null, withMarkers = true): number[] {
  const composition = compositionOrRoot(useProjectStore.getState().summary, compositionId);
  if (!composition) return [];
  const markers = withMarkers ? composition.markers.flatMap((m) => (m.end_t_us === null ? [m.t_us] : [m.t_us, m.end_t_us])) : [];
  return [...markers, ...shownBeatsUs(composition.tracks.flatMap((track) => track.layers))];
}
