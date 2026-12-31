// Real-ffmpeg smoke for the audio-effect filter graphs. Repo rule: anything
// that emits an ffmpeg graph is smoke-run through ffmpeg — a regex proves the
// string, only ffmpeg proves the graph PARSES, that `asendcmd`'s target
// resolves to the named `afftdn` instance, and that two stages' labels do not
// collide.
//
// Main-side, not beside the module it tests: src/shared/audioEffects/ is
// compiled without @types/node so the renderer cannot pick up a Node
// dependency, and this needs fs / child_process. The graph TEXT is pinned in
// src/shared/audioEffects/graph.test.ts.
import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SHIPPED_FFMPEG as FFMPEG, shippedFfmpegTitle } from '../testing/shippedFfmpeg'
import { AUDIO_FX_OUT_LABEL, buildFilterComplex, chainMeasurements, measurementKey, type BakeCtx } from '../../shared/audioEffects/graph'
import { CONFORM_SAMPLE_RATE } from '../../shared/audioEffects/conform'
import { staticParams, type AudioEffectEntry, type ChainEntry } from '../../shared/audioEffects/catalog'
import { AUDIO_EFFECTS } from '../../shared/audioEffects/catalog'
import { DENOISE } from '../../shared/audioEffects/denoise'
import { TONE_PRESETS } from '../../shared/audioEffects/tone'

const sp = (value: number) => ({ mode: 'Static' as const, value })

/** A chain entry built DIRECTLY, without `effectiveChain`: the fixture is
 *  0.1 s long, far shorter than the 0.25 s a real sample region needs, so the
 *  completeness gate would (correctly) drop it. */
function entry(params: Record<string, number>): ChainEntry {
  const effect: AudioEffectEntry = {
    id: 'e1', kind: 'audio.denoise', enabled: true,
    params: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, sp(v)])),
  }
  return { effect, descriptor: DENOISE, params: staticParams(effect, DENOISE) }
}

function ctxFor(chain: ChainEntry[], rmsDbfs: number | null): BakeCtx {
  const measurements: Record<string, number | null> = {}
  for (const req of chainMeasurements(chain)) measurements[measurementKey(req)] = rmsDbfs
  return { measurements, channels: 1 }
}

const FIXTURE_FRAMES = CONFORM_SAMPLE_RATE / 10 // 0.1 s mono

/** 440 Hz tone under deterministic broadband noise — enough spectral content
 *  for afftdn to have something to subtract. Seeded LCG, no Math.random: a
 *  smoke test that fails only on some runs is worse than none. */
function fixtureBytes(): Uint8Array {
  const pcm = new Float32Array(FIXTURE_FRAMES)
  let seed = 0x2545f491
  for (let i = 0; i < FIXTURE_FRAMES; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    const noise = (seed / 0xffffffff) * 2 - 1
    pcm[i] = 0.02 * Math.sin((2 * Math.PI * 440 * i) / CONFORM_SAMPLE_RATE) + 0.002 * noise
  }
  return new Uint8Array(pcm.buffer)
}

