// Loudness and ducking through the hybrid, with the measuring scripted, and the
// loudness meter against a real tone.
import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createActor } from './actor'
import { runHybrid, type HybridDeps } from './hybrids'
import { seededGen } from './ids'
import { blankProject, type Animated, type AudioParams, type MediaItem } from './model'
import { mediaItemTemplate } from './mutations/media'
import { duckTrack, gainFor, joinSpans, levelTrack, measureLoudness, parseLoudness, speechOf } from './soundLevels'
import { root } from './__tests__/fixtures/project'

const S = 1_000_000
const SONG = '00000000-0000-0000-0000-0000000000a1'
const VOICE = '00000000-0000-0000-0000-0000000000a2'

function setup(pauses: { t_start_us: number; t_end_us: number }[] = []) {
  const idGen = seededGen()
  const p = blankProject(idGen, 'levels')
  for (const id of [SONG, VOICE]) p.media_pool[id] = { ...mediaItemTemplate(id, 'Audio', 20 * S, true), path_abs: `/${id}.wav` } as MediaItem
  const actor = createActor({ initial: p, idGen, clock: () => '<TS>' })
  const add = (media_id: string, role: string, from: number, to: number) => {
    const r = actor.mcpCall('add_layers', JSON.stringify({ layers: [{ t_start_us: from * S, t_end_us: to * S, content: { kind: 'audio', media_id, src_in_us: 0, role } }] }))
    if (!r.ok) throw new Error(r.error.message)
    return (JSON.parse(r.result.content[0]!.text) as { layers: { layer_id: string }[] }).layers[0]!.layer_id
  }
  const music = add(SONG, 'music', 0, 20)
  const voice = add(VOICE, 'voiceover', 4, 14)
  const deps = {
    actor,
    measureLoudness: async ({ input }: { input: string }) => (input.includes(SONG) ? { lufs: -9, peak_db: -0.2 } : { lufs: -30, peak_db: -8 }),
    compute: { detectPauses: async () => ({ pauses, noise_floor_db: null, peaks_source: 'raw' }) },
  } as unknown as HybridDeps
  const run = async (tool: string, args: Record<string, unknown>) => JSON.parse(await runHybrid(tool, args, deps) as string)
  const gain = (id: string) => (root(actor.snapshot()).tracks.flatMap((t) => t.layers).find((l) => l.id === id)!.params as AudioParams).gain_db
  const keys = (id: string) => { const g = gain(id); return g.mode === 'Static' ? g.value : g.value.map((k) => [k.t_us / S, k.value]) }
  return { actor, music, voice, run, keys }
}

describe('normalize_loudness', () => {
  it('brings each clip to the target in one undo and stops at the peak', async () => {
    const { actor, music, voice, run, keys } = setup()
    const out = await run('normalize_loudness', { layer_ids: [music, voice] })
    expect(out.layers).toEqual([
      { layer_id: music, measured_lufs: -9, gain_db: -5, limited: false },
      { layer_id: voice, measured_lufs: -30, gain_db: 7, limited: true },
    ])
    expect([keys(music), keys(voice)]).toEqual([-5, 7])
    actor.dispatch('undo', {})
    expect([keys(music), keys(voice)]).toEqual([0, 0])
    await run('normalize_loudness', { layer_ids: [music], target_lufs: -20 })
    expect(keys(music)).toBe(-11)
  })
})

describe('duck_music', () => {
  it('steps back under speech and returns, from the roles alone', async () => {
    const { actor, music, run, keys } = setup([{ t_start_us: 7 * S, t_end_us: 10 * S }, { t_start_us: 12 * S, t_end_us: 12.4 * S }])
    const out = await run('duck_music', { fade_us: 500_000 })
    expect(out.layer_ids).toEqual([music])
    expect(keys(music)).toEqual([[0, 0], [3.5, 0], [4, -12], [7, -12], [7.5, 0], [9.5, 0], [10, -12], [14, -12], [14.5, 0]])
    // Again, deeper: from the loudest level and not from the ducked one.
    await run('duck_music', { music_layer_ids: [music], amount_db: 20, fade_us: 500_000 })
    expect((keys(music) as number[][])[2]).toEqual([4, -20])
    actor.dispatch('undo', {}); actor.dispatch('undo', {})
    expect(keys(music)).toBe(0)
  })
  it('says who is missing', async () => {
    const { run, music, voice } = setup()
    await expect(run('duck_music', { voice_layer_ids: [music], music_layer_ids: ['00000000-0000-0000-0000-0000000000ff'] })).rejects.toThrow()
    await expect(run('duck_music', { amount_db: 99 })).rejects.toThrow(/amount_db/)
    expect(voice).toBeTruthy()
  })
})

describe('the sums', () => {
  it('reads the meter, and silence as nothing', () => {
    expect(parseLoudness('x\nSummary:\n  I:   -23.4 LUFS\n  Threshold: -33 LUFS\n  Sample peak:\n    Peak:  -4.0 dBFS')).toEqual({ lufs: -23.4, peak_db: -4 })
    expect(parseLoudness('Summary:\n I: -70.0 LUFS\n Peak: -inf dBFS')).toBeNull()
  })
  it('keeps a moving volume moving', () => {
    const track = { mode: 'Keyframed', value: [{ value: -6 }, { value: 2 }], extrapolate: {} } as unknown as Animated<number>
    expect((levelTrack(track, 0) as unknown as { value: { value: number }[] }).value.map((k) => k.value)).toEqual([-8, 0])
    expect(gainFor({ lufs: -60, peak_db: -50 }, -14)).toEqual({ gain_db: 20, limited: true })
  })
  it('joins speakers and starts low when the music starts under speech', () => {
    const speech = joinSpans([...speechOf({ t_start_us: 0, t_end_us: 2 * S }, []), { startUs: 2.2 * S, endUs: 3 * S }], 500_000)
    expect(speech).toEqual([{ startUs: 0, endUs: 3 * S }])
    const track = duckTrack({ t_start_us: S, t_end_us: 9 * S }, { mode: 'Static', value: 0 }, speech, 10, 250_000, seededGen())!
    expect(track.mode === 'Keyframed' && track.value.map((k) => [k.t_us, k.value])).toEqual([[0, -10], [2 * S, -10], [2.25 * S, 0]])
    expect(duckTrack({ t_start_us: 5 * S, t_end_us: 9 * S }, { mode: 'Static', value: 0 }, speech, 10, 0, seededGen())).toBeNull()
  })
  it.skipIf(spawnSync('ffmpeg', ['-version']).status !== 0)('measures a real tone', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'weftcut-loud-'))
    try {
      const file = path.join(dir, 'tone.wav')
      expect(spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'aevalsrc=0.1*sin(2*PI*1000*t):s=48000:d=4', file]).status).toBe(0)
      const heard = await measureLoudness({ input: file, startUs: S, durationUs: 2 * S })
      expect(heard!.lufs).toBeCloseTo(-23, 0)
      expect(heard!.peak_db).toBeCloseTo(-20, 0)
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })
})
