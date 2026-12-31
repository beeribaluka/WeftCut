import { localAtContent, contentAt, splitExact } from '../../renderer/layerTiming'
import { formatSrt, formatTxt } from '../../shared/subtitleFormat'
import { approximateTime, exactTime } from '../../renderer/timeMapping'
import type { TimingFields } from '../../shared/timeMapping'
// apps/desktop/src/main/state/hybrids.ts
//
// Native-compute → TS-write hybrid orchestrator. A write-bearing native
// channel splits into two halves: Rust does the heavy/impure COMPUTE
// (probe/hash/parse/synthesize) and hands back a serializable result; the TS
// host applies the WRITE through the authoritative TS actor. This file is the
// shared dispatcher both the renderer router (router.ts `{kind:'hybrid'}`)
// and the MCP handler (server.ts) call via the host's `hybridDeps`. One arm
// per hybrid tool.
import type { Animated, AudioParams, Composition, Layer, MediaItem, Project, Rgba, VideoClipParams } from './model'
import { eachLayer, rootComposition } from './model'
import { McpArgError, mcpDef, parseReviewedPauses } from './mcp-commands'
import nodeFs from 'node:fs'
import nodePath from 'node:path'
import { freezePoint, FREEZE_DEFAULT_US, type FreezeMode } from './mutations/freeze'
import { grabStill, type StillRequest } from './stillFrame'
import { outputProblem, writeClipAudio, type AudioSaveFormat } from './clipAudio'
import { renderReversed, reverseWindow, type ReverseRequest } from './reverseRender'
import { playedWindow, reverseRecord, reverseTargets, type ReverseAudio } from './mutations/reverse'
import { layerRateNumber, sourceIn, sourceOut } from '../../renderer/layerTiming'
import { duckTrack, gainFor, joinSpans, levelTrack, measureLoudness, speechOf, type Loudness, type LoudnessRequest, type Span } from './soundLevels'
import { linkedAudioPartner } from './mutations/links'
import { uuidV7Gen } from './ids'
import { beatCuts, gridFromStart, onsetThresholdDb } from '../../shared/beatCuts'
import type { MediaImporter } from './mediaImport'
import { locateLayer } from './mutations/helpers'
import type { Cue } from './mutations/captions'
import { scopeComposition } from './mutations/helpers'
import { parseDiscardSegments } from './mutations/split'
import { splitSiblings } from './mcp-results'
import type { MediaImportDeps } from './mediaImport'
import { playsNoSoundError, resolvePauseSubject } from './pauseSubject'
import { snapFrameRound } from './snap'

/** Rust compute facade — each method runs a native (no-actor-write) computation
 *  and returns a serialized result. Built in index.ts from the Backend napi. */
export interface ComputeNapi {
  /** Probe a media file → serialized MediaItem JSON. Stat-only (instant
   *  appearance); the item carries a PROVISIONAL hash. (import_media) */
  probeMedia(path: string, importId?: string): Promise<string>
  /** Standalone BLAKE3 of a source file — the hash-first import's hash pass
   *  Run AFTER the stat-only probe + insert, BEFORE
   *  derivative enqueue, so jobs bake the real cache key. (Backend.hashMediaSource) */
  hashMediaSource(path: string, importId?: string): Promise<string>
  /** Parse a subtitle body → {cues, simplified, label} JSON. (apply_subtitles) */
  parseSubtitles(body: string, format: string | null): Promise<string>
  /** A source-analysis tool (`analyze_rhythm`, `analyze_audio`) → its reply
   *  envelope as JSON. (cut_to_beat) */
  analyzeSource?(name: 'analyze_rhythm' | 'analyze_audio', argsJson: string): Promise<string>
  /** synthesize_speech: TTS + cache + probe → {media_item, …} JSON. */
  synthesizeSpeechCompute(argsJson: string): Promise<string>
  /** The WHOLE-source floor scan for a serialized MediaItem: `ShotReport` JSON
   *  `{shots,cut_scores}` in source-absolute time, from the VSHOT cache
   *  (computed and written through on a miss). The one expensive shot call —
   *  a single decode per source serves every threshold at or above the floor,
   *  and `reduceShotReport` re-derives the rest without touching a file.
   *
   *  Optional, like the three below: a build without the shot compute wired
   *  (some test harnesses) omits them, and the caller throws an actionable error
   *  rather than silently no-op. */
  analyzeShotsFloor?(mediaJson: string): Promise<string>
  /** Re-derive a shot list from an already-scanned report at `sensitivity` /
   *  `minShotUs`, viewed through `[inUs, outUs]`. Synchronous because it is
   *  pure. Sole producer of the canonical cut list, which is what keeps markers
   *  on exactly the frames splits land on. */
  reduceShotReport?(reportJson: string, sensitivity: number, minShotUs: number, inUs: number, outUs: number): string
  /** Whether a source's floor scan is already on disk. A probe, never a scan:
   *  the review surface asks it on every selection change, and clicking a clip
   *  must not be able to start a whole-source decode. */
  shotFloorReportCached?(mediaJson: string): Promise<boolean>
  /** The threshold the floor scan runs at — the lower bound any threshold
   *  control can offer, since nothing below it was ever emitted. Read from the
   *  scan rather than kept as a TS literal, which would be free to drift from
   *  the reports already on disk. */
  shotFloorSensitivity?(): number
  /** The detection defaults (`{ sensitivity, min_shot_us }`) every omitted
   *  parameter resolves to, on the agent's path and the human's alike. Read
   *  rather than mirrored, for the same reason as `shotFloorSensitivity`. */
  shotDefaultOpts?(): ShotDefaultOpts
  /** Pauses in one layer's PLAYED audio, TIMELINE-absolute and already clipped
   *  to the layer's span, from the pre-computed waveform peaks — no decode,
   *  which is what makes a live parameter control affordable.
   *
   *  Routed through the MCP `detect_pauses` tool rather than a bare napi
   *  method, so the subject + media + peaks slice is resolved by the one
   *  function the agent's call goes through too (`mcp/server.ts`
   *  `callClipComputeTool`). Rejects while the source's waveform job is still
   *  running; the message names the event to wait for, and the section waits
   *  on it.
   *
   *  Optional like the shot entries above: a build without it wired refuses
   *  with an actionable error rather than marking nothing. */
  detectPauses?(args: { layer_id: string; threshold_db?: number; min_pause_us?: number }): Promise<DetectPausesResult>
}

/** One pause in the layer's OWN composition clock. Mirrors native `PauseRegion`
 *  serde (`native/src/mcp/tools.rs`); the renderer reads the same shape through
 *  its own mirror in `renderer/ipc`. */
export interface PauseRegion { t_start_us: number; t_end_us: number }

/** Which peaks file a detection actually read: the media's own (`raw`) or the
 *  effect chain's baked sibling (`fx`). Reported rather than assumed, so a
 *  surface can say which signal the bands describe. */
export type PeaksSource = 'raw' | 'fx'

/** `detect_pauses`' answer. Mirrors native `DetectPausesResult` serde.
 *
 *  `noise_floor_db` is the 10th percentile of the folded peaks inside the
 *  subject's source window, dBFS (null when the window holds none, or only
 *  digital silence) — it rides along with the walk that already touched every
 *  peak, and it is what gives the threshold control a referent. */
export interface DetectPausesResult {
  pauses: PauseRegion[]
  noise_floor_db: number | null
  peaks_source: PeaksSource
}

/** The subset of a `jobs::shot::ShotReport` the split/marker orchestration
 *  reads: shot spans (source-absolute) whose interior boundaries become cuts.
 *  Mirrors native `Shot` / `ShotReport` serde. The renderer reads the full
 *  shape (scores, stats, flags) through its own mirror in `renderer/ipc`. */
interface ShotReportShot { t_start_us: number; t_end_us: number; keyframe_t_us: number }
interface ShotReport { shots: ShotReportShot[]; cut_scores: Array<{ t_us: number; score: number }> }

export type HybridDeps = MediaImportDeps & {
  /** The host's importer, for arms that make a media file of their own. */
  mediaImporter?: MediaImporter
  grabStill?: (request: StillRequest) => Promise<void>
  measureLoudness?: (request: LoudnessRequest) => Promise<Loudness | null>
  renderReversed?: (request: ReverseRequest) => Promise<void>
  /** Tells the window how far a long job has got. */
  reportProgress?: (event: string, payload: unknown) => void
  compute: ComputeNapi
  /** Read a subtitle document. */
  readFile: (p: string) => string
  snapshotComposition: () => { width: number; height: number; duration_us: number }
}

/** The longest stretch `analyze_audio` reads in one call. */
const ONSET_WINDOW_US = 60_000_000

interface Rhythm { rhythm: string; src_beats_us: number[]; tempo?: { bpm: number; period_us?: number } }

