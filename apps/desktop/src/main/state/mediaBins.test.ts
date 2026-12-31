import { describe, expect, it } from 'vitest'
import { createActor } from './actor'
import { blankProject } from './model'
import { root } from './__tests__/fixtures/project'
import { seededGen } from './ids'

const A = '11111111-1111-1111-1111-111111111111', B = '22222222-2222-2222-2222-222222222222', SHORT = '33333333-3333-3333-3333-333333333333'

function setup() {
  const idGen = seededGen()
  const initial = blankProject(idGen, 'media')
  const actor = createActor({ initial, idGen, clock: () => '<TS>' })
  for (const [id, duration_us] of [[A, 4_000_000], [B, 6_000_000], [SHORT, 500_000]] as const) actor.dispatch('add_media', { id, kind: 'Video', duration_us, with_audio: true })
  const layers = () => root(actor.snapshot()).tracks.flatMap((t) => t.layers)
  return { actor, layers, pool: () => actor.snapshot().media_pool }
}

describe('set_media_bin', () => {
  it('sorts media by name, outlives undo, and leaves no trace when taken out', () => {
    const { actor, pool } = setup()
    const before = pool()[A]
    actor.command('add_media_layer', { mediaId: A, tStartUs: 0 })
    expect(actor.command('set_media_bin', { mediaIds: [A, B], bin: '  Beach ' }).ok).toBe(true)
    actor.dispatch('undo', {})
    expect([pool()[A]!.bin, pool()[B]!.bin, pool()[SHORT]!.bin]).toEqual(['Beach', 'Beach', undefined])
    actor.command('set_media_bin', { mediaIds: [A], bin: null })
    expect(pool()[A]).toEqual(before)
    expect(actor.command('set_media_bin', { mediaIds: ['44444444-4444-4444-4444-444444444444'], bin: 'x' }).ok).toBe(false)
  })
})

describe('replace_media', () => {
  it('moves every clip and its sound to the other file, keeping their edits, in one undo', () => {
    const { actor, layers } = setup()
    actor.command('add_media_layer', { mediaId: A, tStartUs: 0 })
    const clip = layers().find((l) => l.params.kind === 'VideoClip')!.id
    actor.command('add_effect', { layerId: clip, kind: 'blur' })
    const before = layers()
    expect(actor.command('replace_media', { mediaId: A, withMediaId: B }).ok).toBe(true)
    expect(layers().map((l) => ('media' in l.params ? l.params.media : null))).toEqual([B, B])
    expect(layers().map((l) => [l.t_start_us, l.t_end_us, l.effects.length])).toEqual(before.map((l) => [l.t_start_us, l.t_end_us, l.effects.length]))
    actor.dispatch('undo', {})
    expect(layers()).toEqual(before)
  })

  it('refuses a file too short for a clip, and one nothing plays', () => {
    const { actor, layers } = setup()
    actor.command('add_media_layer', { mediaId: A, tStartUs: 0 })
    const before = layers()
    expect(actor.command('replace_media', { mediaId: A, withMediaId: SHORT }).ok).toBe(false)
    expect(actor.command('replace_media', { mediaId: B, withMediaId: A }).ok).toBe(false)
    expect(layers()).toEqual(before)
  })
})
