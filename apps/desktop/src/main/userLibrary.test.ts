import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { lookRecord } from '../shared/titleDesigns'
import { createUserLibrary, type UserLibrary } from './userLibrary'

let dir: string, library: UserLibrary
const changed = vi.fn()
const nodeFs = {
  exists: (f: string) => fs.existsSync(f), readFile: (f: string) => fs.readFileSync(f, 'utf8'), writeFile: (f: string, t: string) => fs.writeFileSync(f, t),
  mkdirp: (d: string) => { fs.mkdirSync(d, { recursive: true }) }, readDir: (d: string) => fs.readdirSync(d, { withFileTypes: true }), copy: (a: string, b: string) => fs.copyFileSync(a, b),
}
const open = () => createUserLibrary({ fs: nodeFs, file: path.join(dir, 'data', 'library.json'), fontsDir: path.join(dir, 'data', 'Fonts'), changed })
beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'library-')); changed.mockClear(); library = open() })
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }))

describe('user library', () => {
  it('keeps favourites and what was used last across launches', () => {
    library.favorite('look:classic', true)
    library.favorite('look:fire', true)
    library.favorite('look:classic', false)
    library.used('look:fire'); library.used('look:neon'); library.used('look:fire')
    expect(open().get()).toMatchObject({ favorites: ['look:fire'], recent: ['look:fire', 'look:neon'] })
    expect(changed).toHaveBeenCalledTimes(6)
  })

  it('lists a sound folder and the folders inside it, sounds only', () => {
    const sounds = path.join(dir, 'צלילים')
    fs.mkdirSync(path.join(sounds, 'whoosh'), { recursive: true })
    for (const f of ['click.wav', 'notes.txt', '.hidden.mp3', 'whoosh/fast.mp3']) fs.writeFileSync(path.join(sounds, f), '')
    library.addSoundFolder(sounds)
    expect(library.sounds(sounds).map((s) => [s.inside, s.name])).toEqual([['', 'click'], ['whoosh', 'fast']])
    library.removeSoundFolder(sounds)
    expect(fs.existsSync(path.join(sounds, 'click.wav'))).toBe(true)
    expect(() => library.sounds(sounds)).toThrow()
  })

  it('a look saved under a name again replaces it', () => {
    const first = library.saveLook(' שלי ', lookRecord('classic', 80)!)
    const again = library.saveLook('שלי', lookRecord('fire', 80)!)
    expect(again.id).toBe(first.id)
    expect(library.get().text_looks.map((l) => [l.name, l.params.font.family])).toEqual([['שלי', 'Rubik']])
    expect(() => library.saveLook('  ', lookRecord('classic', 80)!)).toThrow()
    expect(library.removeLook(first.id).text_looks).toEqual([])
  })

  it('copies fonts in and leaves other files', () => {
    fs.writeFileSync(path.join(dir, 'Mine.ttf'), 'font'); fs.writeFileSync(path.join(dir, 'a.png'), '')
    expect(library.addFonts([path.join(dir, 'Mine.ttf'), path.join(dir, 'a.png'), path.join(dir, 'gone.otf')])).toBe(1)
    expect(fs.readdirSync(path.join(dir, 'data', 'Fonts'))).toEqual(['Mine.ttf'])
  })

  it('a damaged file reads as empty, field by field', () => {
    fs.mkdirSync(path.join(dir, 'data'))
    const file = path.join(dir, 'data', 'library.json')
    fs.writeFileSync(file, '{ not json')
    expect(library.get()).toEqual({ favorites: [], recent: [], sound_folders: [], text_looks: [] })
    fs.writeFileSync(file, JSON.stringify({ favorites: ['a', 4, 'a'], text_looks: [{ id: 'x' }] }))
    expect(library.get()).toMatchObject({ favorites: ['a'], text_looks: [] })
  })
})