/** Runs a music reading on one source, its refusal turned into the caller's. */
function musicAnalyzer(source: MediaItem, deps: HybridDeps) {
  const analyze = deps.compute.analyzeSource
  if (!analyze) refuseArg('music_layer_id', 'music analysis is not available in this session')
  return async <T>(name: 'analyze_rhythm' | 'analyze_audio', extra: Record<string, unknown>): Promise<T> => {
    const reply = JSON.parse(await analyze(name, JSON.stringify({ media_id: source.id, media: source, ...extra }))) as
      { ok: boolean; result?: { content: Array<{ text: string }> }; error?: { message: string } }
    if (!reply.ok) refuseArg('music_layer_id', reply.error?.message ?? `${name} failed`)
    return JSON.parse(reply.result!.content[0]!.text) as T
  }
}

/** Cut the named clips (by default every video and image clip, when they are on
 *  one track) on the beat of a music layer: analyse its stretch, then lay the
 *  clips down in one edit. */
async function cutToBeat(args: Record<string, unknown>, deps: HybridDeps): Promise<string> {
  const p = mcpDef('cut_to_beat').parseDedicated!(args) as { music_layer_id: string; layer_ids: string[] | null; every_beats: number; sensitivity: number }
  const snapshot = deps.actor.snapshot()
  const found = locateLayer(snapshot, p.music_layer_id)
  if (!found || found.layer.params.kind !== 'Audio') refuseArg('music_layer_id', 'cut_to_beat takes an audio layer as the music')
  const music = found.layer.params
  const source = snapshot.media_pool[music.media]
  if (!source?.path_abs) refuseArg('music_layer_id', 'the music’s media file is not available')
  let ids = p.layer_ids
  if (!ids) {
    const tracks = found.comp.tracks.filter((t) => t.layers.some((l) => l.params.kind === 'VideoClip' || l.params.kind === 'ImageOverlay'))
    if (tracks.length === 0) refuseArg('layer_ids', 'there is no video or image clip to cut')
    if (tracks.length > 1) refuseArg('layer_ids', `video and image clips are on ${tracks.length} tracks — name the ones to cut, in playing order`)
    ids = tracks[0]!.layers.filter((l) => l.params.kind === 'VideoClip' || l.params.kind === 'ImageOverlay').map((l) => l.id)
  }
  const starts = ids.map((id) => locateLayer(snapshot, id)?.layer.t_start_us ?? refuseArg('layer_ids', `no layer ${id}`))
  const run = musicAnalyzer(source, deps)
  const srcIn = Math.max(0, Math.round(approximateTime(sourceIn(music))))
  const srcOut = Math.round(approximateTime(sourceOut(found.layer)))
  const rhythm = await run<Rhythm>('analyze_rhythm', { src_start_us: srcIn, src_end_us: srcOut })
  const steady = rhythm.rhythm === 'steady' || rhythm.rhythm === 'drifting'
  const onsets: number[] = []
  if (!steady || p.sensitivity < 100) {
    for (let at = srcIn; at < srcOut; at += ONSET_WINDOW_US) {
      const part = await run<{ onsets: Array<{ src_us: number }> }>('analyze_audio', { src_start_us: at, src_end_us: Math.min(srcOut, at + ONSET_WINDOW_US), onset_threshold_db: onsetThresholdDb(p.sensitivity) })
      onsets.push(...part.onsets.map((o) => o.src_us))
    }
  }
  const rate = layerRateNumber(music)
  const beats = gridFromStart(rhythm.src_beats_us, rhythm.tempo?.period_us, srcIn)
  const cuts = beatCuts({ beats_us: beats, steady, onsets_us: onsets.sort((a, b) => a - b) }, p.every_beats, p.sensitivity)
    .filter((us) => us >= srcIn && us <= srcOut)
    .map((us) => Math.round(found.layer.t_start_us + (us - srcIn) / rate))
  if (cuts.length === 0) refuseArg('sensitivity', 'no cut point was found in the music; raise the sensitivity or lower every_beats')
  // Half the asked interval at least, so a cut near a clip's start does not
  // leave a sliver of it.
  const least = rhythm.tempo?.period_us ? Math.round((p.every_beats * rhythm.tempo.period_us) / rate / 2) : 0
  const result = deps.actor.dispatch('apply_cut_to_beat', { layers: ids, start_us: Math.min(...starts), cuts_us: cuts, least_us: least })
  if (!result.ok) throw new Error(JSON.stringify(result.error))
  return JSON.stringify({ ...(result.value as object), rhythm: rhythm.rhythm, ...(rhythm.tempo ? { bpm: rhythm.tempo.bpm } : {}), t_cuts_us: cuts })
}

/** The sound layer a caller means: itself, or the one linked to a video. */
function soundLayer(snapshot: Project, id: string, field: string): Layer {
  const found = locateLayer(snapshot, id)
  const layer = found && (found.layer.params.kind === 'Audio' ? found.layer : linkedAudioPartner(found.comp, found.layer))
  if (!layer) refuseArg(field, `layer ${id} plays no sound`)
  return layer
}

async function normalizeLoudness(args: Record<string, unknown>, deps: HybridDeps): Promise<string> {
  const p = mcpDef('normalize_loudness').parseDedicated!(args) as { layer_ids: string[]; target_lufs: number }
  const snapshot = deps.actor.snapshot()
  const layers = [...new Map(p.layer_ids.map((id) => soundLayer(snapshot, id, 'layer_ids')).map((l) => [l.id, l])).values()]
  const out: { layer_id: string; measured_lufs: number | null; gain_db: number | null; limited: boolean }[] = []
  const entries: [string, Animated<number>][] = []
  for (const layer of layers) {
    const params = layer.params as AudioParams
    const source = snapshot.media_pool[params.media]
    if (!source?.path_abs) refuseArg('layer_ids', `the media file of ${layer.id} is not available`)
    const startUs = Math.max(0, Math.round(approximateTime(sourceIn(params))))
    const endUs = Math.round(approximateTime(sourceOut(layer)))
    const heard = await (deps.measureLoudness ?? measureLoudness)({ input: source.path_abs, startUs, durationUs: endUs - startUs })
    if (!heard) { out.push({ layer_id: layer.id, measured_lufs: null, gain_db: null, limited: false }); continue }
    const { gain_db, limited } = gainFor(heard, p.target_lufs)
    entries.push([layer.id, levelTrack(params.gain_db, gain_db)])
    out.push({ layer_id: layer.id, measured_lufs: heard.lufs, gain_db, limited })
  }
  if (entries.length === 0) refuseArg('layer_ids', 'these clips are silent')
  const done = deps.actor.dispatch('apply_gain_tracks', { reason: 'normalize', entries })
  if (!done.ok) throw new Error(JSON.stringify(done.error))
  return JSON.stringify({ target_lufs: p.target_lufs, layers: out })
}

async function duckMusic(args: Record<string, unknown>, deps: HybridDeps): Promise<string> {
  const p = mcpDef('duck_music').parseDedicated!(args) as { music_layer_ids: string[] | null; voice_layer_ids: string[] | null; amount_db: number; fade_us: number }
  const snapshot = deps.actor.snapshot()
  const named = (ids: string[], field: string) => ids.map((id) => soundLayer(snapshot, id, field))
  const comp = p.music_layer_ids?.[0] || p.voice_layer_ids?.[0]
    ? locateLayer(snapshot, (p.music_layer_ids?.[0] ?? p.voice_layer_ids![0])!)?.comp ?? rootComposition(snapshot) : rootComposition(snapshot)
  const heard = comp.tracks.filter((t) => t.enabled).flatMap((t) => t.layers).filter((l) => l.enabled && l.params.kind === 'Audio' && !(l.params as AudioParams).mute)
  const music = p.music_layer_ids ? named(p.music_layer_ids, 'music_layer_ids') : heard.filter((l) => (l.params as AudioParams).role === 'music')
  const voices = p.voice_layer_ids ? named(p.voice_layer_ids, 'voice_layer_ids') : heard.filter((l) => ['dialogue', 'voiceover'].includes((l.params as AudioParams).role))
  if (music.length === 0) refuseArg('music_layer_ids', 'no clip has the music role; name the music')
  if (voices.length === 0) refuseArg('voice_layer_ids', 'no clip has the dialogue or voiceover role; name who speaks')
  const detect = deps.compute.detectPauses
  if (!detect) throw new Error('duck music: speech detection is not available in this build')
  const spans: Span[] = []
  for (const voice of voices) {
    if (!music.some((m) => m.t_start_us < voice.t_end_us && voice.t_start_us < m.t_end_us)) continue
    spans.push(...speechOf(voice, (await detect({ layer_id: voice.id, min_pause_us: 300_000 })).pauses))
  }
  const idGen = uuidV7Gen()
  const speech = joinSpans(spans, 2 * p.fade_us + 300_000)
  const entries = music.flatMap((m): [string, Animated<number>][] => {
    const track = duckTrack(m, (m.params as AudioParams).gain_db, speech, p.amount_db, p.fade_us, idGen)
    return track ? [[m.id, track]] : []
  })
  if (entries.length === 0) return JSON.stringify({ layer_ids: [], speech: [] })
  const done = deps.actor.dispatch('apply_gain_tracks', { reason: 'duck', entries })
  if (!done.ok) throw new Error(JSON.stringify(done.error))
  return JSON.stringify({ layer_ids: entries.map(([id]) => id), speech: speech.map((s) => ({ t_start_us: s.startUs, t_end_us: s.endUs })) })
}

