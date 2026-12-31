// What the person keeps for every project: favourites, what they used last,
// their own text looks, the folders their sounds are in and their own fonts.
// Persists <userData>/library.json; imported fonts are files in
// <userData>/Fonts, which the font catalog reads beside the system's.
//
// A damaged file reads as an empty library, field by field, and is written
// whole again at the next change.

import { randomUUID } from 'node:crypto'
import type { Dirent } from 'node:fs'
import path from 'node:path'
import type { TextLookRecord, TextPreset } from '../shared/titleDesigns'
import { LIBRARY_LIMITS, type LibrarySound, type UserLibraryView } from '../shared/userLibrary'

export interface UserLibraryFs {
  exists(file: string): boolean
  readFile(file: string): string
  /** Replaces the file whole. */
  writeFile(file: string, text: string): void
  mkdirp(dir: string): void
  readDir(dir: string): Dirent[]
  copy(from: string, to: string): void
}

export interface UserLibraryDeps { fs: UserLibraryFs; file: string; fontsDir: string; changed(): void }

const SOUND_FILE = /\.(mp3|wav|m4a|aac|flac|ogg|opus|aif|aiff|wma)$/i
const FONT_FILE = /\.(ttf|otf|ttc|otc)$/i
/** Folders inside a sound folder that are read too. */
const SOUND_DEPTH = 3

const strings = (value: unknown): string[] => (Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string' && v !== ''))] : [])
const isLook = (v: unknown): v is TextPreset => {
  const p = v as TextPreset | null
  return !!p && typeof p.id === 'string' && typeof p.name === 'string' && !!p.params?.font?.family && !!p.params.color && Array.isArray(p.effects)
}

export type UserLibrary = ReturnType<typeof createUserLibrary>

export function createUserLibrary({ fs, file, fontsDir, changed }: UserLibraryDeps) {
  const read = (): UserLibraryView => {
    let raw: Record<string, unknown> = {}
    try {
      if (fs.exists(file)) raw = (JSON.parse(fs.readFile(file)) ?? {}) as Record<string, unknown>
    } catch (e) { console.warn('[library] read', e) }
    return {
      favorites: strings(raw['favorites']), recent: strings(raw['recent']).slice(0, LIBRARY_LIMITS.recent),
      sound_folders: strings(raw['sound_folders']), text_looks: Array.isArray(raw['text_looks']) ? raw['text_looks'].filter(isLook) : [],
    }
  }
  const write = (change: Partial<UserLibraryView>): UserLibraryView => {
    const next = { ...read(), ...change }
    fs.mkdirp(path.dirname(file))
    fs.writeFile(file, JSON.stringify(next, null, 2))
    changed()
    return next
  }
  const folderOf = (folder: string): string => {
    if (!read().sound_folders.includes(folder)) throw new Error('This folder is not in the library')
    return folder
  }

  return {
    get: read,
    favorite(key: string, on: boolean): UserLibraryView {
      const rest = read().favorites.filter((k) => k !== key)
      return write({ favorites: on ? [key, ...rest] : rest })
    },
    used(key: string): UserLibraryView {
      return write({ recent: [key, ...read().recent.filter((k) => k !== key)].slice(0, LIBRARY_LIMITS.recent) })
    },
    addSoundFolder(folder: string): UserLibraryView {
      if (!path.isAbsolute(folder)) throw new Error('A sound folder is an absolute path')
      return write({ sound_folders: [...read().sound_folders.filter((f) => f !== folder), folder] })
    },
    /** Forgets the folder; its files stay where they are. */
    removeSoundFolder(folder: string): UserLibraryView {
      return write({ sound_folders: read().sound_folders.filter((f) => f !== folder) })
    },
    sounds(folder: string): LibrarySound[] {
      const out: LibrarySound[] = []
      const walk = (dir: string, inside: string, depth: number): void => {
        let entries: Dirent[]
        try { entries = fs.readDir(dir) } catch { return }
        for (const e of entries) {
          if (out.length >= LIBRARY_LIMITS.sounds) return
          if (e.name.startsWith('.')) continue
          const full = path.join(dir, e.name)
          if (e.isDirectory() && depth < SOUND_DEPTH) walk(full, inside ? `${inside}/${e.name}` : e.name, depth + 1)
          else if (e.isFile() && SOUND_FILE.test(e.name)) out.push({ name: e.name.replace(/\.[^.]+$/, ''), path: full, inside })
        }
      }
      walk(folderOf(folder), '', 0)
      return out.sort((a, b) => a.inside.localeCompare(b.inside) || a.name.localeCompare(b.name))
    },
    /** A look of the same name is replaced. */
    saveLook(name: string, look: TextLookRecord): TextPreset {
      const clean = name.trim().slice(0, LIBRARY_LIMITS.name)
      if (!clean) throw new Error('A saved look needs a name')
      const now = read().text_looks
      const preset: TextPreset = { ...look, id: now.find((p) => p.name === clean)?.id ?? randomUUID(), name: clean }
      const rest = now.filter((p) => p.id !== preset.id)
      if (rest.length >= LIBRARY_LIMITS.looks) throw new Error(`The library holds at most ${LIBRARY_LIMITS.looks} looks`)
      write({ text_looks: [preset, ...rest] })
      return preset
    },
    removeLook(id: string): UserLibraryView {
      return write({ text_looks: read().text_looks.filter((p) => p.id !== id) })
    },
    /** Copies the font files in; answers how many were fonts. */
    addFonts(files: readonly string[]): number {
      const fonts = files.filter((f) => path.isAbsolute(f) && FONT_FILE.test(f) && fs.exists(f))
      if (fonts.length > 0) fs.mkdirp(fontsDir)
      for (const from of fonts) fs.copy(from, path.join(fontsDir, path.basename(from)))
      return fonts.length
    },
  }
}
