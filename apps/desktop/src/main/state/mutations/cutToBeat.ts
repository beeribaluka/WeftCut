// "Cut to beat": lay clips one after another so each ends on a cut point. The
// clips are only moved and trimmed (the trimmed stretch comes back by dragging
// the edge), and the sound linked to a clip goes with it, all in one edit.
import type { Layer, Project, Uuid } from '../model'
import { CommandFailure } from '../errors'
import { frameGrid, snapOnGrid } from '../snap'
import { requireLayer, locateLayerIn, applyDurationAutofit } from './helpers'
import { linkSiblingsExcluding } from './links'
import { applyTrimLayer, trimEdgeWindowUs } from './trim'

/** No piece is made shorter than this to reach a cut. */
const MIN_PIECE_US = 250_000

export interface BeatPiece { layer_id: Uuid; t_start_us: number; t_end_us: number; on_beat: boolean }

function refuse(field: string, detail: string): never {
  throw new CommandFailure({ error: 'InvalidArgument', field, detail })
}

/** `ids` in playing order; `cuts` ascending timeline instants; `start` where the
 *  first piece begins; `sourceUs` a clip's media length (null = endless). */
export function applyCutToBeat(p: Project, ids: readonly Uuid[], start: number, cuts: readonly number[], sourceUs: (layer: Layer) => number | null, leastUs = 0): { clips: BeatPiece[] } {
  const least = Math.max(MIN_PIECE_US, leastUs)
  if (ids.length === 0) refuse('layer_ids', 'name at least one video or image clip')
  if (new Set(ids).size !== ids.length) refuse('layer_ids', 'a clip is named twice')
  const comp = requireLayer(p, ids[0]!).comp
  const grid = frameGrid(comp.fps)
  const points = cuts.map((c) => snapOnGrid(c, grid))
  for (const id of ids) {
    const { layer, track, comp: c } = requireLayer(p, id)
    if (c.id !== comp.id) refuse('layer_ids', 'the clips are not on one composition')
    if (layer.params.kind !== 'VideoClip' && layer.params.kind !== 'ImageOverlay') refuse('layer_ids', `layer ${id} is not a video or image clip`)
    if (track.locked) throw new CommandFailure({ error: 'TrackLocked', track: track.id })
    if (c.transitions.some((t) => t.from_layer === id || t.to_layer === id)) refuse('layer_ids', 'a clip with a transition cannot be re-cut; delete the transition first')
  }
  let at = snapOnGrid(start, grid)
  const clips: BeatPiece[] = []
  const touched = new Set<ReturnType<typeof requireLayer>['track']>()
  for (const id of ids) {
    const layer = requireLayer(p, id).layer
    // The clip and the sound linked to it that starts with it move together.
    const members = [id, ...linkSiblingsExcluding(comp, id).filter((sid) => locateLayerIn(comp, sid)?.layer.t_start_us === layer.t_start_us)]
    const delta = at - layer.t_start_us
    for (const mid of members) {
      const found = locateLayerIn(comp, mid)!
      found.layer.t_start_us += delta
      found.layer.t_end_us += delta
      touched.add(found.track)
    }
    const moved = requireLayer(p, id).layer
    const longest = Math.min(...members.map((mid) => {
      const m = locateLayerIn(comp, mid)!.layer
      return trimEdgeWindowUs(m, 'Out', grid, sourceUs(m)).hi
    }))
    // A clip too short for half the interval still ends on the last cut it reaches.
    const next = points.find((c) => c >= at + least && c <= longest) ?? points.filter((c) => c >= at + MIN_PIECE_US && c <= longest).at(-1)
    const end = next ?? moved.t_end_us
    if (end !== moved.t_end_us) applyTrimLayer(p, id, 'Out', end, false)
    const done = requireLayer(p, id).layer
    clips.push({ layer_id: id, t_start_us: done.t_start_us, t_end_us: done.t_end_us, on_beat: next !== undefined && done.t_end_us === next })
    at = done.t_end_us
  }
  for (const track of touched) track.layers.sort((a, b) => a.t_start_us - b.t_start_us)
  applyDurationAutofit(comp)
  return { clips }
}