/** The name of a file made from `source`: its own name, so it is recognised in
 *  the pool, and a slice of its hash, so two files of one name stay apart. */
function madeName(source: MediaItem, what: string): string {
  const stem = nodePath.parse(source.path_abs).name.slice(0, 40).replace(/[. ]+$/, '')
  return `${stem}-${what}-${(source.file_hash_blake3 || source.id).replace(/[^A-Za-z0-9]/g, '').slice(0, 8)}`
}

/** Reverse renders in flight, by layer, for `cancel_reverse`. */
const reversing = new Map<string, AbortController>()

async function reverseClip(args: Record<string, unknown>, deps: HybridDeps): Promise<string> {
  const layerId = String(args.layer_id ?? args.layer ?? '')
  const audio = (args.audio as ReverseAudio | undefined) ?? 'reverse'
  const snapshot = deps.actor.snapshot()
  if (args.reversed === false) {
    const back = deps.actor.dispatch('unreverse_clip', { layer: layerId })
    if (!back.ok) throw new Error(JSON.stringify(back.error))
    return JSON.stringify({ ...(back.value as object), reversed: false })
  }
  const { clip, sounds } = reverseTargets(snapshot, layerId)
  if (reverseRecord(clip)) refuseArg('layer_id', 'the clip is already reversed; pass reversed: false to play it forward')
  const source = snapshot.media_pool[(clip.params as VideoClipParams).media]
  const video = source?.metadata.video
  const workspace = deps.workspaceDir()
  if (!source?.path_abs || !video) refuseArg('layer_id', 'the clip’s media file is not available')
  if (!workspace) refuseArg('layer_id', 'open a project first')
  if (!deps.mediaImporter) refuseArg('layer_id', 'importing is not available in this session')
  const fps = video.fps_num && video.fps_den ? { num: video.fps_num, den: video.fps_den } : { num: 30, den: 1 }
  const played = [clip, ...(audio === 'reverse' ? sounds : [])].map(playedWindow)
  const inUs = Math.max(0, Math.min(...played.map((w) => w.inUs)))
  const outUs = Math.max(...played.map((w) => w.outUs))
  const stretch = reverseWindow(inUs, outUs, source.metadata.duration_us ?? outUs, fps.num, fps.den)
  const output = nodePath.join(workspace, 'Media', 'Reverse', `${madeName(source, 'reversed')}-${stretch.startFrame}-${stretch.frameCount}.mp4`)
  // Same source and frames, same file: a second reverse of it renders nothing.
  if (!nodeFs.existsSync(output)) {
    if (reversing.has(layerId)) refuseArg('layer_id', 'this clip is already being reversed')
    const controller = new AbortController()
    reversing.set(layerId, controller)
    const report = (payload: object) => deps.reportProgress?.('reverse:progress', { layer_id: layerId, ...payload })
    try {
      await (deps.renderReversed ?? renderReversed)({
        input: source.path_abs, output, startFrame: stretch.startFrame, frameCount: stretch.frameCount,
        fpsNum: fps.num, fpsDen: fps.den, width: video.width ?? 1920, height: video.height ?? 1080,
        hasAudio: source.metadata.audio != null, signal: controller.signal,
        onProgress: (done, total) => report({ done, total }),
      })
    } finally {
      reversing.delete(layerId)
      report({ finished: true })
    }
  }
  const imported = await deps.mediaImporter.ensureImported(output)
  const result = deps.actor.dispatch('reverse_clip', { layer: layerId, media: imported.mediaId, b_us: stretch.endUs, audio })
  if (!result.ok) throw new Error(JSON.stringify(result.error))
  return JSON.stringify({ ...(result.value as object), reversed: true, media_id: imported.mediaId })
}

const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e))

/** Where a voiceover lands when no track is named: the topmost unlocked
 *  track of `composition` whose audio lane is free across `[t_start, t_end)`,
 *  or null for "open a new 'Voiceover' track". Every track has an audio lane,
 *  so "the first Audio track" was never a rule. */
export function voiceoverLane(composition: Composition, tStart: number, tEnd: number): string | null {
  for (const track of [...composition.tracks].reverse()) {
    if (track.locked) continue
    const busy = track.layers.some((l) => l.params.kind === 'Audio' && l.t_start_us < tEnd && tStart < l.t_end_us)
    if (!busy) return track.id
  }
  return null
}

/** apply_subtitles: read a `Subtitle` pool item's document, parse it in Rust
 *  (format sniffed from the body), move its time 0 to `t_start_us`, and pack
 *  the cues onto the target composition's caption tracks through the TS actor.
 *  The cues are copies — nothing ties them back to the pool item afterwards.
 *
 *  Answers a JSON STRING `{ caption_track_id, cues, simplified }`, runHybrid's
 *  result contract. */
async function applySubtitles(args: Record<string, unknown>, deps: HybridDeps): Promise<string> {
  const p = mcpDef('apply_subtitles').parseDedicated!(args) as { media: string; t_start_us: number; composition_id: string | null }
  const project = deps.actor.snapshot()
  const item = project.media_pool[p.media]
  if (!item) throw new McpArgError(`media ${p.media} not found — project://media lists the pool; a subtitle file enters it through import_media`, 'media_id')
  if (item.kind !== 'Subtitle') throw new McpArgError(`media ${p.media} is a ${item.kind} item, not a subtitle document — apply_subtitles lays an imported .srt/.vtt/.ass`, 'media_id')
  let body: string
  try { body = deps.readFile(item.path_abs) }
  catch (e) { throw new McpArgError(`media ${p.media}: its file ${item.path_abs} could not be read (${errText(e)})`, 'media_id') }
  const { cues, simplified } = JSON.parse(await deps.compute.parseSubtitles(body, null)) as { cues: Cue[]; simplified: boolean }
  const shifted = cues.map((c) => ({ ...c, start_us: c.start_us + p.t_start_us, end_us: c.end_us + p.t_start_us }))
  const comp = scopeComposition(project, p.composition_id)
  const r = deps.actor.dispatch('add_caption_track', { cues: shifted, comp_w: comp.width, comp_h: comp.height, label: null, composition_id: comp.id })
  if (!r.ok) throw new Error(JSON.stringify(r.error))
  return JSON.stringify({ caption_track_id: r.value as string, cues: cues.length, simplified })
}

/** The detection defaults as Rust states them (`Backend::shot_default_opts`):
 *  what `reduce` gets for a parameter every human surface may leave out, and
 *  the threshold `analyze_clip` reports at. Read from the addon rather than
 *  mirrored as TS literals, so a default-parameter apply cannot drift from
 *  where the tool says the cuts are. */
export interface ShotDefaultOpts { sensitivity: number; min_shot_us: number }

/** The defaults, or a loud throw where the shot compute is not wired — the
 *  same rule the scan and the reduce follow. */
function shotDefaults(deps: HybridDeps): ShotDefaultOpts {
  const read = deps.compute.shotDefaultOpts
  if (!read) throw new Error('shot cuts: shot detection is not available in this build')
  return read()
}

/** One shot boundary as the PAIR it is: `tUs` is where the cut lands on the
 *  timeline, `srcUs` where it was detected in the source. Kept together because
 *  the snap-then-drop filter in `cutsToTimeline` decides which cuts survive by
 *  their TIMELINE time — a separately-filtered source list would eventually tie
 *  an anchor to a boundary that never became a cut. */
export interface ShotCut { tUs: number; srcUs: number }

/** What any apply verb needs to arrive at a cut list.
 *
 *  `cuts_src_us` present means the caller already decided the boundaries — a
 *  reviewed list with rows vetoed — and the detector is not consulted at all.
 *  Absent means detect at `sensitivity` / `min_shot_us`, each falling back to
 *  the detection default; that is the path the zero-argument clip-menu entries
 *  take.
 *
 *  The list is also what makes the discard verb — split, then delete the shots
 *  the reviewer unchecked, in one commit — cost exactly one extra field: the
 *  boundaries already say where the segments start, so all that is missing is
 *  which of them to keep. */
export interface ShotCutSpec {
  layer_id: string
  /** Source-absolute microseconds, ascending. Arrives UNCHECKED and is refused
   *  by `shotCutList`: only the resolved layer knows which times are interior
   *  to its own source window, and a refusal has to happen before any dispatch
   *  so a malformed list can never be half-applied. */
  cuts_src_us?: unknown
  sensitivity?: number
  min_shot_us?: number
  /** Delete any resulting segment shorter than this within the SAME commit.
   *  Split-only — a marker has no length to be short. */
  drop_short_us?: number
  /** Which of the segments the split produces to delete in the same commit —
   *  0-based indices in timeline order over `cuts + 1` segments, counted before
   *  any `drop_short_us` pruning. Arrives UNCHECKED for the same reason
   *  `cuts_src_us` does: only the resolved cut list knows how many segments
   *  there are to name, and the refusal has to land before any dispatch.
   *  Split-only. */
  discard_segments?: unknown
}

/** The layer with this id and the composition holding it, or `undefined` for
 *  the layer when the project has no such layer. Shared by the two analysis
 *  resolvers below, which differ only in the KIND they admit and the prose they
 *  refuse with — the walk itself has one right answer. */
