// The caption look picked in the gallery. It is applied to the captions there
// are, and kept so that the next transcription comes out the same way.

import { create } from 'zustand'
import type { CaptionStylePatch } from '../ipc'

export type CaptionChoice = Pick<CaptionStylePatch, 'style' | 'font_family' | 'intro' | 'word_motion'>

const KEY = 'weftcut.captionChoice'

function stored(): CaptionChoice {
  try {
    const value = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') as CaptionChoice
    return typeof value === 'object' && value !== null ? value : {}
  } catch {
    return {}
  }
}

export const useCaptionChoice = create<{ choice: CaptionChoice; pick(change: CaptionChoice): void }>((set, get) => ({
  choice: stored(),
  pick(change) {
    // A whole style brings its own font and entrance, so it replaces the rest.
    const choice = change.style ? { style: change.style } : { ...get().choice, ...change }
    globalThis.localStorage?.setItem(KEY, JSON.stringify(choice))
    set({ choice })
  },
}))
