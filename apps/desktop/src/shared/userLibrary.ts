// The person's own library, as main keeps it (`main/userLibrary.ts`) and the
// panels show it. A favourite or a recent item is named `<kind>:<id>`.
import type { TextPreset } from './titleDesigns'

export interface UserLibraryView {
  favorites: string[]
  /** Newest first. */
  recent: string[]
  sound_folders: string[]
  text_looks: TextPreset[]
}

export interface LibrarySound {
  name: string
  path: string
  /** The folder it is in, inside the one that was added; empty at its top. */
  inside: string
}

export const LIBRARY_LIMITS = { recent: 24, sounds: 3000, looks: 200, name: 60 } as const

export const EMPTY_LIBRARY: UserLibraryView = { favorites: [], recent: [], sound_folders: [], text_looks: [] }

/** What a panel may ask of the library. */
export type LibraryRequest =
  | { do: 'get' }
  | { do: 'favorite'; key: string; on: boolean }
  | { do: 'used'; key: string }
  | { do: 'add_sound_folder'; folder: string }
  | { do: 'remove_sound_folder'; folder: string }
  | { do: 'sounds'; folder: string }
  | { do: 'remove_look'; id: string }
  | { do: 'add_fonts'; files: string[] }

export interface LibraryReplies {
  get: UserLibraryView
  favorite: UserLibraryView
  used: UserLibraryView
  add_sound_folder: UserLibraryView
  remove_sound_folder: UserLibraryView
  sounds: LibrarySound[]
  remove_look: UserLibraryView
  add_fonts: number
}