function findLayer(layerId: string, deps: HybridDeps): { layer: Layer | undefined; composition: Composition } {
  const snap = deps.actor.snapshot()
  for (const e of eachLayer(snap)) {
    if (e.layer.id === layerId) return { layer: e.layer, composition: e.composition }
  }
  return { layer: undefined, composition: rootComposition(snap) }
}

/** Resolve the VideoClip layer a shot operation names, together with the media
 *  it reads and the composition its times are expressed in. Throws (never
 *  silently no-ops) on a missing or non-video layer, or on media the pool has
 *  lost. */
function resolveShotLayer(
  layerId: string,
  deps: HybridDeps,
): { layer: Layer; media: MediaItem; params: VideoClipParams; composition: Composition } {
  const { layer, composition } = findLayer(layerId, deps)
  // The caller named the wrong layer: a bad argument, not a fault of the host.
  if (!layer) throw new McpArgError(`shot cuts: layer ${layerId} not found — project://tracks lists the current layers`, 'layer_id')
  if (layer.params.kind !== 'VideoClip')
    throw new McpArgError(`shot cuts: layer ${layerId} is not a VideoClip — shots are a video concept`, 'layer_id')
  const params = layer.params
  const media = (deps.actor.snapshot().media_pool as Record<string, MediaItem>)[params.media]
  if (!media) throw new Error(`shot cuts: layer ${layerId} references missing media ${params.media}`)
  return { layer, media, params, composition }
}

/** Resolve the AUDIO layer a pause operation acts on, refusing in the CALLER'S
 *  verb — `verb` opens every message here, so a removal never reports itself as
 *  a mark.
 *
 *  Both verbs target the subject and not the layer the caller named: a pause is
 *  a fact about the audio that plays, so a VideoClip delegates to its linked
 *  Audio partner (`pauseSubject.ts`, spec Decision 1) and the picture follows
 *  through the link fan-out the split already does. A `CompositionRef` is not a
 *  subject even though it carries a source window: a Group has no waveform of
 *  its own to read. */
function resolvePauseTarget(
  layerId: string,
  deps: HybridDeps,
  verb: string,
): { subject: Layer; params: AudioParams; composition: Composition } {
  const snapshot = deps.actor.snapshot()
  const resolved = resolvePauseSubject(layerId, snapshot)
  if (!resolved.ok) {
    if (resolved.reason === 'not_found') throw new McpArgError(`${verb}: layer ${layerId} not found — project://tracks lists the current layers`, 'layer_id')
    throw playsNoSoundError(verb, layerId, snapshot)
  }
  // The subject is an Audio layer by construction; the narrowing is for the
  // type system, not a branch that can be taken.
  const { subject, composition } = resolved
  if (subject.params.kind !== 'Audio') throw playsNoSoundError(verb, layerId, snapshot)
  return { subject, params: subject.params, composition }
}

/** Turn source-time boundaries into the cuts a split can actually take: map
 *  source→timeline at speed=1 (variable speed deferred, matching `split_layer`
 *  itself), snap each to the composition's frame grid, then drop any that lands
 *  on a layer bound or on a frame a previous cut already claimed.
 *
 *  The ONLY place either apply verb quantizes, and that is what makes "markers
 *  land on exactly the frames splits land on" structural instead of a
 *  convention two call sites happen to share. The snap-then-drop order is
 *  load-bearing: the timeline is frame-quantized and `applySplitLayer` rejects a
 *  split whose SNAPPED time is not strictly interior, so two source boundaries
 *  less than one frame apart would otherwise abort the whole multi-split.
 *
 *  The layer-bound drop is also what enforces "strictly inside the clip" — at
 *  speed 1 the source window `[src_in_us, src_out_us]` maps onto exactly
 *  `[t_start_us, t_end_us]`, so a boundary outside the window cannot survive
 *  the bound check either. */
export function cutsToTimeline(
  srcCutsUs: readonly number[],
  layer: Pick<Layer, 't_start_us' | 't_end_us'>,
  params: Pick<VideoClipParams, 'src_in_us'> & TimingFields,
  fps: { num: number; den: number },
): ShotCut[] {
  const seen = new Set<number>()
  const cuts: ShotCut[] = []
  for (const srcUs of srcCutsUs) {
    const t = snapFrameRound(layer.t_start_us + approximateTime(localAtContent(params, exactTime(srcUs))), fps.num, fps.den)
    if (t <= layer.t_start_us || t >= layer.t_end_us || seen.has(t)) continue
    seen.add(t)
    cuts.push({ tUs: t, srcUs })
  }
  cuts.sort((a, b) => a.tUs - b.tUs)
  return cuts
}

/** Detect a VideoClip layer's shot boundaries as cut times in the layer's OWN
 *  composition: one whole-source floor scan (VSHOT-cached, so a second call on
 *  the same source skips ffmpeg) narrowed by the pure Rust `reduce` to the
 *  layer's window at the asked-for threshold and spacing, then mapped onto the
 *  frame grid by `cutsToTimeline`.
 *
 *  A consumer of `reduce`, never a second producer: re-implementing the
 *  score filter and the min-spacing merge here would twin the invariant the
 *  Rust unit tests already pin.
 *
 *  Every number returned is expressed in the LAYER'S composition — the frame
 *  grid is its `fps`, the origin is the layer's own `t_start_us` — so
 *  `compositionId` rides out beside the cuts. A layer-addressed write derives
 *  that scope itself and ignores it; anything else (markers) has to be scoped
 *  with it, or it lands in the root carrying times that mean nothing there. */
async function resolveShotCuts(
  layerId: string,
  opts: { sensitivity?: number; minShotUs?: number },
  deps: HybridDeps,
): Promise<{ compositionId: string; cuts: ShotCut[] }> {
  const scan = deps.compute.analyzeShotsFloor
  const reduce = deps.compute.reduceShotReport
  if (!scan || !reduce) throw new Error('shot cuts: shot detection is not available in this build')
  const { layer, media, params, composition } = resolveShotLayer(layerId, deps)
  const defaults = shotDefaults(deps)
  const scanned = await scan(JSON.stringify(media))
  const reduced = JSON.parse(reduce(
    scanned,
    opts.sensitivity ?? defaults.sensitivity,
    opts.minShotUs ?? defaults.min_shot_us,
    params.src_in_us,
    params.src_out_us,
  )) as ShotReport
  // Every span's opening time is a candidate boundary; the window edges among
  // them are dropped by cutsToTimeline's bound check rather than filtered twice.
  const srcCuts = reduced.shots.map((s) => s.t_start_us)
  return { compositionId: composition.id, cuts: cutsToTimeline(srcCuts, layer, params, composition.fps) }
}

/** Structured refusal for a caller-supplied argument, shaped so the renderer's
 *  `parseCommandError` can name the field and show the detail. */
function refuseArg(field: string, detail: string): never {
  throw new Error(JSON.stringify({ error: 'InvalidArgument', field, detail }))
}

/** Validate a caller-filtered list of source-time boundaries against the
 *  layer's own window: finite numbers, strictly ascending, each strictly
 *  interior. Refuses on the FIRST offender and names its index, because a list
 *  the user assembled row by row is worth pointing at rather than silently
 *  pruning — and because the refusal has to land before any dispatch, so a bad
 *  list is never half applied. */
function validateExplicitCuts(raw: unknown, params: VideoClipParams): number[] {
  if (!Array.isArray(raw))
    refuseArg('cuts_src_us', `cuts_src_us must be an array of source-time microseconds, got ${typeof raw}`)
  const cuts: number[] = []
  for (let i = 0; i < raw.length; i++) {
    const v: unknown = raw[i]
    if (typeof v !== 'number' || !Number.isFinite(v))
      refuseArg('cuts_src_us', `cuts_src_us[${i}] is ${String(v)} — every entry must be a finite number`)
    if (i > 0 && v <= cuts[i - 1])
      refuseArg('cuts_src_us', `cuts_src_us[${i}] (${v}) must be greater than cuts_src_us[${i - 1}] (${cuts[i - 1]}) — the list must ascend strictly`)
    if (v <= params.src_in_us || v >= params.src_out_us)
      refuseArg('cuts_src_us', `cuts_src_us[${i}] (${v}) is outside the clip's source window (${params.src_in_us}, ${params.src_out_us})`)
    cuts.push(v)
  }
  return cuts
}

/** THE canonical cut list, and the only producer of one: an explicit list the
 *  caller reviewed, or the detector's at the given/default parameters. Both
 *  apply verbs go through here, so a split and a mark of the same request
 *  cannot disagree about where the boundaries are. */
async function shotCutList(spec: ShotCutSpec, deps: HybridDeps): Promise<{ compositionId: string; cuts: ShotCut[] }> {
  if (spec.cuts_src_us === undefined || spec.cuts_src_us === null) {
    return resolveShotCuts(spec.layer_id, { sensitivity: spec.sensitivity, minShotUs: spec.min_shot_us }, deps)
  }
  const { layer, params, composition } = resolveShotLayer(spec.layer_id, deps)
  const srcCuts = validateExplicitCuts(spec.cuts_src_us, params)
  return { compositionId: composition.id, cuts: cutsToTimeline(srcCuts, layer, params, composition.fps) }
}

