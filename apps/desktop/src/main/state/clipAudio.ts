// "Save audio as…": the source sound under one clip, written as WAV or MP3.
// It is the file's own audio — gain, effects, speed and the mix are not applied.
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

export const AUDIO_SAVE_FORMATS = ['wav', 'mp3'] as const
export type AudioSaveFormat = typeof AUDIO_SAVE_FORMATS[number]

export interface ClipAudioRequest { input: string; output: string; startUs: number; durationUs: number; format: AudioSaveFormat }

export function clipAudioArgs(r: ClipAudioRequest): string[] {
  const codec = r.format === 'wav' ? ['-c:a', 'pcm_s16le', '-f', 'wav'] : ['-c:a', 'libmp3lame', '-q:a', '0', '-f', 'mp3']
  return ['-v', 'error', '-y', '-ss', (r.startUs / 1e6).toFixed(6), '-i', r.input, '-t', (r.durationUs / 1e6).toFixed(6),
    '-map', '0:a:0', '-vn', ...codec, r.output]
}

/** Why `output` cannot be written, or null. Source media is never overwritten. */
export function outputProblem(output: string, format: AudioSaveFormat, sources: readonly string[], overwrite: boolean): string | null {
  if (!path.isAbsolute(output)) return 'path must be absolute'
  if (path.extname(output).toLowerCase() !== `.${format}`) return `path must end in .${format}`
  const fold = (p: string) => (process.platform === 'linux' ? path.resolve(p) : path.resolve(p).toLowerCase())
  if (sources.some((s) => fold(s) === fold(output))) return 'path is a source file of this project'
  if (!overwrite && fs.existsSync(output)) return 'the file exists; pass overwrite to replace it'
  return null
}

export function writeClipAudio(request: ClipAudioRequest): Promise<void> {
  const partial = `${request.output}.${process.pid}.tmp`
  return new Promise((resolve, reject) => {
    execFile('ffmpeg', clipAudioArgs({ ...request, output: partial }), { windowsHide: true, timeout: 600_000 }, (error, _out, stderr) => {
      try {
        if (error || !fs.existsSync(partial)) reject(new Error(String(stderr || error).slice(0, 300)))
        else { fs.renameSync(partial, request.output); resolve() }
      } finally {
        fs.rmSync(partial, { force: true })
      }
    })
  })
}
