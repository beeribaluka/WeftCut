// How loud clips are and how loud they should be: loudness measured the way
// broadcasters and the video sites do, and music that steps back while someone
// speaks. Both only write the clip's own volume, so the line on the timeline
// shows what was done and can be dragged from there.
import { execFile } from 'node:child_process'
import type { Animated, Layer } from './model'
import { HOLD_EXTRAPOLATION, inIdentity, outIdentity, type Keyframe } from '../../shared/keyframe'

/** What the video sites play sound at. */
export const LOUDNESS_DEFAULT_LUFS = -14
/** Loudest sample a normalized clip may reach. */
export const PEAK_CEILING_DB = -1
export const GAIN_RANGE_DB: readonly [number, number] = [-60, 20]

export interface LoudnessRequest { input: string; startUs: number; durationUs: number }
export interface Loudness { lufs: number; peak_db: number }

/** The summary ffmpeg's EBU R128 meter ends with; null when it heard nothing. */
export function parseLoudness(log: string): Loudness | null {
  const summary = log.slice(log.lastIndexOf('Summary:'))
  const lufs = /\bI:\s*(-?[\d.]+) LUFS/.exec(summary)?.[1]
  const peak = /\bPeak:\s*(-?[\d.]+) dBFS/.exec(summary)?.[1]
  // The meter answers -70 for silence.
  if (lufs === undefined || peak === undefined || Number(lufs) <= -69) return null
  return { lufs: Number(lufs), peak_db: Number(peak) }
}

export function measureLoudness(r: LoudnessRequest): Promise<Loudness | null> {
  return new Promise((resolve, reject) => {
    execFile('ffmpeg', ['-hide_banner', '-nostats', '-ss', (r.startUs / 1e6).toFixed(6), '-t', (r.durationUs / 1e6).toFixed(6), '-i', r.input,
      '-map', '0:a:0', '-af', 'ebur128=peak=sample:framelog=quiet', '-f', 'null', '-'],
    { windowsHide: true, timeout: 600_000, maxBuffer: 8 << 20 }, (error, _out, stderr) => {
      if (error) reject(new Error(String(stderr || error).slice(-300)))
      else resolve(parseLoudness(String(stderr)))
    })
  })
}

/** The volume that brings a sound to `target`, held under the ceiling. */
export function gainFor(heard: Loudness, target: number): { gain_db: number; limited: boolean } {
  const wanted = target - heard.lufs
  const most = Math.min(GAIN_RANGE_DB[1], PEAK_CEILING_DB - heard.peak_db)
  const gain = Math.max(GAIN_RANGE_DB[0], Math.min(wanted, most))
  return { gain_db: Math.round(gain * 10) / 10, limited: gain < wanted - 0.05 }
}

const loudest = (track: Animated<number>): number =>
  track.mode === 'Static' ? track.value : Math.max(...track.value.map((k) => k.value))

/** The same movement, with its loudest point at `gain`. */
export function levelTrack(track: Animated<number>, gain: number): Animated<number> {
  if (track.mode === 'Static') return { mode: 'Static', value: gain }
  const by = gain - loudest(track)
  return { ...track, value: track.value.map((k) => ({ ...k, value: Math.max(GAIN_RANGE_DB[0], k.value + by) })) }
}

export interface Span { startUs: number; endUs: number }

/** Where someone speaks: the layer without its pauses. */
export function speechOf(layer: Pick<Layer, 't_start_us' | 't_end_us'>, pauses: readonly { t_start_us: number; t_end_us: number }[]): Span[] {
  const out: Span[] = []
  let at = layer.t_start_us
  for (const p of [...pauses].sort((a, b) => a.t_start_us - b.t_start_us)) {
    if (p.t_start_us > at) out.push({ startUs: at, endUs: p.t_start_us })
    at = Math.max(at, p.t_end_us)
  }
  if (at < layer.t_end_us) out.push({ startUs: at, endUs: layer.t_end_us })
  return out
}

/** One list from several speakers; gaps too short to come back up in are
 *  bridged. */
export function joinSpans(spans: readonly Span[], gapUs: number): Span[] {
  const out: Span[] = []
  for (const s of [...spans].sort((a, b) => a.startUs - b.startUs)) {
    const last = out.at(-1)
    if (last && s.startUs - last.endUs < gapUs) last.endUs = Math.max(last.endUs, s.endUs)
    else out.push({ ...s })
  }
  return out
}

/** The music's volume, down by `amountDb` inside every span and back outside
 *  them. Null when nobody speaks over it. */
export function duckTrack(music: Pick<Layer, 't_start_us' | 't_end_us'>, track: Animated<number>, speech: readonly Span[], amountDb: number, fadeUs: number, idGen: () => string): Animated<number> | null {
  const length = music.t_end_us - music.t_start_us
  const high = loudest(track)
  const low = Math.max(GAIN_RANGE_DB[0], high - amountDb)
  const spans = speech.map((s) => ({ startUs: s.startUs - music.t_start_us, endUs: s.endUs - music.t_start_us })).filter((s) => s.endUs > 0 && s.startUs < length)
  if (spans.length === 0) return null
  const points = new Map<number, number>()
  const put = (at: number, value: number) => points.set(Math.round(Math.min(length, Math.max(0, at))), value)
  put(0, spans[0]!.startUs - fadeUs > 0 ? high : low)
  for (const s of spans) {
    if (s.startUs - fadeUs > 0) put(s.startUs - fadeUs, high)
    put(s.startUs, low)
    put(s.endUs, low)
    if (s.endUs + fadeUs < length) put(s.endUs + fadeUs, high)
  }
  const value: Keyframe<number>[] = [...points].sort(([a], [b]) => a - b).map(([t_us, v]) => ({
    id: idGen(), t_us, value: v, in: inIdentity(), out: outIdentity(), continuity: 'Broken', segment: { kind: 'Linear' },
  }))
  return { mode: 'Keyframed', value, extrapolate: HOLD_EXTRAPOLATION }
}
