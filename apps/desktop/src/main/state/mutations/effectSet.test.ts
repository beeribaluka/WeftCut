import { describe, expect, it } from 'vitest'
import { createActor } from '../actor'
import { blankProject } from '../model'
import { root as rootComposition } from '../__tests__/fixtures/project'
import { seededGen } from '../ids'

function setup() {
  const idGen = seededGen()
  const initial = blankProject(idGen, 'grade')
  const actor = createActor({ initial, idGen, clock: () => '<TS>' })
  const track = rootComposition(initial).tracks[0]!.id
  const add = (at: number) => {
    const r = actor.dispatch('add_layer', { track, kind: 'text', content: 'x', t_start_us: at, t_end_us: at + 1_000_000 })
    if (!r.ok) throw new Error(JSON.stringify(r.error))
    return r.value as string
  }
  const effects = (id: string) => rootComposition(actor.snapshot()).tracks.flatMap((t) => t.layers).find((l) => l.id === id)!.effects
  return { actor, ids: [add(0), add(1_000_000)], effects }
}

describe('apply_effect_set', () => {
  it('replaces the color of every named clip in one undo, and nothing else', () => {
    const { actor, ids, effects } = setup()
    actor.command('add_effect', { layerId: ids[0], kind: 'blur' })
    actor.command('add_effect', { layerId: ids[0], kind: 'tint' })
    const look = [{ kind: 'exposure', params: { amount: 20 } }, { kind: 'curves', params: { all_1: 0.2 } }]
    expect(actor.command('apply_effect_set', { layerIds: ids, family: 'grade', steps: look }).ok).toBe(true)
    expect(ids.map((id) => effects(id).map((e) => e.kind))).toEqual([['blur', 'exposure', 'curves'], ['exposure', 'curves']])
    expect(effects(ids[1]!)[0]!.params).toEqual({ amount: { mode: 'Static', value: 20 } })
    actor.dispatch('undo', {})
    expect(ids.map((id) => effects(id).map((e) => e.kind))).toEqual([['blur', 'tint'], []])
    actor.command('apply_effect_set', { layerIds: ids, family: 'grade', steps: [] })
    expect(effects(ids[0]!).map((e) => e.kind)).toEqual(['blur'])
  })

  it('refuses what is not a color, an unknown part, or a number out of range', () => {
    const { actor, ids, effects } = setup()
    for (const step of [{ kind: 'blur', params: {} }, { kind: 'exposure', params: { size: 1 } }, { kind: 'exposure', params: { amount: 101 } }, { kind: 'exposure', params: { amount: 'x' } }])
      expect(actor.command('apply_effect_set', { layerIds: ids, family: 'grade', steps: [step] }).ok).toBe(false)
    expect(actor.command('apply_effect_set', { layerIds: [], family: 'grade', steps: [] }).ok).toBe(false)
    expect(effects(ids[0]!)).toEqual([])
  })

  it('changes one family and leaves the others', () => {
    const { actor, ids, effects } = setup()
    const put = (family: string, steps: object[]) => actor.command('apply_effect_set', { layerIds: ids, family, steps }).ok
    expect(put('grade', [{ kind: 'exposure', params: { amount: 20 } }])).toBe(true)
    expect(put('backdrop', [{ kind: 'backdrop_blur', params: {} }])).toBe(true)
    expect(put('motion_in', [{ kind: 'motion_in', params: { y: 25, opacity: 0 } }])).toBe(true)
    expect(put('backdrop', [{ kind: 'backdrop_color', params: { red: 0 } }])).toBe(true)
    expect(effects(ids[0]!).map((e) => e.kind)).toEqual(['exposure', 'motion_in', 'backdrop_color'])
    expect(put('motion_out', [{ kind: 'motion_in', params: {} }])).toBe(false)
    expect(put('nothing', [])).toBe(false)
  })
})