/** Split a VideoClip layer at its shot boundaries in ONE commit (one undo
 *  entry), returning the SURVIVING segment ids in timeline order. No interior
 *  boundary means the clip is a single shot: nothing is dispatched and the
 *  unchanged layer id comes back, so the answer is idempotent rather than an
 *  error.
 *
 *  `discard_segments` rides the same commit, so split-and-discard is still one
 *  undo — and the undo restores the single pre-split layer, not a split clip
 *  missing its takes. */
export async function splitByShotCuts(spec: ShotCutSpec, deps: HybridDeps): Promise<string[]> {
  // No `composition_id` on the dispatch and none wanted: split_layer_multi is
  // layer-addressed, so it derives the scope from the id it is given.
  const { cuts } = await shotCutList(spec, deps)
  // Checked against the CANONICAL list, which is what the indices count over —
  // and checked ahead of the no-op return below, because with no interior
  // boundary the clip is one segment and any set at all names the whole clip.
  // That is a delete, and it has to be refused rather than answered with the
  // untouched layer id.
  let discard: number[] | null = null
  if (spec.discard_segments !== undefined && spec.discard_segments !== null) {
    // A reviewed list arrives validated (ascending, inside the window), so the
    // only way the canonical list is SHORTER is two boundaries snapping onto one
    // composition frame and `cutsToTimeline` keeping one. The caller numbered
    // its rows over the list it sent; past the collapse every index would name
    // a neighbour of the shot the reviewer unchecked. Refused rather than
    // re-mapped, because the reviewer has not seen the merged list.
    if (Array.isArray(spec.cuts_src_us) && cuts.length < spec.cuts_src_us.length) {
      const lost = spec.cuts_src_us.length - cuts.length
      refuseArg('discard_segments',
        `${lost} of the ${spec.cuts_src_us.length} reviewed boundaries fall on the same frame as a neighbour at this composition's rate, so the segments no longer number as the review shows them — raise the minimum shot length above one frame and review again`)
    }
    const parsed = parseDiscardSegments(spec.discard_segments, cuts.length + 1)
    if (!parsed.ok) refuseArg('discard_segments', parsed.detail)
    discard = parsed.value
  }
  if (cuts.length === 0) return [spec.layer_id]
  const r = deps.actor.dispatch('split_layer_multi', {
    layer: spec.layer_id,
    at_t_us_list: cuts.map((c) => c.tUs),
    drop_short_us: spec.drop_short_us ?? null,
    discard_segments: discard,
  })
  if (!r.ok) throw new Error(JSON.stringify(r.error))
  return r.value as string[]
}

/** Materialize a VideoClip layer's shot boundaries as timeline markers in ONE
 *  coalesced commit. Marks go into the CLIP'S composition, the only one their
 *  times are expressed in. Returns the new marker ids; `[]` when there is no
 *  interior boundary.
 *
 *  Every mark is ANCHORED to the clip it was derived from, at the source time
 *  its own cut was detected at. A shot mark asserts "this clip cuts here", so it
 *  has to be a claim about the clip's material rather than about a timeline
 *  instant that happened to coincide once. `reconcileMarkers` then supplies the
 *  two consequences that claim implies for free: trimming past a mark hibernates
 *  it (and re-extending revives it), and deleting the clip takes its marks with
 *  it.
 *
 *  The colour is the `add_markers` arm's shot-marker default, left unpassed on
 *  purpose so one style serves every producer of shot marks. */
export async function markShotCuts(spec: ShotCutSpec, deps: HybridDeps): Promise<string[]> {
  const { compositionId, cuts } = await shotCutList(spec, deps)
  if (cuts.length === 0) return []
  const markers = cuts.map((c, i) => ({ t_us: c.tUs, label: `Cut ${i + 1}`, anchor: { layer: spec.layer_id, src_us: c.srcUs } }))
  const r = deps.actor.dispatch('add_markers', { markers, composition_id: compositionId })
  if (!r.ok) throw new Error(JSON.stringify(r.error))
  return r.value as string[]
}

/** The default colour of a pause mark — amber, and deliberately NOT the
 *  `add_markers` shot blue it would otherwise inherit.
 *
 *  Machine-produced marks are a class of their own next to hand-authored notes,
 *  and within that class the two producers answer different questions: a shot
 *  mark says "the picture changes here", a pause says "nobody is speaking
 *  through here". They routinely sit on the same clip, so the ruler has to keep
 *  them apart at a glance — and hue is the only channel free to do it, since a
 *  region already reads as a bar and a point as an L (`renderer/timeline`
 *  marker lane). */
export const PAUSE_MARKER_COLOR: Rgba = { r: 230, g: 160, b: 40, a: 255 }

/** Detect one clip's pauses and materialize each as a REGION marker in ONE
 *  coalesced commit. Marks go into the SUBJECT'S composition — the only one the
 *  detector's timeline-absolute times mean anything on — so a clip inside a
 *  Group marks the Group, exactly as `markShotCuts` does.
 *
 *  Every mark is ANCHORED to the subject at the source instant its own range
 *  begins, for `markShotCuts`' reason: a pause is a fact about the material,
 *  not about a timeline instant that coincided once. `reconcileMarkers` then
 *  supplies the consequences for free — trimming past a range hibernates its
 *  mark (re-extending revives it), and deleting the clip takes its marks with
 *  it. The region's `end_t_us` follows by the same frame delta, so the span the
 *  detector found survives the follow.
 *
 *  Region rather than point markers, and that is the whole shape of the answer:
 *  a pause has a LENGTH, and marking is the verb that leaves the film exactly
 *  as long as it was — so the length has to be legible on the ruler for a human
 *  to judge it. `removePauses` is the other verb over the same detection, for
 *  when the judging is already done, and it is the one that takes a pad: a mark
 *  always describes the WHOLE pause.
 *
 *  No dispatch at all when nothing was found at the threshold — an empty answer
 *  writes no history entry, so re-tuning and re-running costs no undo steps. */
export async function markPauses(
  spec: { layer_id: string; threshold_db?: number; min_pause_us?: number },
  deps: HybridDeps,
): Promise<string[]> {
  const detect = deps.compute.detectPauses
  if (!detect) throw new Error('mark pauses: pause detection is not available in this build')
  const { subject, params, composition } = resolvePauseTarget(spec.layer_id, deps, 'mark pauses')
  const { pauses } = await detect({
    layer_id: subject.id,
    ...(spec.threshold_db === undefined ? {} : { threshold_db: spec.threshold_db }),
    ...(spec.min_pause_us === undefined ? {} : { min_pause_us: spec.min_pause_us }),
  })
  if (pauses.length === 0) return []
  // The ranges arrive timeline-absolute and clipped to the subject's span, so
  // the anchor's source instant is the inverse of that mapping — at speed 1,
  // the same deferral `cutsToTimeline` records. `t_us`/`end_t_us` are left
  // unsnapped: `applyAddMarker` puts both on the composition grid, and the
  // reconcile in the same commit derives `t_us` back off the anchor through the
  // identical snap, so one snap decides where the bar sits.
  const markers = pauses.map((r) => ({
    t_us: r.t_start_us,
    end_t_us: r.t_end_us,
    label: 'Pause',
    color: PAUSE_MARKER_COLOR,
    anchor: (() => {
      const time = splitExact(contentAt(params, exactTime(r.t_start_us - subject.t_start_us)));
      return { layer: subject.id, src_us: time.whole, ...(time.fraction.num ? { src_fraction: time.fraction } : {}) };
    })(),
  }))
  const res = deps.actor.dispatch('add_markers', { markers, composition_id: composition.id })
  if (!res.ok) throw new Error(JSON.stringify(res.error))
  return res.value as string[]
}

/** What one removal did: the subject's remaining pieces in timeline order, how
 *  many pauses were cut, and how much time went with them (the sum of the
 *  CORES, not of the pauses — the pad stays on the timeline). */
export interface RemovePausesResult {
  surviving_layer_ids: string[]
  removed: number
  removed_us: number
}

/** The answer when nothing is removed. The clip is still there and still whole,
 *  so it is the SURVIVOR — `[]` would say the opposite. `removed: 0` is what
 *  says nothing happened. */
function removedNothing(layerId: string): RemovePausesResult {
  return { surviving_layer_ids: [layerId], removed: 0, removed_us: 0 }
}

/** How much of each pause survives on EACH side when none is asked for, µs.
 *
 *  Erasing a pause outright makes speech breathless and clips the soft word
 *  onsets a 10 ms peak window reads as quiet, so the default keeps a breath
 *  rather than the tightest possible cut; 0 is the explicit way to erase whole.
 *  TWIN of the `/cut-pauses` prompt's stated default (`native/src/mcp/prompts.rs`)
 *  and of the `remove_pauses` tool description — move one, move all three.
 *  Unlike the detection parameters this one is TS's to own: Rust never sees a
 *  pad, because the cut list is built here. */
export const DEFAULT_PAUSE_PAD_US = 100_000

