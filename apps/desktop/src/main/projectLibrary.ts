// What the home screen shows and does with projects that are not open: their
// details and cover, rename, duplicate, move to the recycle bin, and the
// automatic backups. The projects themselves are ordinary folders; the list is
// the recents store's. Covers live in the profile, never in the project.

import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { PROJECT_FILE } from '../shared/projectFile'
import { BACKUPS_DIR } from './state/autosave'
import type { ProjectBackup, ProjectCard } from '../shared/projectLibrary'
import type { RecentsStore } from './recents'

export interface ProjectLibraryFs {
  exists(file: string): boolean
  readText(file: string): string
  readBytes(file: string): Uint8Array
  /** Replaces the file whole. */
  writeText(file: string, text: string): void
  writeBytes(file: string, bytes: Uint8Array): void
  mkdirp(dir: string): void
  readdir(dir: string): string[]
  mtimeMs(file: string): number
  copyDir(from: string, to: string): Promise<void>
  remove(file: string): void
}

export interface ProjectLibraryDeps {
  fs: ProjectLibraryFs
  recents: RecentsStore
  coversDir: string
  trash: (dir: string) => Promise<void>
  /** The open project's folder, which none of the operations here may touch. */
  openDir: () => string | null
}

interface StoredProject {
  project_id: string
  metadata: { name: string; modified_at?: string }
  root_id: string
  compositions: Record<string, { duration_us?: number; width?: number; height?: number }>
}

const COVER_MAX_BYTES = 2_000_000
/** `<UTC stamp>.json`, as autosave names them; nothing else is offered. */
const BACKUP_NAME = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})\d*Z\.json$/

export class ProjectLibraryError extends Error {}

export function createProjectLibrary({ fs, recents, coversDir, trash, openDir }: ProjectLibraryDeps) {
  const projectFile = (dir: string) => path.join(dir, PROJECT_FILE)
  const coverFile = (dir: string) => path.join(coversDir, `${createHash('sha256').update(path.resolve(dir)).digest('hex').slice(0, 32)}.jpg`)

  function read(dir: string): StoredProject {
    const parsed = JSON.parse(fs.readText(projectFile(dir))) as StoredProject
    if (typeof parsed?.metadata?.name !== 'string') throw new ProjectLibraryError('not a project')
    return parsed
  }
  /** Only a folder on the recents list is ever changed from here. */
  function listed(dir: string): void {
    if (!recents.list().some((entry) => entry.path === dir)) throw new ProjectLibraryError('unknown project')
    if (openDir() !== null && path.resolve(openDir()!) === path.resolve(dir)) throw new ProjectLibraryError('project is open')
  }
  function cover(dir: string): string | null {
    const file = coverFile(dir)
    if (!fs.exists(file)) return null
    try { return `data:image/jpeg;base64,${Buffer.from(fs.readBytes(file)).toString('base64')}` } catch { return null }
  }

  return {
    list(): ProjectCard[] {
      return recents.list().map((entry) => {
        const card: ProjectCard = { ...entry, missing: true, modified_at: null, duration_us: null, width: null, height: null, cover: null }
        if (!fs.exists(projectFile(entry.path))) return card
        card.missing = false
        card.cover = cover(entry.path)
        try {
          const project = read(entry.path)
          const root = project.compositions[project.root_id]
          card.name = project.metadata.name
          card.modified_at = new Date(fs.mtimeMs(projectFile(entry.path))).toISOString()
          card.duration_us = root?.duration_us ?? null
          card.width = root?.width ?? null
          card.height = root?.height ?? null
        } catch { /* an unreadable project keeps its recents row; opening it says why */ }
        return card
      })
    },

    rename(dir: string, name: string): void {
      const next = name.trim()
      if (next === '') throw new ProjectLibraryError('name required')
      listed(dir)
      const project = read(dir)
      project.metadata.name = next
      fs.writeText(projectFile(dir), JSON.stringify(project, null, 2))
      recents.rename(dir, next)
    },

    /** Copies the folder beside itself under a free name and lists the copy. */
    async duplicate(dir: string, suffix: string): Promise<string> {
      listed(dir)
      const project = read(dir)
      const label = suffix.replace(/[\\/:*?"<>|]/g, '').trim() || 'copy'
      let target = ''
      for (let n = 1; ; n++) {
        target = path.join(path.dirname(dir), `${path.basename(dir)} ${label}${n === 1 ? '' : ` ${n}`}`)
        if (!fs.exists(target)) break
      }
      await fs.copyDir(dir, target)
      project.project_id = randomUUID()
      project.metadata.name = path.basename(target).startsWith(project.metadata.name) ? path.basename(target) : `${project.metadata.name} ${label}`
      fs.writeText(projectFile(target), JSON.stringify(project, null, 2))
      if (fs.exists(coverFile(dir))) { try { fs.writeBytes(coverFile(target), fs.readBytes(coverFile(dir))) } catch { /* a cover is optional */ } }
      recents.push(target, project.metadata.name)
      return target
    },

    /** The folder goes to the system's recycle bin, from where it can come back. */
    async trash(dir: string): Promise<void> {
      listed(dir)
      if (fs.exists(dir)) await trash(dir)
      recents.remove(dir)
      try { if (fs.exists(coverFile(dir))) fs.remove(coverFile(dir)) } catch { /* a leftover cover is harmless */ }
    },

    backups(dir: string): ProjectBackup[] {
      const folder = path.join(dir, BACKUPS_DIR)
      if (!fs.exists(folder)) return []
      return fs.readdir(folder).flatMap((file) => {
        const m = BACKUP_NAME.exec(file)
        return m ? [{ file, saved_at: `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` }] : []
      }).sort((a, b) => (a.file < b.file ? 1 : -1))
    },

    /** Puts a backup in the project file's place. What was there becomes a
     *  backup itself first, so a restore can be taken back. */
    restore(dir: string, file: string): void {
      listed(dir)
      if (!BACKUP_NAME.test(file)) throw new ProjectLibraryError('unknown backup')
      const text = fs.readText(path.join(dir, BACKUPS_DIR, file))
      if (typeof (JSON.parse(text) as StoredProject)?.metadata?.name !== 'string') throw new ProjectLibraryError('not a project')
      const stamp = new Date().toISOString().replace(/[-:.]/g, '')
      if (fs.exists(projectFile(dir))) fs.writeText(path.join(dir, BACKUPS_DIR, `${stamp}.json`), fs.readText(projectFile(dir)))
      fs.writeText(projectFile(dir), text)
    },

    /** The open project's cover: a small JPEG of what its player shows. */
    saveCover(dataUrl: string): void {
      const dir = openDir()
      const base64 = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)?.[1]
      if (dir === null || !base64 || base64.length > COVER_MAX_BYTES) return
      fs.mkdirp(coversDir)
      fs.writeBytes(coverFile(dir), Buffer.from(base64, 'base64'))
    },
  }
}

export type ProjectLibrary = ReturnType<typeof createProjectLibrary>
