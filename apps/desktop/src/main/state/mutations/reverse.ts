// "Reverse": point a clip (and the sound linked to it) at a reversed copy of
// the stretch it plays, and back. The copy covers source time [a, b) of the
// original, so a source instant `t` of the original is `b - t` in the copy;
// that one rule maps trim windows both ways, after any trim or split since.
// What the original was is kept on the layer, so nothing is lost.
import type { AudioParams, Layer, Project, Uuid, VideoClipParams } from '../model'
import { CommandFailure } from '../errors'
import { sourceIn, sourceOut, writeSourceWindow } from '../../../renderer/layerTiming'
import { approximateTime, exactTime, subtractTime } from '../../../renderer/timeMapping'
import { requireLayer } from './helpers'
import { linkSiblingsExcluding } from './links'

export const REVERSE_AUDIO = ['reverse', 'mute'] as const
export type ReverseAudio = typeof REVERSE_AUDIO[number]

export interface ReverseRecord {
  /** The media the layer played before. */
  media: Uuid
  reversed_media: Uuid
  b_us: number
  /** The sound was muted by this reverse; its earlier state. */
  mute_before?: boolean
}

function refuse(field: string, detail: string): never {
  throw new CommandFailure({ error: 'InvalidArgument', field, detail })
}

export function reverseRecord(layer: Layer): ReverseRecord | null {
  const r = layer.metadata.reverse as ReverseRecord | undefined
  if (!r || (layer.params.kind !== 'VideoClip' && layer.params.kind !== 'Audio')) return null
  // Replacing the source since leaves the record behind: it no longer applies.
  const current = layer.params.media
  return current === r.reversed_media || (r.mute_before !== undefined && current === r.media) ? r : null
}

/** The clip and the linked sound of the same file. Refuses locked members. */
export function reverseTargets(p: Project, layerId: Uuid): { clip: Layer; sounds: Layer[] } {
  const { comp, track, layer } = requireLayer(p, layerId)
  if (layer.params.kind !== 'VideoClip') refuse('layer_id', `reverse takes a video clip; ${layerId} is ${layer.params.kind}`)
  const media = layer.params.media
  const sounds = linkSiblingsExcluding(comp, layerId)
    .map((id) => requireLayer(p, id))
    .filter((s) => s.layer.params.kind === 'Audio' && (s.layer.params.media === media || reverseRecord(s.layer) !== null))
  for (const member of [{ track, layer }, ...sounds]) {
    if (member.track.locked) throw new CommandFailure({ error: 'TrackLocked', track: member.track.id })
    if (member.layer.locked) refuse('layer_id', `layer ${member.layer.id} is locked`)
  }
  return { clip: layer, sounds: sounds.map((s) => s.layer) }
}

export function playedWindow(layer: Layer): { inUs: number; outUs: number } {
  const params = layer.params as VideoClipParams | AudioParams
  return {
    inUs: approximateTime(sourceIn(params)),
    outUs: approximateTime(sourceOut({ params, t_start_us: layer.t_start_us, t_end_us: layer.t_end_us })),
  }
}

/** Move `layer`'s window to the other file, where source time `t` is `b - t`. */
function mirror(p: Project, layer: Layer, media: Uuid, bUs: number): void {
  const params = layer.params as VideoClipParams | AudioParams
  const b = exactTime(bUs)
  const duration = p.media_pool[media]?.metadata.duration_us
  let start = subtractTime(b, sourceOut({ params, t_start_us: layer.t_start_us, t_end_us: layer.t_end_us }))
  let end = subtractTime(b, sourceIn(params))
  // Sound may sit partly past its media (it pads with silence); picture may not,
  // and a probed duration can be a few µs short of the frame grid's.
  const over = duration == null ? 0 : Math.ceil(approximateTime(end) - duration)
  if (over > 0 && approximateTime(start) >= over) {
    start = subtractTime(start, exactTime(over))
    end = subtractTime(end, exactTime(over))
  }
  if (approximateTime(start) < 0) { end = subtractTime(end, start); start = exactTime(0) }
  params.media = media
  writeSourceWindow(params, start, end)
}

/** Markers pinned to an instant of the clip's content stay on that instant. */
function mirrorAnchors(p: Project, layerId: Uuid, bUs: number): void {
  for (const comp of Object.values(p.compositions)) for (const marker of comp.markers) {
    if (marker.anchor?.layer !== layerId) continue
    marker.anchor.src_us = Math.max(0, bUs - marker.anchor.src_us)
    delete marker.anchor.src_fraction
  }
}

export function applyReverseClip(
  p: Project, layerId: Uuid, reversed: Uuid, bUs: number, audio: ReverseAudio,
): { layer_id: Uuid; audio_layer_ids: Uuid[] } {
  if (!REVERSE_AUDIO.includes(audio)) refuse('audio', `audio must be one of ${REVERSE_AUDIO.join(', ')}`)
  const { clip, sounds } = reverseTargets(p, layerId)
  if (reverseRecord(clip)) refuse('layer_id', 'the clip is already reversed')
  const original = (clip.params as VideoClipParams).media
  const held = p.media_pool[reversed]?.metadata.duration_us
  const { inUs, outUs } = playedWindow(clip)
  // Trimmed since the copy was made: the copy no longer covers the clip.
  if (outUs > bUs + 1 || (held != null && bUs - inUs > held + 40_000))
    refuse('layer_id', 'the clip changed while its reversed copy was rendering; reverse it again')
  for (const sound of sounds) {
    const params = sound.params as AudioParams
    if (audio === 'mute') {
      sound.metadata.reverse = { media: original, reversed_media: reversed, b_us: bUs, mute_before: params.mute } satisfies ReverseRecord
      params.mute = true
    } else {
      mirror(p, sound, reversed, bUs)
      sound.metadata.reverse = { media: original, reversed_media: reversed, b_us: bUs } satisfies ReverseRecord
      mirrorAnchors(p, sound.id, bUs)
    }
  }
  mirror(p, clip, reversed, bUs)
  clip.metadata.reverse = { media: original, reversed_media: reversed, b_us: bUs } satisfies ReverseRecord
  mirrorAnchors(p, clip.id, bUs)
  return { layer_id: layerId, audio_layer_ids: sounds.map((s) => s.id) }
}

export function applyUnreverseClip(p: Project, layerId: Uuid): { layer_id: Uuid; audio_layer_ids: Uuid[] } {
  const { clip, sounds } = reverseTargets(p, layerId)
  const record = reverseRecord(clip)
  if (!record) refuse('layer_id', 'the clip is not reversed')
  if (!p.media_pool[record.media]) refuse('layer_id', 'the original media is no longer in the project; import it again')
  const restored: Uuid[] = []
  for (const sound of sounds) {
    const r = reverseRecord(sound)
    if (!r) continue
    if (r.mute_before !== undefined) (sound.params as AudioParams).mute = r.mute_before
    else { mirror(p, sound, r.media, r.b_us); mirrorAnchors(p, sound.id, r.b_us) }
    delete sound.metadata.reverse
    restored.push(sound.id)
  }
  mirror(p, clip, record.media, record.b_us)
  mirrorAnchors(p, clip.id, record.b_us)
  delete clip.metadata.reverse
  return { layer_id: layerId, audio_layer_ids: restored }
}
