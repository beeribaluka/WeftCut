// Which clips an edit touched, so the Claude pointer can go to them.

import type { ProjectSummary } from '../ipc'

/** Every clip of every composition, as text that changes when the clip does. */
export function layerSignatures(summary: ProjectSummary | null): Map<string, string> {
  const out = new Map<string, string>()
  if (!summary) return out
  for (const composition of Object.values(summary.compositions)) {
    for (const track of composition.tracks) {
      for (const layer of track.layers) out.set(layer.id, `${track.id} ${JSON.stringify(layer)}`)
    }
  }
  return out
}

/** Clips that are new or different in `after`; removed ones have no place to
 *  point at. */
export function changedLayers(before: Map<string, string>, after: Map<string, string>): string[] {
  return [...after].filter(([id, signature]) => before.get(id) !== signature).map(([id]) => id)
}
