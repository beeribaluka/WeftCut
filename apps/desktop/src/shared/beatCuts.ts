// Where "Cut to beat" cuts, from the music's own analysis: every Nth beat of
// its grid, kept only where the music hits hard enough for the sensitivity. A
// piece with no steady beat is cut at its hits instead.

export interface MusicAnalysis {
  /** Beat instants from `analyze_rhythm`, source µs. */
  beats_us: readonly number[]
  /** Whether that grid can be trusted (`steady` or `drifting`). */
  steady: boolean
  /** Hits from `analyze_audio` at `onsetThresholdDb(sensitivity)`, source µs. */
  onsets_us: readonly number[]
}

export const BEAT_INTERVALS = [1, 2, 4, 8, 16] as const

/** A hit this close to a beat is that beat's. */
const ON_BEAT_US = 120_000
/** Without a grid, one "beat" is taken to be this long. */
const LOOSE_BEAT_US = 500_000

/** The energy rise a hit needs: 3 dB at full sensitivity, 18 dB at none. */
export const onsetThresholdDb = (sensitivity: number): number => 18 - (15 * sensitivity) / 100

/** The beat grid carried back to the stretch's start: the analysis often
 *  misses a beat that falls on the very first samples, which would shift every
 *  Nth beat by one. */
export function gridFromStart(beats: readonly number[], periodUs: number | undefined, startUs: number): number[] {
  const out = [...beats]
  if (periodUs === undefined || !(periodUs > 0)) return out
  while (out.length > 0 && out[0]! - periodUs >= startUs - ON_BEAT_US) out.unshift(Math.max(startUs, Math.round(out[0]! - periodUs)))
  return out
}

/** Cut instants in the music's source time, ascending. Sensitivity 100 takes
 *  every Nth beat; lower keeps only those with a hit on them. */
export function beatCuts(music: MusicAnalysis, everyBeats: number, sensitivity: number): number[] {
  if (music.steady && music.beats_us.length > 0) {
    const grid = music.beats_us.filter((_, i) => i % everyBeats === 0)
    if (sensitivity >= 100) return grid
    return grid.filter((beat) => music.onsets_us.some((hit) => Math.abs(hit - beat) <= ON_BEAT_US))
  }
  const cuts: number[] = []
  for (const hit of music.onsets_us) {
    const last = cuts.at(-1)
    if (last === undefined || hit - last >= everyBeats * LOOSE_BEAT_US) cuts.push(hit)
  }
  return cuts
}
