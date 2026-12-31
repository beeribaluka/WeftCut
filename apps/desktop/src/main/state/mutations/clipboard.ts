// Copies of a set of clips, placed at a time: what Paste and Duplicate do. The
// originals are read from the project as it was when they were copied, so a cut
// or an edited clip still pastes as it was.
import type { Layer, Project, Uuid } from '../model'
import type { IdGen } from '../ids'
import { CommandFailure } from '../errors'
import { frameGrid, snapOnGrid, travelOnGrid } from '../snap'
import { layerOverlapClass } from '../validate'
import { applyAddTrack } from './add'
import { applyDurationAutofit, cloneLayer, insertSorted, pickFreeOverlayTrack, requireLayer, requireSameComposition, scopeComposition } from './helpers'
import { applyLinksCreate } from './links'

export interface PlacedCopies { layer_ids: Uuid[] }

/** Copy `layerIds` of `source` into composition `compositionId`, the earliest
 *  starting at `tStartUs` and the rest keeping their distance from it. The clips
 *  of one lane stay together: on that lane when it is free there, else on a free
 *  overlay lane, else on a new one (under the picture when it holds only
 *  sound). Links and transitions inside the set come along. */
export function applyPlaceCopies(p: Project, idGen: IdGen, source: Project, layerIds: readonly Uuid[], tStartUs: number, compositionId: Uuid | null): PlacedCopies {
  const ids = new Set(layerIds)
  if (ids.size === 0) throw new CommandFailure({ error: 'InvalidArgument', field: 'layers', detail: 'at least one layer is required' })
  const from = requireSameComposition(source, [...ids])
  const into = scopeComposition(p, compositionId)
  const originals = [...ids].map((id) => requireLayer(source, id).layer)
  const landing = travelOnGrid(
    originals.map((l) => ({ id: l.id, tStartUs: l.t_start_us, tEndUs: l.t_end_us })),
    { fromUs: Math.min(...originals.map((l) => l.t_start_us)), toUs: snapOnGrid(tStartUs, frameGrid(into.fps)) },
    into.fps,
  )
  for (const l of originals) restoreCompositions(p, source, l)

  const copies = new Map<Uuid, Uuid>()
  for (const lane of from.tracks) {
    const members = lane.layers.filter((l) => ids.has(l.id))
    if (members.length === 0) continue
    const spans = members.map((l) => ({ ...landing.get(l.id)!, cls: layerOverlapClass(l.params) }))
    const start = Math.min(...spans.map((s) => s.tStartUs))
    const end = Math.max(...spans.map((s) => s.tEndUs))
    const home = into.tracks.find((t) => t.id === lane.id)
    const homeFree = home && !home.locked && spans.every((s) =>
      home.layers.every((l) => layerOverlapClass(l.params) !== s.cls || l.t_end_us <= s.tStartUs || s.tEndUs <= l.t_start_us))
    const soundOnly = members.every((l) => l.params.kind === 'Audio')
    const trackId = homeFree ? home.id
      : pickFreeOverlayTrack(into, start, end) ?? applyAddTrack(p, idGen, null, soundOnly ? 0 : undefined, into.id)
    const track = into.tracks.find((t) => t.id === trackId)!
    for (const original of members) {
      const copy = cloneLayer(original)
      copy.id = idGen()
      copy.effects = copy.effects.map((e) => ({ ...e, id: idGen() }))
      copy.t_start_us = landing.get(original.id)!.tStartUs
      copy.t_end_us = landing.get(original.id)!.tEndUs
      insertSorted(track, copy)
      copies.set(original.id, copy.id)
    }
  }
  const copied = (id: Uuid) => copies.get(id)
  for (const link of from.links) {
    const members = link.members.flatMap((id) => copied(id) ?? [])
    if (members.length > 1) applyLinksCreate(p, idGen, members, false)
  }
  for (const t of from.transitions) {
    const [fromLayer, toLayer] = [copied(t.from_layer), copied(t.to_layer)]
    if (fromLayer && toLayer) into.transitions.push({ ...structuredClone(t), id: idGen(), from_layer: fromLayer, to_layer: toLayer })
  }
  applyDurationAutofit(into)
  return { layer_ids: originals.map((l) => copies.get(l.id)!) }
}

/** A copied Group shows a composition the project may no longer hold. */
function restoreCompositions(p: Project, source: Project, layer: Layer): void {
  if (layer.params.kind !== 'CompositionRef' || p.compositions[layer.params.composition]) return
  const composition = source.compositions[layer.params.composition]
  if (!composition) return
  p.compositions[composition.id] = structuredClone(composition)
  for (const track of composition.tracks) for (const inner of track.layers) restoreCompositions(p, source, inner)
}
