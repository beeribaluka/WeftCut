import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync, rmSync } from 'node:fs'
import { cp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PROJECT_FILE } from '../shared/projectFile'
import { createProjectLibrary, type ProjectLibrary } from './projectLibrary'
import { createRecentsStore, type RecentsStore } from './recents'
import { BACKUPS_DIR } from './state/autosave'

let home: string
let recents: RecentsStore
let library: ProjectLibrary
let open: string | null
const trash = vi.fn(async (dir: string) => { rmSync(dir, { recursive: true }) })

function project(name: string): string {
  const dir = path.join(home, name)
  mkdirSync(path.join(dir, BACKUPS_DIR), { recursive: true })
  writeFileSync(path.join(dir, PROJECT_FILE), JSON.stringify({
    project_id: 'p1', metadata: { name }, root_id: 'r', kept: { by: 'every operation' },
    compositions: { r: { duration_us: 12_000_000, width: 1080, height: 1920 } },
  }))
  writeFileSync(path.join(dir, 'clip.mp4'), 'media')
  recents.push(dir, name)
  return dir
}
const saved = (dir: string) => JSON.parse(readFileSync(path.join(dir, PROJECT_FILE), 'utf8')) as { project_id: string; metadata: { name: string }; kept: unknown }

beforeEach(() => {
  home = mkdtempSync(path.join(tmpdir(), 'library-'))
  open = null
  trash.mockClear()
  recents = createRecentsStore({
    fs: {
      exists: existsSync, readFile: (p) => readFileSync(p, 'utf8'),
      writeFile: (p, text) => writeFileSync(p, text), mkdirp: (d) => { mkdirSync(d, { recursive: true }) },
    },
    path: path.join(home, 'recents.json'), dir: home,
  })
  library = createProjectLibrary({
    fs: {
      exists: existsSync, readText: (p) => readFileSync(p, 'utf8'), readBytes: (p) => readFileSync(p),
      writeText: (p, text) => writeFileSync(p, text), writeBytes: (p, bytes) => writeFileSync(p, bytes),
      mkdirp: (d) => { mkdirSync(d, { recursive: true }) }, readdir: (d) => readdirSync(d),
      mtimeMs: (p) => statSync(p).mtimeMs, copyDir: (from, to) => cp(from, to, { recursive: true }), remove: (p) => rmSync(p),
    },
    recents, coversDir: path.join(home, 'covers'), trash, openDir: () => open,
  })
})
afterEach(() => rmSync(home, { recursive: true, force: true }))

describe('project library', () => {
  it('lists what each project holds, and marks one whose folder is gone', () => {
    const a = project('Ad')
    const b = project('Gone')
    rmSync(b, { recursive: true })
    const [gone, ad] = library.list()
    expect(gone).toMatchObject({ path: b, missing: true, duration_us: null })
    expect(ad).toMatchObject({ path: a, name: 'Ad', missing: false, duration_us: 12_000_000, width: 1080, height: 1920, cover: null })
  })

  it('renames in the file and the list, keeping everything else', () => {
    const dir = project('Ad')
    library.rename(dir, '  מודעת קיץ ')
    expect(saved(dir)).toMatchObject({ metadata: { name: 'מודעת קיץ' }, kept: { by: 'every operation' } })
    expect(recents.list()[0]!.name).toBe('מודעת קיץ')
    expect(() => library.rename(dir, ' ')).toThrow('name required')
  })

  it('duplicates beside the original under a free name, with its own identity', async () => {
    const dir = project('Ad')
    const first = await library.duplicate(dir, 'copy')
    const second = await library.duplicate(dir, 'copy')
    expect([path.basename(first), path.basename(second)]).toEqual(['Ad copy', 'Ad copy 2'])
    expect(readFileSync(path.join(first, 'clip.mp4'), 'utf8')).toBe('media')
    expect(saved(first).project_id).not.toBe(saved(dir).project_id)
    expect(saved(first).metadata.name).toBe('Ad copy')
    expect(saved(dir).metadata.name).toBe('Ad')
  })

  it('sends a project to the recycle bin and forgets it', async () => {
    const dir = project('Ad')
    await library.trash(dir)
    expect(trash).toHaveBeenCalledExactlyOnceWith(dir)
    expect(recents.list()).toEqual([])
  })

  it('touches neither the open project nor a folder it does not list', async () => {
    const dir = project('Ad')
    open = dir
    expect(() => library.rename(dir, 'x')).toThrow('project is open')
    await expect(library.trash(dir)).rejects.toThrow('project is open')
    await expect(library.trash(home)).rejects.toThrow('unknown project')
    expect(trash).not.toHaveBeenCalled()
    expect(existsSync(dir)).toBe(true)
  })

  it('restores a backup and keeps what it replaced as another backup', () => {
    const dir = project('Ad')
    const old = JSON.stringify({ ...saved(dir), metadata: { name: 'Earlier' } })
    writeFileSync(path.join(dir, BACKUPS_DIR, '20260623T120000000Z.json'), old)
    writeFileSync(path.join(dir, BACKUPS_DIR, 'notes.txt'), 'x')
    expect(library.backups(dir)).toEqual([{ file: '20260623T120000000Z.json', saved_at: '2026-06-23T12:00:00Z' }])
    library.restore(dir, '20260623T120000000Z.json')
    expect(saved(dir).metadata.name).toBe('Earlier')
    const texts = readdirSync(path.join(dir, BACKUPS_DIR)).filter((f) => f.endsWith('.json')).map((f) => readFileSync(path.join(dir, BACKUPS_DIR, f), 'utf8'))
    expect(texts.some((text) => text.includes('"Ad"'))).toBe(true)
    expect(() => library.restore(dir, '../project.json')).toThrow('unknown backup')
  })

  it('keeps a cover for the open project only, outside its folder', () => {
    const dir = project('Ad')
    const jpeg = `data:image/jpeg;base64,${Buffer.from('jpeg').toString('base64')}`
    library.saveCover(jpeg)
    expect(library.list()[0]!.cover).toBeNull()
    open = dir
    library.saveCover('data:text/html;base64,AAAA')
    expect(library.list()[0]!.cover).toBeNull()
    library.saveCover(jpeg)
    expect(library.list()[0]!.cover).toBe(jpeg)
    expect(readdirSync(dir)).not.toContain('covers')
  })
})
