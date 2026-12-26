// The main track magnet at the commit: only user edits of the A roll close
// gaps, link partners travel with their clip, and one undo takes both.
import { describe, expect, it } from 'vitest'
import { seededGen } from '../ids'
import { blankProject, type Project, type Uuid } from '../model'
import { createActor, type ActorHandle } from '../actor'
import { frameGrid, timeUsAtGridIndex } from '../snap'
import { root } from '../__tests__/fixtures/project'

const FRAME = frameGrid({ num: 30, den: 1 })
const sec = (n: number) => timeUsAtGridIndex(n * 30, FRAME)

function setup(magnet: () => boolean = () => true) {
  const idGen = seededGen()
  const initial = blankProject(idGen, 'magnet')
  const actor = createActor({ initial, idGen, clock: () => '<TS>', gaplessMainTrack: magnet })
  const [aRoll, bRoll] = root(initial).tracks.map((t) => t.id)
  return { actor, aRoll, bRoll }
}

function add(actor: ActorHandle, track: Uuid, from: number, to: number): Uuid {
  const r = actor.dispatch('add_layer', { track, kind: 'color', t_start_us: sec(from), t_end_us: sec(to) })
  if (!r.ok) throw new Error(JSON.stringify(r.error))
  return r.value as Uuid
}

const spans = (p: Project, track: Uuid) =>
  root(p).tracks.find((t) => t.id === track)!.layers.map((l) => [l.t_start_us, l.t_end_us])

describe('main track magnet', () => {
  it('packs an added clip against the one before it', () => {
    const { actor, aRoll } = setup()
    add(actor, aRoll, 0, 2)
    add(actor, aRoll, 5, 7)
    expect(spans(actor.snapshot(), aRoll)).toEqual([[0, sec(2)], [sec(2), sec(4)]])
  })

  it('closes the hole a delete leaves, as one undo step', () => {
    const { actor, aRoll } = setup()
    const first = add(actor, aRoll, 0, 2)
    add(actor, aRoll, 2, 4)
    add(actor, aRoll, 4, 6)
    actor.dispatch('delete_layers', { layers: [first] })
    expect(spans(actor.snapshot(), aRoll)).toEqual([[0, sec(2)], [sec(2), sec(4)]])
    actor.dispatch('undo', {})
    expect(spans(actor.snapshot(), aRoll)).toEqual([[0, sec(2)], [sec(2), sec(4)], [sec(4), sec(6)]])
  })

  it('takes linked clips along and leaves unlinked ones', () => {
    const { actor, aRoll, bRoll } = setup()
    const first = add(actor, aRoll, 0, 2)
    const second = add(actor, aRoll, 2, 4)
    const linked = add(actor, bRoll, 2, 3)
    add(actor, bRoll, 3, 4)
    const r = actor.dispatch('links_create', { layers: [second, linked] })
    expect(r.ok).toBe(true)
    actor.dispatch('delete_layers', { layers: [first] })
    expect(spans(actor.snapshot(), aRoll)).toEqual([[0, sec(2)]])
    expect(spans(actor.snapshot(), bRoll)).toEqual([[0, sec(1)], [sec(3), sec(4)]])
  })

  it('leaves the other tracks alone', () => {
    const { actor, bRoll } = setup()
    add(actor, bRoll, 3, 4)
    expect(spans(actor.snapshot(), bRoll)).toEqual([[sec(3), sec(4)]])
  })

  it('keeps gaps while switched off', () => {
    const { actor, aRoll } = setup(() => false)
    add(actor, aRoll, 3, 4)
    expect(spans(actor.snapshot(), aRoll)).toEqual([[sec(3), sec(4)]])
  })
})