/** Shrink each detected pause to the part a removal actually cuts.
 *
 *  A pause touching the subject's head or tail keeps its pad on the INNER side
 *  only: there is no material outside the clip to breathe into, and the
 *  existing whole-trim rule already discards such a stretch to the clip edge.
 *  A core that collapses is dropped rather than cut as a zero-length hole —
 *  unreachable for an interior pause under the validated `2·pad < min_pause_us`
 *  (`refusePadArgs`), and the honest answer when a caller omitted
 *  `min_pause_us` so the pair could not be checked.
 *
 *  Pure and exported for its own tests: the edge rules are the whole of the
 *  behaviour, and they are invisible in the split dispatch that consumes them. */
export function pauseCores(
  pauses: readonly PauseRegion[],
  padUs: number,
  layer: Pick<Layer, 't_start_us' | 't_end_us'>,
): PauseRegion[] {
  const cores: PauseRegion[] = []
  for (const p of pauses) {
    const start = p.t_start_us <= layer.t_start_us ? p.t_start_us : p.t_start_us + padUs
    const end = p.t_end_us >= layer.t_end_us ? p.t_end_us : p.t_end_us - padUs
    if (end > start) cores.push({ t_start_us: start, t_end_us: end })
  }
  return cores
}

/** The cores as the split can actually take them: interior boundaries on the
 *  composition's frame grid, where every layer edge lives (ADR 0038). Snapping
 *  here rather than leaving it to the split lets a core the snap collapses drop
 *  out, like one the pad collapsed, instead of becoming a zero-length cut. The
 *  head and tail boundaries are the subject's own edges and are left alone. */
function cutGridCores(
  cores: readonly PauseRegion[],
  subject: Pick<Layer, 'id' | 't_start_us' | 't_end_us'>,
  composition: Composition,
): PauseRegion[] {
  const { num, den } = composition.fps
  const onFrame = (t: number): number => snapFrameRound(t, num, den)
  const out: PauseRegion[] = []
  for (const c of cores) {
    const start = c.t_start_us <= subject.t_start_us ? c.t_start_us : onFrame(c.t_start_us)
    const end = c.t_end_us >= subject.t_end_us ? c.t_end_us : onFrame(c.t_end_us)
    if (end > start) out.push({ t_start_us: start, t_end_us: end })
  }
  return out
}

/** Refuse a pad that cannot mean what it says, BEFORE any detection runs — a
 *  refusal that arrives after a cache walk reads as a failure of the detector.
 *
 *  `2 · pad < min_pause_us` is checked only when the caller STATED a minimum:
 *  an omitted one resolves to Rust's default (`native/src/mcp/tools.rs`), and a
 *  number invented at this hop to compare against would be free to disagree
 *  with it. An unchecked pair cannot cut anything wrong either way — every core
 *  it collapses is simply dropped. */
function refusePadArgs(padUs: number, minPauseUs: number | undefined): void {
  if (!Number.isFinite(padUs) || padUs < 0)
    refuseArg('pad_us', `pad_us ${String(padUs)} must be a whole number of microseconds ≥ 0`)
  if (minPauseUs !== undefined && 2 * padUs >= minPauseUs)
    refuseArg('pad_us', `pad_us ${padUs} keeps ${2 * padUs}µs of every pause, which is not less than min_pause_us ${minPauseUs} — nothing would be cut`)
}

/** A reviewed pause list (`remove_pauses { pauses }`) as the cut takes it:
 *  sorted, each inside the subject's span, none overlapping another, and each
 *  long enough that its pad leaves a core to cut. Refused whole otherwise —
 *  a reviewed range that would be dropped is a cut the user approved and did
 *  not get, which no answer may report as done. */
export function reviewedPauses(pauses: readonly PauseRegion[], padUs: number, subject: Pick<Layer, 't_start_us' | 't_end_us'>): PauseRegion[] {
  const sorted = [...pauses].sort((a, b) => a.t_start_us - b.t_start_us)
  for (const [i, p] of sorted.entries()) {
    if (p.t_start_us < subject.t_start_us || p.t_end_us > subject.t_end_us)
      refuseArg('pauses', `pause [${p.t_start_us}, ${p.t_end_us}) lies outside the clip [${subject.t_start_us}, ${subject.t_end_us}) — pass detect_pauses ranges for this layer`)
    const prev = sorted[i - 1]
    if (prev && p.t_start_us < prev.t_end_us)
      refuseArg('pauses', `pauses [${prev.t_start_us}, ${prev.t_end_us}) and [${p.t_start_us}, ${p.t_end_us}) overlap`)
    const kept = (p.t_start_us > subject.t_start_us ? padUs : 0) + (p.t_end_us < subject.t_end_us ? padUs : 0)
    if (p.t_end_us - p.t_start_us <= kept)
      refuseArg('pauses', `pause [${p.t_start_us}, ${p.t_end_us}) is not longer than the ${kept}µs its pad keeps, so nothing of it would be cut — lower pad_us or drop it`)
  }
  return sorted
}

/** Detect one clip's pauses and CUT the CORE of each out, closing the gap
 *  behind itself, in ONE commit. The other verb over `markPauses`' detection:
 *  same compute, same `waiting_waveform` contract, and the same "no dispatch
 *  when nothing was found" — re-tuning the threshold against a live preview
 *  must cost no undo steps whichever button the tuning ends on.
 *
 *  The core, not the pause: `pad_us` stays on each side (`pauseCores`), so
 *  speech keeps its breath and a soft word onset the peak window read as quiet
 *  is not clipped off. The split targets the SUBJECT Audio layer and the linked
 *  picture follows through `split_layer_multi`'s own link fan-out, which is
 *  what makes a cut by sound land on the frame the sound is on.
 *
 *  ONE `split_layer_multi` and not a split followed by deletes, because the
 *  whole promise here is a single undo that restores the clip whole. The op
 *  already carries both halves: `at_t_us_list` says where to cut and
 *  `discard_segments` which of the resulting pieces never existed as far as the
 *  timeline is concerned. `ripple: true` is what makes the discard a REMOVAL
 *  rather than a lift — the doomed pieces go to the ripple as one set, so two
 *  adjacent cores close as the one hole they are and everything downstream
 *  moves once (docs/features.md#ripple-delete).
 *
 *  The cut list is every core boundary STRICTLY inside the clip. A core that
 *  touches the head or the tail contributes no cut on that side, and that is
 *  not an optimization: there is nothing to cut off at a clip's own edge, and a
 *  split there is refused rather than ignored. The segment is discarded whole
 *  instead — dropping the boundary is exactly what makes a leading or trailing
 *  pause one nominal segment rather than an empty one plus a real one.
 *
 *  Which segments to discard is decided by MIDPOINT against the cores rather
 *  than by counting boundaries. The actor re-snaps every cut onto the target's
 *  grid and SKIPS one that no longer lands strictly inside its segment, so a
 *  boundary pair less than a frame apart merges two nominal segments into one;
 *  a midpoint still names the right piece where an index arithmetic over "two
 *  boundaries per core" would name its neighbour.
 *
 *  A clip whose cores cover it end to end names every segment, and
 *  `parseDiscardSegments` refuses that by design — discarding everything is a
 *  delete, not an apply. The refusal arrives here as the actor's
 *  `InvalidArgument` and is passed straight through: the section shows it
 *  inline and the agent reads the field it names.
 *
 *  So do the ripple's own refusals. They are the planner's, raised pre-write:
 *  a clip on another track that STARTS inside a removed core is
 *  `RippleInsideHole`, a link with members on both sides of one is
 *  `RippleLinkStraddles`, a locked downstream lane is `RippleLockedLayer` /
 *  `TrackLocked`, and a mover landing on something that is not moving is
 *  `RippleCollision`. Each names the layer that blocked. The whole commit rolls
 *  back — the clip comes out UNSPLIT, with nothing recorded — so a refusal is
 *  something to fix and re-run, never a half-cut clip to clean up. */
