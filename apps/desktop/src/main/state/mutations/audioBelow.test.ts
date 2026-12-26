import { describe, expect, it } from 'vitest'
import type { Composition, Track } from '../model'
import { newAudioTracks, sinkTracks } from './audioBelow'

const track = (id: string, kinds: string[], role: Track['role'] = null) =>
  ({ id, role, layers: kinds.map((kind, i) => ({ id: `${id}-${i}`, params: { kind } })) }) as unknown as Track
const comp = (...tracks: Track[]) => ({ tracks }) as unknown as Composition

describe('audio tracks under the picture', () => {
  it('moves a track that just became audio-only to the bottom', () => {
    const before = comp(track('a', [], 'ARoll'), track('empty', []))
    const after = comp(track('a', [], 'ARoll'), track('empty', ['Audio']), track('text', ['Text']), track('new', ['Audio']))
    const ids = new Set(newAudioTracks(before, after).map((t) => t.id))
    sinkTracks(after, ids)
    expect(after.tracks.map((t) => t.id)).toEqual(['empty', 'new', 'a', 'text'])
  })

  it('leaves alone a track that already held sound, mixed tracks and role tracks', () => {
    const before = comp(track('kept', ['Audio']))
    const after = comp(track('a', ['Audio'], 'ARoll'), track('kept', ['Audio', 'Audio']), track('mixed', ['VideoClip', 'Audio']))
    expect(newAudioTracks(before, after)).toEqual([])
  })
})
