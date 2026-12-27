// Speech the person recorded in the chat, turned into text by the
// transcription model chosen in Settings.

import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { DictationResult } from '../../shared/chat.js'

/** Ten minutes of 16 kHz mono 16-bit audio, plus the WAV header. */
export const MAX_DICTATION_BYTES = 10 * 60 * 16_000 * 2 + 44

export interface DictationDeps {
  dir: string
  speech: () => { config: Record<string, unknown>; preferred: string | null; languages?: Record<string, readonly string[]> }
  /** The native recognizer: arguments as JSON in, a `DictationResult` as JSON out. */
  run: (argsJson: string) => Promise<string>
}

export async function transcribeDictation(deps: DictationDeps, wav: unknown, language: unknown): Promise<DictationResult> {
  if (!(wav instanceof Uint8Array) || wav.byteLength <= 44 || wav.byteLength > MAX_DICTATION_BYTES
    || Buffer.from(wav.buffer, wav.byteOffset, 4).toString('latin1') !== 'RIFF') {
    return { ok: false, reason: 'failed', detail: 'Invalid recording' }
  }
  const speech = deps.speech()
  const file = path.join(deps.dir, `dictation-${crypto.randomUUID()}.wav`)
  try {
    await mkdir(deps.dir, { recursive: true })
    await writeFile(file, wav)
    return JSON.parse(await deps.run(JSON.stringify({
      audio_path: file,
      language: typeof language === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(language) ? language : null,
      speech_config: speech.config,
      preferred_backend: speech.preferred === 'auto' ? null : speech.preferred,
      model_languages: speech.languages ?? {},
    }))) as DictationResult
  } catch (error) {
    return { ok: false, reason: 'failed', detail: error instanceof Error ? error.message : String(error) }
  } finally {
    await rm(file, { force: true }).catch(() => {})
  }
}
