import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { outputProblem, writeClipAudio } from './clipAudio'

describe('save clip audio', () => {
  it('writes the chosen span as WAV and MP3', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-audio-'))
    try {
      const input = path.join(dir, 'in.mp4')
      execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=f=440:d=3', '-f', 'lavfi', '-i', 'color=black:s=64x64:d=3', '-shortest', '-c:a', 'aac', input])
      const seconds = (file: string) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString())
      for (const format of ['wav', 'mp3'] as const) {
        const output = path.join(dir, `out.${format}`)
        await writeClipAudio({ input, output, startUs: 500_000, durationUs: 1_500_000, format })
        expect(seconds(output)).toBeCloseTo(1.5, 1)
      }
      expect(fs.readdirSync(dir).some((n) => n.endsWith('.tmp'))).toBe(false)
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }, 30_000)

  it('never overwrites a source file or an existing file unasked', () => {
    const source = path.resolve('/media/a.wav')
    expect(outputProblem(source, 'wav', [source], true)).toContain('source')
    expect(outputProblem('relative.wav', 'wav', [], false)).toContain('absolute')
    expect(outputProblem(path.resolve('/x/a.mp3'), 'wav', [], false)).toContain('.wav')
  })
})
