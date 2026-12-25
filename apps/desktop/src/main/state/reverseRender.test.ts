import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { renderReversed, reverseSegments, reverseWindow, segmentFrames, ReverseCancelled, type ReverseRequest } from './reverseRender'

const dirs: string[] = []
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'reverse-test-')); dirs.push(d); return d }
afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }) })

describe('reverse planning', () => {
  it('keeps one second of handles inside the source, on the frame grid', () => {
    expect(reverseWindow(2_000_000, 3_000_000, 10_000_000, 30, 1)).toEqual({ startFrame: 30, frameCount: 90, endUs: 4_000_000 })
    expect(reverseWindow(0, 1_000_000, 1_500_000, 30, 1)).toEqual({ startFrame: 0, frameCount: 45, endUs: 1_500_000 })
  })

  it('bounds a segment by the frames that fit in memory', () => {
    expect(segmentFrames(1920, 1080)).toBeLessThanOrEqual(130)
    expect(segmentFrames(3840, 2160)).toBeLessThanOrEqual(33)
    expect(segmentFrames(64, 64)).toBe(240)
  })

  it('lists the segments from the end of the stretch', () => {
    expect(reverseSegments(10, 25, 10)).toEqual([{ first: 25, count: 10 }, { first: 15, count: 10 }, { first: 10, count: 5 }])
  })
})

/** The grey level of each frame: the source ramps it, 8 steps a frame. */
function levels(file: string): number[] {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', 'scale=1:1,format=gray', '-f', 'rawvideo', 'pipe:1'])
  return [...raw]
}

describe('renderReversed (real ffmpeg)', () => {
  // 30 frames of rising grey and a tone, more than one segment at this size.
  const source = () => {
    const file = path.join(tmp(), 'ramp.mp4')
    execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', "color=c=black:s=1920x1080:r=30:d=6,geq=lum='16+mod(N,200)':cb=128:cr=128",
      '-f', 'lavfi', '-i', 'sine=frequency=440:duration=6', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', file])
    return file
  }
  const request = (input: string, output: string): ReverseRequest => ({
    input, output, startFrame: 15, frameCount: 150, fpsNum: 30, fpsDen: 1, width: 1920, height: 1080, hasAudio: true,
  })

  it('plays exactly the asked frames backwards, across segment joins', async () => {
    const input = source(), output = path.join(tmp(), 'out', 'reversed.mp4')
    const seen: Array<[number, number]> = []
    await renderReversed({ ...request(input, output), onProgress: (done, total) => seen.push([done, total]) })
    const before = levels(input).slice(15, 165)
    const after = levels(output)
    expect(after).toHaveLength(150)
    after.forEach((level, i) => expect(Math.abs(level - before[149 - i]!), `frame ${i}`).toBeLessThanOrEqual(1))
    expect(seen.at(-1)![0]).toBe(seen.at(-1)![1])
    expect(seen.length).toBeGreaterThan(3)
    const streams = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', output]).toString()
    expect(streams).toContain('audio')
    expect(fs.readdirSync(path.dirname(output))).toEqual(['reversed.mp4'])
  }, 60_000)

  it('leaves nothing behind when cancelled', async () => {
    const input = source(), output = path.join(tmp(), 'reversed.mp4')
    const controller = new AbortController()
    const work = () => fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith('weftcut-reverse-')).length
    const before = work()
    await expect(renderReversed({ ...request(input, output), signal: controller.signal, onProgress: (done) => { if (done === 1) controller.abort() } }))
      .rejects.toBeInstanceOf(ReverseCancelled)
    expect(fs.existsSync(output)).toBe(false)
    expect(work()).toBe(before)
  }, 60_000)
})
