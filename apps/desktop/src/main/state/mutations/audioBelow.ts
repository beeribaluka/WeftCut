// Sound sits under the picture on the timeline, as in the editors the personal
// build's user knows. A track that becomes audio-only in an edit (new, or empty
// before) moves to the bottom of the stack; audio has no z-order in the picture,
// and a track the user later drags elsewhere stays there.

import type { Composition, Track } from '../model'

function isAudioOnly(t: Track): boolean {
  return t.role === null && t.layers.length > 0 && t.layers.every((l) => l.params.kind === 'Audio')
}

export function newAudioTracks(before: Composition | undefined, after: Composition): Track[] {
  return after.tracks.filter((t) => isAudioOnly(t) && !before?.tracks.some((p) => p.id === t.id && p.layers.length > 0))
}

export function sinkTracks(c: Composition, ids: ReadonlySet<string>): void {
  c.tracks = [...c.tracks.filter((t) => ids.has(t.id)), ...c.tracks.filter((t) => !ids.has(t.id))]
}
