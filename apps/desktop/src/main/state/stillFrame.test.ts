import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { grabStill, stillArgs, stillSeekSeconds } from './stillFrame'

describe('still frames', () => {
  it('aims at the frame the preview shows', () => {
    expect(stillSeekSeconds(1_000_000, 30)).toBeCloseTo(29.5 / 30)
    expect(stillSeekSeconds(1_020_000, 30)).toBeCloseTo(29.5 / 30)
    expect(stillSeekSeconds(0, 30)).toBe(0)
  })

  it('reads untagged HD as BT.709 and keeps tags otherwise', () => {
    const filter = (extra: object) => {
      const args = stillArgs({ input: 'i', atUs: 0, output: 'o', ...extra }, 0)
      return args[args.indexOf('-vf') + 1]
    }
    expect(filter({ height: 1080 })).toContain('in_color_matrix=bt709')
    expect(filter({ height: 480 })).toContain('in_color_matrix=auto')
    expect(filter({ height: 1080, colorMatrix: 'smpte170m' })).toContain('in_color_matrix=auto')
  })

  it('writes the exact frame at the source size, also past the end', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'still-'))
    try {
      // One second: red for the first half, blue for the second.
      const clip = path.join(dir, 'clip.mp4')
      execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=red:s=320x240:r=30:d=0.5', '-f', 'lavfi', '-i', 'color=blue:s=320x240:r=30:d=0.5',
        '-filter_complex', '[0][1]concat=n=2:v=1[v]', '-map', '[v]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', clip])
      const pixel = (png: string) => [...execFileSync('ffmpeg', ['-v', 'error', '-i', png, '-vf', 'crop=1:1:10:10', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])]
      for (const [atUs, channel] of [[14 / 30 * 1e6, 0], [15 / 30 * 1e6, 2], [5_000_000, 2]] as const) {
        const output = path.join(dir, `${Math.round(atUs)}.png`)
        await grabStill({ input: clip, atUs: Math.round(atUs), output, height: 240, fps: 30 })
        const rgb = pixel(output)
        expect(rgb[channel]).toBeGreaterThan(200)
        expect(rgb[2 - channel]).toBeLessThan(60)
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }, 30_000)
})
