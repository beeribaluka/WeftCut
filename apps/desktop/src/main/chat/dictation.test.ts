import { mkdtemp, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { transcribeDictation } from './dictation'

const wav = () => {
  const bytes = new Uint8Array(46)
  bytes.set([0x52, 0x49, 0x46, 0x46])
  return bytes
}

const deps = async (run: (json: string) => Promise<string>) => ({
  dir: await mkdtemp(path.join(tmpdir(), 'dictation-')),
  speech: () => ({ config: { whisper_cpp: {} }, preferred: 'whisper_cpp', languages: { whisper_cpp: ['he'] } }),
  run,
})

describe('transcribeDictation', () => {
  it('hands the recording and the chosen model to the recognizer, then deletes the file', async () => {
    const run = vi.fn(async () => JSON.stringify({ ok: true, text: 'שלום' }))
    const made = await deps(run)
    await expect(transcribeDictation(made, wav(), 'he-IL')).resolves.toEqual({ ok: true, text: 'שלום' })
    const args = JSON.parse((run.mock.calls[0] as unknown as [string])[0])
    expect(args).toMatchObject({ language: 'he-IL', preferred_backend: 'whisper_cpp', model_languages: { whisper_cpp: ['he'] } })
    expect(await readdir(made.dir)).toEqual([])
  })

  it('refuses anything that is not a recording', async () => {
    const run = vi.fn()
    const made = await deps(run)
    await expect(transcribeDictation(made, 'text', 'he')).resolves.toMatchObject({ ok: false, reason: 'failed' })
    await expect(transcribeDictation(made, new Uint8Array(100), 'he')).resolves.toMatchObject({ ok: false })
    expect(run).not.toHaveBeenCalled()
  })

  it('reports a recognizer that throws, and still deletes the file', async () => {
    const made = await deps(async () => { throw new Error('engine gone') })
    await expect(transcribeDictation(made, wav(), 'he')).resolves.toEqual({ ok: false, reason: 'failed', detail: 'engine gone' })
    expect(await readdir(made.dir)).toEqual([])
  })
})