export async function removePauses(
  spec: { layer_id: string; threshold_db?: number; min_pause_us?: number; pad_us?: number; pauses?: PauseRegion[] },
  deps: HybridDeps,
): Promise<RemovePausesResult> {
  const padUs = spec.pad_us ?? DEFAULT_PAUSE_PAD_US
  refusePadArgs(padUs, spec.min_pause_us)
  const { subject, composition } = resolvePauseTarget(spec.layer_id, deps, 'remove pauses')
  let spans: PauseRegion[]
  if (spec.pauses) spans = reviewedPauses(spec.pauses, padUs, subject)
  else {
    const detect = deps.compute.detectPauses
    if (!detect) throw new Error('remove pauses: pause detection is not available in this build')
    const { pauses } = await detect({
      layer_id: subject.id,
      ...(spec.threshold_db === undefined ? {} : { threshold_db: spec.threshold_db }),
      ...(spec.min_pause_us === undefined ? {} : { min_pause_us: spec.min_pause_us }),
    })
    // Zero-length ranges are filtered rather than trusted: they name no segment to
    // discard, so a set of nothing but those would dispatch a split that threw
    // nothing away — an undo entry for an edit the user cannot see. The pad shrink
    // then drops anything else that leaves nothing to cut.
    spans = pauses.filter((r) => r.t_end_us > r.t_start_us)
  }
  const cores = cutGridCores(pauseCores(spans, padUs, subject), subject, composition)
  if (cores.length === 0) return removedNothing(subject.id)

  const seen = new Set<number>()
  const cuts: number[] = []
  for (const core of cores) {
    for (const t of [core.t_start_us, core.t_end_us]) {
      if (t <= subject.t_start_us || t >= subject.t_end_us || seen.has(t)) continue
      seen.add(t)
      cuts.push(t)
    }
  }
  cuts.sort((a, b) => a - b)
  // The nominal segments the actor will number, in the same order: `cuts + 1` of
  // them, spanning the clip end to end.
  const bounds = [subject.t_start_us, ...cuts, subject.t_end_us]
  const discard: number[] = []
  for (let i = 0; i + 1 < bounds.length; i++) {
    const mid = (bounds[i] + bounds[i + 1]) / 2
    if (cores.some((r) => mid > r.t_start_us && mid < r.t_end_us)) discard.push(i)
  }
  const removedUs = cores.reduce((sum, r) => sum + (r.t_end_us - r.t_start_us), 0)
  // Layer-addressed like every other split dispatch, so no `composition_id`: the
  // op derives the scope from the id, and a clip inside a Group ripples the
  // Group's own timeline.
  const res = deps.actor.dispatch('split_layer_multi', {
    layer: subject.id,
    at_t_us_list: cuts,
    discard_segments: discard,
    ripple: true,
  })
  if (!res.ok) throw new Error(JSON.stringify(res.error))
  return { surviving_layer_ids: res.value as string[], removed: cores.length, removed_us: removedUs }
}

/** Run a hybrid tool: Rust compute then TS-actor write.
 *
 *  `import_media` is not an arm: both hosts call the host's `MediaImporter`
 *  (`mediaImport.ts`) directly, and each shapes its typed outcome.
 *
 *  Return-shape contract, and it is the MCP half that constrains it: server.ts
 *  stringifies whatever comes back into one `ToolResult` text block, so an arm
 *  listed in `mcp/mutationTools.ts` `HYBRID_TOOLS` returns a JSON string
 *  (apply_subtitles, synthesize_speech, auto_split_by_shot, remove_pauses).
 *  `drop_shot_markers`, `apply_shot_cuts` and `mark_pauses` have no MCP tool
 *  at all, so they return the object their IPC caller reads directly —
 *  `apply_shot_cuts` a union discriminated by the `mode` it was asked for, since
 *  what the splitting verbs produce (surviving segments) and what a mark
 *  produces (markers) are not the same kind of thing.
 *
 *  The two pause arms sit on opposite sides of that line, and deliberately:
 *  a mark is composable from `detect_pauses` + `add_markers`, so an agent
 *  needs no tool for it, while the cut is one recorded edit no sequence of
 *  advertised tools reproduces.
 *
 *  Several of these arms are reachable from BOTH sides (`router.ts`
 *  `HYBRID_CHANNELS`): the renderer's speech dialogs call `apply_subtitles`
 *  and `synthesize_speech` by name. The shape stays the MCP one either way;
 *  the renderer's typed wrapper parses it (`renderer/ipc/index.ts`).
 *
 *  Throws on a rejected actor write or an unhandled tool. */
