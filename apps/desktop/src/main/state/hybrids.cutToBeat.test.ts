// "Cut to beat" through the hybrid, with the music analysis scripted.
import { describe, it, expect } from 'vitest'
import { createActor } from './actor'
import { seededGen } from './ids'
import { blankProject, type MediaItem } from './model'
import { runHybrid, type HybridDeps } from './hybrids'
import { root } from './__tests__/fixtures/project'
import { mediaItemTemplate } from './mutations/media'

const S = 1_000_000
const VIDEO = '00000000-0000-0000-0000-0000000000a1'
const MUSIC = '00000000-0000-0000-0000-0000000000a2'

function setup(rhythm: { rhythm: string; src_beats_us: number[] }, onsets: number[] = []) {
  const gen = seededGen()
  const p = blankProject(gen, 'beat')
  p.media_pool[VIDEO] = mediaItemTemplate(VIDEO, 'Video', 10 * S)
  const music = { ...mediaItemTemplate(MUSIC, 'Audio', 20 * S, true), path_abs: '/music.wav' } as MediaItem
  p.media_pool[MUSIC] = music
  const actor = createActor({ initial: p, idGen: gen, clock: () => '<TS>' })
  const call = (tool: string, args: Record<string, unknown>) => {
    const r = actor.mcpCall(tool, JSON.stringify(args))
    if (!r.ok) throw new Error(r.error.message)
    return JSON.parse(r.result.content[0]!.text) as { layers: Array<{ layer_id: string; track_id: string }> }
  }
  const lane = root(actor.snapshot()).tracks[0]!.id
  const clips = call('add_layers', { layers: [0, 1, 2].map((i) => ({ track_id: lane, t_start_us: i * 3 * S, t_end_us: (i + 1) * 3 * S, content: { kind: 'video', media_id: VIDEO, src_in_us: 0 } })) }).layers.map((l) => l.layer_id)
  const song = call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 20 * S, content: { kind: 'audio', media_id: MUSIC, src_in_us: 0 } }] }).layers[0]!.layer_id
  const deps = {
    actor,
    compute: {
      analyzeSource: async (name: string) => JSON.stringify({ ok: true, result: { content: [{ type: 'text', text: JSON.stringify(
        name === 'analyze_rhythm' ? { ...rhythm, tempo: { bpm: 120, period_us: S / 2 } } : { onsets: onsets.map((src_us) => ({ src_us })) }) }] } }),
    },
  } as unknown as HybridDeps
  const run = async (args: Record<string, unknown>) => JSON.parse(await runHybrid('cut_to_beat', { music_layer_id: song, ...args }, deps) as string) as
    { clips: Array<{ layer_id: string; t_start_us: number; t_end_us: number; on_beat: boolean }>; t_cuts_us: number[] }
  const spans = () => root(actor.snapshot()).tracks.flatMap((t) => t.layers).filter((l) => l.params.kind === 'VideoClip').sort((a, b) => a.t_start_us - b.t_start_us).map((l) => [l.id, l.t_start_us, l.t_end_us])
  return { actor, clips, run, spans }
}

const beats = Array.from({ length: 40 }, (_, i) => i * (S / 2))

describe('cut_to_beat', () => {
  it('lays the clips one after another, each ending on every Nth beat, as one undo step', async () => {
    const { actor, clips, run, spans } = setup({ rhythm: 'steady', src_beats_us: beats })
    const len = actor.historyStatus().len
    const out = await run({ every_beats: 4 })
    expect(out.clips.map((c) => [c.t_start_us, c.t_end_us, c.on_beat])).toEqual([[0, 2 * S, true], [2 * S, 4 * S, true], [4 * S, 6 * S, true]])
    expect(spans()).toEqual(clips.map((id, i) => [id, 2 * i * S, 2 * (i + 1) * S]))
    expect(actor.historyStatus().len).toBe(len + 1)
    actor.dispatch('undo', {})
    expect(spans()).toEqual(clips.map((id, i) => [id, 3 * i * S, 3 * (i + 1) * S]))
  })

  it('takes the order given, and extends a clip where its footage reaches the next cut', async () => {
    const { clips, run } = setup({ rhythm: 'steady', src_beats_us: beats })
    const out = await run({ layer_ids: [clips[2], clips[0], clips[1]], every_beats: 8 })
    expect(out.clips.map((c) => [c.layer_id, c.t_start_us, c.t_end_us])).toEqual([[clips[2], 0, 4 * S], [clips[0], 4 * S, 8 * S], [clips[1], 8 * S, 12 * S]])
  })

  it('keeps only the beats with a hit when the sensitivity is lowered', async () => {
    const { run } = setup({ rhythm: 'steady', src_beats_us: beats }, [1.5 * S, 2.02 * S, 5 * S])
    const out = await run({ every_beats: 1, sensitivity: 40 })
    expect(out.t_cuts_us).toEqual([1.5 * S, 2 * S, 5 * S])
  })

  it('cuts on the hits when the music has no steady beat', async () => {
    const { run } = setup({ rhythm: 'free', src_beats_us: [] }, [1 * S, 1.2 * S, 2.5 * S, 4 * S])
    expect((await run({ every_beats: 2 })).t_cuts_us).toEqual([1 * S, 2.5 * S, 4 * S])
  })

  it('carries the grid back to the start when the first beat was missed', async () => {
    const { run } = setup({ rhythm: 'steady', src_beats_us: beats.slice(1) })
    const out = await run({ every_beats: 4 })
    expect(out.clips.map((c) => [c.t_start_us, c.t_end_us])).toEqual([[0, 2 * S], [2 * S, 4 * S], [4 * S, 6 * S]])
  })

  it('asks which clips when they sit on more than one track', async () => {
    const { actor, run } = setup({ rhythm: 'steady', src_beats_us: beats })
    const r = actor.mcpCall('add_layers', JSON.stringify({ layers: [{ t_start_us: 0, t_end_us: S, content: { kind: 'video', media_id: VIDEO, src_in_us: 0 } }] }))
    expect(r.ok).toBe(true)
    await expect(run({})).rejects.toThrow(/2 tracks/)
  })
})
