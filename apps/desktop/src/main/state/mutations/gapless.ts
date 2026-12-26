// The main track magnet of the personal build: the A roll keeps no gaps. After
// a user edit that changed the A roll's timing, every clip there slides left
// over the empty spans before it, and its link partners travel with it. Other
// tracks stay where they are unless linked. Overlaps (transitions) keep their
// length, because a clip and its successor travel by the accumulated gap only.

import type { Composition, Layer, Track } from '../model'
import { frameGrid, gridIndex, stepPointOnGrid } from '../../../renderer/grid'
import type { RippleMove } from '../../../renderer/ripple/plan'
import type { Uuid } from '../../../shared/commandErrors'
import { applySweep } from './ripple'
import { layerOverlapClass } from '../../../renderer/grid'
import { applyDurationAutofit } from './helpers'

function mainTrack(c: Composition): Track | undefined {
  return c.tracks.find((t) => t.role === 'ARoll')
}

/** What "the main track's timing changed" compares. */
function timing(c: Composition): string {
  return (mainTrack(c)?.layers ?? []).map((l) => `${l.id}:${l.t_start_us}:${l.t_end_us}`).join('|')
}

export function mainTrackChanged(before: Composition | undefined, after: Composition): boolean {
  return before === undefined ? (mainTrack(after)?.layers.length ?? 0) > 0 : timing(before) !== timing(after)
}

/** Close every gap on the main track, earliest first. A clip that cannot move
 *  (locked, or a partner would be locked or collide) stays, and packing resumes
 *  from its end. Returns the ids that moved. */
export function closeMainTrackGaps(c: Composition): Uuid[] {
  const track = mainTrack(c)
  if (!track || track.locked) return []
  const grid = frameGrid(c.fps)
  const movedIds = new Set<Uuid>()
  const order = [...track.layers].sort((a, b) => a.t_start_us - b.t_start_us).map((l) => l.id)

  // `shift` is the frames every clip from here on travels; `packedEnd` is where
  // the previous clip ended before it travelled.
  let shift = 0
  let packedEnd = 0
  for (const id of order) {
    const layer = track.layers.find((l) => l.id === id)!
    const start = gridIndex(layer.t_start_us, grid)
    const end = gridIndex(layer.t_end_us, grid)
    shift += Math.max(0, start - packedEnd)
    packedEnd = Math.max(packedEnd, end)
    if (shift === 0 || movedIds.has(id)) continue
    const moves = movesFor(c, track, layer, shift, movedIds)
    if (moves === null) { shift = 0; continue }
    for (const moved of applySweep(c, moves)) movedIds.add(moved)
  }
  if (movedIds.size > 0) applyDurationAutofit(c)
  return [...movedIds]
}

/** The clip and its off-track link partners, each `frames` earlier; null when
 *  any of them cannot land there. Partners on the main track are left to their
 *  own turn in the walk. */
function movesFor(c: Composition, main: Track, layer: Layer, frames: number, moved: ReadonlySet<Uuid>): RippleMove[] | null {
  const link = c.links.find((l) => l.members.includes(layer.id))
  const partners = (link?.members ?? []).filter((id) => id !== layer.id && !moved.has(id) && !main.layers.some((l) => l.id === id))
  const ids = new Set([layer.id, ...partners])
  const grid = frameGrid(c.fps)
  const moves: RippleMove[] = []
  for (const track of c.tracks) {
    for (const member of track.layers) {
      if (!ids.has(member.id)) continue
      if (member.locked || track.locked) return null
      const from = gridIndex(member.t_start_us, grid) - frames
      if (from < 0) return null
      const t_start_us = stepPointOnGrid(member.t_start_us, -frames, grid)
      const t_end_us = stepPointOnGrid(member.t_end_us, -frames, grid)
      const collides = member.id !== layer.id && track.layers.some((other) =>
        !ids.has(other.id) && layerOverlapClass(member.params) === layerOverlapClass(other.params) && other.t_start_us < t_end_us && other.t_end_us > t_start_us)
      if (collides) return null
      moves.push({ layer: member.id, track: track.id, t_start_us, t_end_us })
    }
  }
  return moves
}