function runGraph(ffmpeg: string, graph: string | null, label: string): void {
  expect(graph, label).not.toBeNull()
  const dir = mkdtempSync(join(tmpdir(), 'weftcut-audiofx-'))
  try {
    const src = join(dir, 'in.f32')
    const dst = join(dir, 'out.f32')
    const input = fixtureBytes()
    writeFileSync(src, input)
    const r = spawnSync(ffmpeg, [
      '-y', '-hide_banner', '-nostats', '-loglevel', 'error',
      '-f', 'f32le', '-ar', String(CONFORM_SAMPLE_RATE), '-ac', '1', '-i', src,
      '-filter_complex', graph as string,
      '-map', `[${AUDIO_FX_OUT_LABEL}]`,
      '-f', 'f32le', '-ar', String(CONFORM_SAMPLE_RATE), '-ac', '1', dst,
    ], { encoding: 'utf8' })
    const where = `${label}\ngraph: ${graph}\nstderr: ${r.stderr ?? ''}`
    expect(r.status, where).toBe(0)
    // Byte equality is the invariant the bake primitive asserts: the concat
    // pre-roll must come back off exactly, or the artifact no longer aligns 1:1
    // with the conform it replaces.
    expect(readFileSync(dst).byteLength, where).toBe(input.byteLength)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe.skipIf(FFMPEG === null)(shippedFfmpegTitle('denoise graph through the shipped ffmpeg'), () => {
  it('one stage, region on the sample lattice', () => {
    // 0.02–0.06 s: both bounds are whole samples at 48 kHz.
    const chain = [entry({ profile_in_us: 20_000, profile_out_us: 60_000, strength: 12, margin: 8 })]
    runGraph(FFMPEG as string, buildFilterComplex(chain, ctxFor(chain, -34)), 'single denoise stage, aligned region')
  })

  // The regression case. One sample is 20.8333 µs and the region gesture stores
  // raw µs, so bounds off the lattice are the NORMAL case, not the edge one:
  // with second-valued trims ffmpeg rounded each bound on its own and the
  // output came back one sample (4 bytes) short of the input.
  it('one stage, region NOT on the sample lattice', () => {
    const chain = [entry({ profile_in_us: 20_007, profile_out_us: 60_011, strength: 12, margin: 8 })]
    runGraph(FFMPEG as string, buildFilterComplex(chain, ctxFor(chain, -34)), 'single denoise stage, unaligned region')
  })

  it('two stages: label and filter-instance uniqueness proven by ffmpeg', () => {
    const chain = [
      entry({ profile_in_us: 20_007, profile_out_us: 60_011, strength: 12, margin: 8 }),
      entry({ profile_in_us: 0, profile_out_us: 20_003, strength: 24, margin: 4 }),
    ]
    runGraph(FFMPEG as string, buildFilterComplex(chain, ctxFor(chain, -34)), 'two denoise stages')
  })
})

// What each graph does to a second of sound, read back sample by sample.
describe.skipIf(FFMPEG === null)(shippedFfmpegTitle('the sound tools through the shipped ffmpeg'), () => {
  const RATE = CONFORM_SAMPLE_RATE
  const bake = (kind: string, params: Record<string, number>, sound: (t: number, channel: number) => number, channels: 1 | 2 = 1): Float32Array => {
    const descriptor = AUDIO_EFFECTS[kind]!
    const effect: AudioEffectEntry = { id: 'e', kind, enabled: true, params: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, sp(v)])) }
    const graph = buildFilterComplex([{ effect, descriptor, params: staticParams(effect, descriptor) }], { measurements: {}, channels })!
    const pcm = Float32Array.from({ length: RATE * channels }, (_, i) => sound(Math.floor(i / channels) / RATE, i % channels))
    const r = spawnSync(FFMPEG as string, ['-hide_banner', '-nostats', '-loglevel', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', String(channels), '-i', '-',
      '-filter_complex', graph, '-map', `[${AUDIO_FX_OUT_LABEL}]`, '-f', 'f32le', '-'], { input: Buffer.from(pcm.buffer), maxBuffer: 64 << 20 })
    expect(r.status, `${graph}\n${r.stderr}`).toBe(0)
    // The bake refuses a graph that changes the length or the channel count.
    expect(r.stdout.byteLength, graph).toBe(pcm.byteLength)
    return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.byteLength))
  }
  const tone = (hz: number, level = 0.2) => (t: number) => level * Math.sin(2 * Math.PI * hz * t)
  /** Level of one frequency over the middle half second. */
  const level = (pcm: Float32Array, hz: number, channels = 1, channel = 0) => {
    let re = 0, im = 0
    const from = RATE / 4, count = RATE / 2
    for (let i = from; i < from + count; i++) { const v = pcm[i * channels + channel]!; re += v * Math.cos(2 * Math.PI * hz * i / RATE); im += v * Math.sin(2 * Math.PI * hz * i / RATE) }
    return 2 * Math.hypot(re, im) / count
  }

  it('tone moves its own part of the range, and every ready setting runs', () => {
    expect(level(bake('audio.tone', { bass: 12 }, tone(60)), 60)).toBeGreaterThan(0.5)
    expect(level(bake('audio.tone', { bass: 12 }, tone(6000)), 6000)).toBeCloseTo(0.2, 1)
    expect(level(bake('audio.tone', { ...TONE_PRESETS.phone }, tone(80)), 80)).toBeLessThan(0.03)
    for (const params of Object.values(TONE_PRESETS)) bake('audio.tone', { ...params }, tone(440))
  })
  it('pitch moves the note and keeps the length', () => {
    const up = bake('audio.pitch', { semitones: 12 }, tone(440))
    expect(level(up, 880)).toBeGreaterThan(0.1)
    expect(level(up, 440)).toBeLessThan(0.03)
    expect(level(bake('audio.pitch', { semitones: -12 }, tone(440)), 220)).toBeGreaterThan(0.1)
  })
  it('channels takes the side that was asked for', () => {
    const sides = (t: number, channel: number) => tone(channel ? 700 : 300)(t)
    const left = bake('audio.channels', { mode: 1 }, sides, 2)
    expect([level(left, 300, 2, 1), level(left, 700, 2, 1)].map((v) => Math.round(v * 10))).toEqual([2, 0])
    const swapped = bake('audio.channels', { mode: 4 }, sides, 2)
    expect(level(swapped, 700, 2, 0)).toBeCloseTo(0.2, 1)
    bake('audio.channels', { mode: 2 }, tone(300), 1)
  })
  it('echo comes back after the delay, voice brings loud and quiet together', () => {
    const click = bake('audio.echo', { amount: 50, delay_ms: 200 }, (t) => (t < 0.001 ? 1 : 0))
    expect(Math.abs(click[Math.round(0.2005 * RATE)]!)).toBeGreaterThan(0.3)
    const spread = (pcm: Float32Array) => {
      const rms = (a: number, b: number) => Math.sqrt(pcm.subarray(a * RATE, b * RATE).reduce((sum, v) => sum + v * v, 0) / ((b - a) * RATE))
      return rms(0.3, 0.45) / rms(0.8, 0.95)
    }
    const speech = (t: number) => (t < 0.5 ? 0.5 : 0.08) * Math.sin(2 * Math.PI * 900 * t)
    expect(spread(bake('audio.voice', { strength: 100 }, speech))).toBeLessThan(spread(bake('audio.voice', { strength: 0 }, speech)) * 0.7)
  })
})