export async function runHybrid(tool: string, args: Record<string, unknown>, deps: HybridDeps): Promise<unknown> {
  switch (tool) {
    case 'save_clip_audio': {
      const snapshot = deps.actor.snapshot()
      const layerId = String(args.layer_id ?? '')
      const layer = locateLayer(snapshot, layerId)?.layer
      if (!layer || (layer.params.kind !== 'VideoClip' && layer.params.kind !== 'Audio'))
        refuseArg('layer_id', 'save_clip_audio takes a video or audio clip')
      const source = snapshot.media_pool[layer.params.media]
      if (!source?.path_abs) refuseArg('layer_id', 'the clip’s media file is not available')
      if (!source.metadata.audio) refuseArg('layer_id', 'this media has no audio stream')
      const format = args.format as AudioSaveFormat
      const output = String(args.path ?? '')
      const sources = Object.values(snapshot.media_pool).flatMap((m) => (m.path_abs ? [m.path_abs] : []))
      const problem = outputProblem(output, format, sources, args.overwrite === true)
      if (problem) refuseArg('path', problem)
      const startUs = Math.max(0, Math.round(approximateTime(sourceIn(layer.params))))
      const durationUs = Math.round(approximateTime(sourceOut(layer))) - startUs
      await writeClipAudio({ input: source.path_abs, output, startUs, durationUs, format })
      return JSON.stringify({ path: output, duration_us: durationUs })
    }
    case 'cut_to_beat':
      return cutToBeat(args, deps)
    case 'normalize_loudness':
      return normalizeLoudness(args, deps)
    case 'duck_music':
      return duckMusic(args, deps)
    // The beats of a whole sound file, for the timeline to draw and snap to.
    case 'music_beats': {
      const source = deps.actor.snapshot().media_pool[String(args.mediaId ?? '')]
      if (!source?.path_abs || !source.metadata.audio) refuseArg('mediaId', 'this media has no sound to read')
      const rhythm = await musicAnalyzer(source, deps)<Rhythm>('analyze_rhythm', { src_start_us: 0, src_end_us: source.metadata.duration_us })
      return JSON.stringify({ beats_us: gridFromStart(rhythm.src_beats_us, rhythm.tempo?.period_us, 0), bpm: rhythm.tempo?.bpm ?? null, rhythm: rhythm.rhythm })
    }
    case 'save_captions_srt': {
      const snapshot = deps.actor.snapshot()
      const composition = snapshot.compositions[String(args.composition_id ?? '')] ?? snapshot.compositions[snapshot.root_id]!
      const output = String(args.path ?? '')
      const plain = output.toLowerCase().endsWith('.txt')
      if (!nodePath.isAbsolute(output) || !(plain || output.toLowerCase().endsWith('.srt'))) refuseArg('path', 'captions are saved to an absolute .srt or .txt path')
      const cues = composition.tracks.filter((t) => t.role === 'Caption').flatMap((t) => t.layers)
        .flatMap((l) => (l.params.kind === 'Text' ? [{ start_us: l.t_start_us, end_us: l.t_end_us, text: l.params.content }] : []))
        .sort((a, b) => a.start_us - b.start_us)
      // The byte-order mark makes Windows players read Hebrew as UTF-8.
      await nodeFs.promises.writeFile(output, `\uFEFF${plain ? formatTxt(cues) : formatSrt(cues)}`, 'utf8')
      return JSON.stringify({ path: output, cues: cues.length })
    }
    case 'reverse_clip':
      return reverseClip(args, deps)
    case 'cancel_reverse': {
      const running = reversing.get(String(args.layer_id ?? ''))
      running?.abort()
      return JSON.stringify({ cancelled: running !== undefined })
    }
    case 'freeze_frame': {
      const snapshot = deps.actor.snapshot()
      const layerId = String(args.layer_id ?? args.layer ?? '')
      const mode = (args.mode as FreezeMode | undefined) ?? 'insert'
      const durationUs = (args.duration_us as number | undefined) ?? FREEZE_DEFAULT_US
      const point = freezePoint(snapshot, layerId, Number(args.t_us))
      const clip = locateLayer(snapshot, layerId)!.layer.params as VideoClipParams
      const source = snapshot.media_pool[clip.media]
      const workspace = deps.workspaceDir()
      if (!source?.path_abs) refuseArg('layer_id', 'the clip’s media file is not available')
      if (!workspace) refuseArg('layer_id', 'open a project first')
      if (!deps.mediaImporter) refuseArg('layer_id', 'importing is not available in this session')
      const video = source.metadata.video
      const still = nodePath.join(workspace, 'Media', 'Freeze', `${madeName(source, 'freeze')}-${point.srcUs}.png`)
      // Same source and instant, same picture: reuse the file already there.
      if (!nodeFs.existsSync(still)) {
        await (deps.grabStill ?? grabStill)({
          input: source.path_abs, atUs: point.srcUs, output: still,
          colorMatrix: video?.color_matrix as string | null | undefined, height: video?.height,
          fps: video?.fps_num && video.fps_den ? video.fps_num / video.fps_den : undefined,
        })
      }
      const imported = await deps.mediaImporter.ensureImported(still)
      const result = deps.actor.dispatch('freeze_frame', { layer: layerId, at_t_us: point.atUs, duration_us: durationUs, mode, media: imported.mediaId })
      if (!result.ok) throw new Error(JSON.stringify(result.error))
      return JSON.stringify({ ...(result.value as object), media_id: imported.mediaId, source_us: point.srcUs })
    }
    case 'apply_subtitles':
      // Reached by the agent's tool and by a Subtitle item dropped on the
      // timeline, which passes the drop time as `t_start_us`.
      return applySubtitles(args, deps)
    case 'synthesize_speech': {
      // Atomic: a named track outside the composition refuses before the paid
      // synthesis, and a placement the actor still refuses (an overlap) takes
      // the new pool row back out, so no refusal leaves an orphan voiceover in
      // the pool (M16).
      const composition = scopeComposition(deps.actor.snapshot(), (args.composition_id as string | undefined) ?? null)
      if (args.target_track_id !== undefined && !composition.tracks.some((t) => t.id === args.target_track_id))
        refuseArg('target_track_id', `track ${String(args.target_track_id)} is not in ${args.composition_id ? `composition ${String(args.composition_id)}` : 'the root composition'}`)
      const { media_item, duration_us, cached } = JSON.parse(
        await deps.compute.synthesizeSpeechCompute(JSON.stringify(args)),
      ) as { media_item: MediaItem; duration_us: number; cached: boolean }
      const tStart = (args.t_start_us as number | undefined) ?? composition.duration_us
      const tEnd = tStart + duration_us
      const named = args.target_track_id as string | undefined
      const trackId = named ?? voiceoverLane(composition, tStart, tEnd) ?? null

      // One pool item per content (ADR 0151): a voiceover whose bytes the pool
      // already holds places that item.
      const pooled = Object.values(deps.actor.snapshot().media_pool).find((m) => m.file_hash_blake3 === media_item.file_hash_blake3)
      const mediaId = pooled?.id ?? media_item.id
      if (!pooled) {
        const addR = deps.actor.dispatch('add_media_item', { media: media_item })
        if (!addR.ok) throw new Error(JSON.stringify(addR.error))
      }
      const undoPool = () => { if (!pooled) deps.actor.dispatch('remove_media', { media: media_item.id, force: false }) }
      let lane = trackId
      if (lane === null) {
        const r = deps.actor.dispatch('add_track', { label: 'Voiceover', composition_id: composition.id })
        if (!r.ok) { undoPool(); throw new Error(JSON.stringify(r.error)) }
        lane = r.value as string
      }
      // ONE add_layer carrying role:'voiceover' — the 'audio' arm accepts the
      // optional `role` override (actor.ts), so no separate update_layer_params.
      const layerR = deps.actor.dispatch('add_layer', {
        kind: 'audio', track: lane, media: mediaId, src_in_us: 0, src_out_us: duration_us,
        role: 'voiceover', t_start_us: tStart, t_end_us: tEnd,
      })
      if (!layerR.ok) { undoPool(); throw new Error(JSON.stringify(layerR.error)) }
      // A pooled item's jobs were queued when it entered the pool.
      if (!pooled) await deps.enqueueDerivatives([media_item])
      // The edges as committed: add_layer puts them on frames, and a caller
      // aligns captions and cuts to what it is told here.
      const placed = scopeComposition(deps.actor.snapshot(), composition.id).tracks
        .flatMap((t) => t.layers).find((l) => l.id === layerR.value)!
      // Return a JSON STRING, never the object — runHybrid's result contract.
      return JSON.stringify({ layer_id: layerR.value as string, media_id: mediaId, track_id: lane, t_start_us: placed.t_start_us, t_end_us: placed.t_end_us, cached })
    }
    case 'auto_split_by_shot': {
      // Convenience composite (reproducible with analyze_clip + split_layer):
      // the detector's boundaries for this layer, split in ONE commit
      // (split_layer_multi → single undo). Returns a JSON STRING
      // `{ layer_ids, siblings }` — the new segment ids in timeline order, and
      // each link partner the split cut with its own (`splitSiblings`).
      const layerId = args.layer_id
      if (typeof layerId !== 'string' || layerId.length === 0)
        throw new Error('auto_split_by_shot: layer_id is required')
      const minShotUs = typeof args.min_shot_us === 'number' ? args.min_shot_us : undefined
      // drop_short deletes any resulting segment shorter than min_shot_us as
      // part of the SAME commit — so drop + split are one undo. The tool's own
      // argument is a boolean, so the length it resolves to is decided here.
      const dropShortUs = args.drop_short === true ? (minShotUs ?? shotDefaults(deps).min_shot_us) : undefined
      const before = deps.actor.snapshot()
      const layerIds = await splitByShotCuts({ layer_id: layerId, min_shot_us: minShotUs, drop_short_us: dropShortUs }, deps)
      return JSON.stringify({ layer_ids: layerIds, siblings: splitSiblings(before, deps.actor.snapshot(), layerId, layerIds) })
    }
    case 'drop_shot_markers': {
      // The zero-argument marker entry: apply_shot_cuts in 'mark' mode at the
      // detection defaults, and nothing more — which is why it takes the same
      // path rather than owning a second producer of cut times. Renderer-only
      // (no MCP def), like apply_shot_cuts itself: an agent that wants markers
      // has add_markers, and a second tool over one report would only be a way
      // for the two surfaces to drift.
      const layerId = args.layerId
      if (typeof layerId !== 'string' || layerId.length === 0)
        throw new Error('drop_shot_markers: layerId is required')
      const minShotUs = typeof args.minShotUs === 'number' ? args.minShotUs : undefined
      const ids = await markShotCuts({ layer_id: layerId, min_shot_us: minShotUs }, deps)
      return { markers: ids.length }
    }
    case 'mark_pauses': {
      // The pause entry's write half: detect at the given (or default)
      // parameters and land one region marker per pause. Renderer-only, with no
      // MCP tool of its own — an agent that wants the ranges has `detect_pauses`
      // and `add_markers`, and a second tool over one detection would only be a
      // way for the two surfaces to drift.
      //
      // The count AND the ids: the section's summary names the count, and the
      // ids are what any later "select what I just marked" would need. An
      // object, not the MCP arms' JSON string — nothing stringifies this one.
      const layerId = args.layer_id
      if (typeof layerId !== 'string' || layerId.length === 0)
        throw new Error('mark_pauses: layer_id is required')
      // Left UNDEFINED rather than defaulted here: the detection defaults belong
      // to Rust (`native/src/mcp/tools.rs`), and a number invented at this hop
      // would be free to disagree with the one an omitted parameter resolves to.
      const ids = await markPauses({
        layer_id: layerId,
        ...(typeof args.threshold_db === 'number' ? { threshold_db: args.threshold_db } : {}),
        ...(typeof args.min_pause_us === 'number' ? { min_pause_us: args.min_pause_us } : {}),
      }, deps)
      return { markers: ids.length, marker_ids: ids }
    }
    case 'remove_pauses': {
      // The pause entry's cutting half, and the only pause arm reachable from
      // both surfaces: the section's *Remove pauses* and the agent's tool of the
      // same name land the identical single commit.
      const layerId = args.layer_id
      if (typeof layerId !== 'string' || layerId.length === 0)
        throw new Error('remove_pauses: layer_id is required')
      // Detection parameters left UNDEFINED for `mark_pauses`' reason. `pad_us`
      // is the exception and not an inconsistency: Rust never sees a pad, so
      // `DEFAULT_PAUSE_PAD_US` is the only statement of it there is.
      const reviewed = parseReviewedPauses(args)
      const removed = await removePauses({
        layer_id: layerId,
        ...(typeof args.threshold_db === 'number' ? { threshold_db: args.threshold_db } : {}),
        ...(typeof args.min_pause_us === 'number' ? { min_pause_us: args.min_pause_us } : {}),
        ...(typeof args.pad_us === 'number' ? { pad_us: args.pad_us } : {}),
        ...(reviewed ? { pauses: reviewed } : {}),
      }, deps)
      // A JSON STRING, never the object — runHybrid's MCP result contract. The
      // renderer's typed wrapper parses it back (`renderer/ipc/index.ts`).
      return JSON.stringify(removed)
    }
    case 'apply_shot_cuts': {
      // The reviewed-list channel: one canonical cut list, three verbs over it.
      // Renderer-only, so the answer is an object rather than the MCP arms'
      // string.
      const layerId = args.layer_id
      if (typeof layerId !== 'string' || layerId.length === 0)
        throw new Error('apply_shot_cuts: layer_id is required')
      const mode = args.mode
      if (mode !== 'split' && mode !== 'mark' && mode !== 'discard')
        throw new Error(JSON.stringify({ error: 'InvalidArgument', field: 'mode',
          detail: `mode must be "split", "mark" or "discard", got ${String(args.mode)}` }))
      // `discard` is the only verb that reads the set, and it requires a
      // non-empty one. An absent set reads as empty rather than as "no discard"
      // so that asking for the verb without naming a shot is answered with the
      // verb that means it, instead of quietly splitting.
      const discardSegments = mode === 'discard' ? (args.discard_segments ?? []) : undefined
      if (Array.isArray(discardSegments) && discardSegments.length === 0)
        refuseArg('discard_segments', 'discard needs at least one segment to discard — "split" is the verb that keeps every one')
      const spec: ShotCutSpec = {
        layer_id: layerId,
        cuts_src_us: args.cuts_src_us,
        sensitivity: typeof args.sensitivity === 'number' ? args.sensitivity : undefined,
        min_shot_us: typeof args.min_shot_us === 'number' ? args.min_shot_us : undefined,
        drop_short_us: typeof args.drop_short_us === 'number' ? args.drop_short_us : undefined,
        discard_segments: discardSegments,
      }
      return mode === 'mark'
        ? { mode: 'mark', marker_ids: await markShotCuts(spec, deps) }
        : { mode, layer_ids: await splitByShotCuts(spec, deps) }
    }
    default:
      throw new Error(`runHybrid: unhandled tool ${tool}`)
  }
}
