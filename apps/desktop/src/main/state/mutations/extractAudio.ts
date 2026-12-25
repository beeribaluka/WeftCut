// "Extract audio": the sound of a video clip as a clip of its own, on its own
// track and free of the picture's link, so it can be moved, trimmed or deleted
// by itself.
import type { AudioParams, Project, Uuid, VideoClipParams } from '../model'
import { CommandFailure } from '../errors'
import type { IdGen } from '../ids'
import { requireLayer } from './helpers'
import { applyAddLayer, applyAddTrack } from './add'
import { applyLinksRemoveMembers, linkedAudioPartner } from './links'
import { applySeparateAudio, audioParams } from './media'

export function applyExtractAudio(p: Project, idGen: IdGen, layerId: Uuid): { layer_id: Uuid } {
  const { comp, track, layer, trackIndex } = requireLayer(p, layerId)
  if (layer.params.kind !== 'VideoClip') throw new CommandFailure({ error: 'WrongLayerKind', layer: layerId, expected: 'VideoClip' })
  if (track.locked) throw new CommandFailure({ error: 'TrackLocked', track: track.id })
  const partner = linkedAudioPartner(comp, layer)
  if (partner) {
    const link = comp.links.find((l) => l.members.includes(partner.id))!
    applyLinksRemoveMembers(p, link.id, [partner.id])
    applySeparateAudio(p, idGen, partner.id)
    return { layer_id: partner.id }
  }
  // No sound on the timeline (imported without it, or deleted since).
  const v = layer.params as VideoClipParams
  if (!p.media_pool[v.media]?.metadata.audio)
    throw new CommandFailure({ error: 'InvalidArgument', field: 'layer_id', detail: 'this video file has no audio stream' })
  const params: AudioParams = { ...audioParams(v.media, v.src_in_us, v.src_out_us), role: 'dialogue' }
  if (v.time_map) params.time_map = v.time_map
  if (v.source_phase) params.source_phase = v.source_phase
  const lane = applyAddTrack(p, idGen, null, trackIndex, comp.id)
  return { layer_id: applyAddLayer(p, idGen, lane, params, layer.t_start_us, layer.t_end_us) }
}
