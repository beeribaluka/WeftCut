// The reversed copy of one stretch of a video file, for "Reverse". FFmpeg's
// `reverse` filter holds every frame it is given in memory, so the picture is
// reversed in bounded segments, last one first, and the segments joined. Sound
// is small enough to reverse in one pass. The source is only ever read.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** Extra picture kept on each side of the clip, so it can still be trimmed
 *  outward a little, or take a transition, after it is reversed. */
export const REVERSE_HANDLE_US = 1_000_000

/** The source frames to reverse for a clip that plays [inUs, outUs), and the
 *  source time the reversed file counts back from. */
export function reverseWindow(inUs: number, outUs: number, sourceDurationUs: number, fpsNum: number, fpsDen: number): { startFrame: number; frameCount: number; endUs: number } {
  const frames = (us: number) => (us * fpsNum) / (fpsDen * 1e6)
  const total = Math.max(1, Math.round(frames(sourceDurationUs)))
  const startFrame = Math.min(total - 1, Math.floor(frames(Math.max(0, inUs - REVERSE_HANDLE_US)) + 1e-3))
  const endFrame = Math.min(total, Math.ceil(frames(outUs + REVERSE_HANDLE_US) - 1e-3))
  const frameCount = Math.max(1, endFrame - startFrame)
  return { startFrame, frameCount, endUs: Math.round(((startFrame + frameCount) * fpsDen * 1e6) / fpsNum) }
}

export interface ReverseRequest {
  input: string
  output: string
  /** First source frame of the stretch, on the `fps` grid. */
  startFrame: number
  frameCount: number
  fpsNum: number
  fpsDen: number
  width: number
  height: number
  hasAudio: boolean
  signal?: AbortSignal
  onProgress?: (done: number, total: number) => void
}

/** Decoded frames one `reverse` pass may hold. */
export const REVERSE_BUFFER_BYTES = 384 * 1024 * 1024

export function segmentFrames(width: number, height: number): number {
  const frame = Math.max(1, width * height * 1.5)
  return Math.min(240, Math.max(8, Math.floor(REVERSE_BUFFER_BYTES / frame)))
}

/** Segments as [first frame, count], in playing order of the REVERSED file. */
export function reverseSegments(startFrame: number, frameCount: number, size: number): Array<{ first: number; count: number }> {
  const out: Array<{ first: number; count: number }> = []
  for (let end = startFrame + frameCount; end > startFrame; end -= size) {
    const first = Math.max(startFrame, end - size)
    out.push({ first, count: end - first })
  }
  return out
}

export function segmentArgs(r: ReverseRequest, first: number, count: number, output: string): string[] {
  const fps = `${r.fpsNum}/${r.fpsDen}`
  const frame = r.fpsDen / r.fpsNum
  // A quarter frame early: the wanted frame is the first one returned, and its
  // time still rounds to zero on the frame grid.
  const seek = Math.max(0, (first - 0.25) * frame)
  return ['-v', 'error', '-y', '-ss', seek.toFixed(6), '-t', ((count + 2) * frame).toFixed(6), '-i', r.input, '-map', '0:v:0', '-an',
    '-vf', `fps=${fps},trim=end_frame=${count},setpts=PTS-STARTPTS,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p,reverse,setpts=PTS-STARTPTS`,
    '-r', fps, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-bf', '0', '-f', 'mp4', output]
}

export function audioArgs(r: ReverseRequest, output: string): string[] {
  const frame = r.fpsDen / r.fpsNum
  const length = (r.frameCount * frame).toFixed(6)
  // Padded to the picture's length first, so a short stream stays in sync.
  return ['-v', 'error', '-y', '-ss', (r.startFrame * frame).toFixed(6), '-i', r.input, '-map', '0:a:0', '-vn',
    '-af', `apad,atrim=end=${length},asetpts=PTS-STARTPTS,areverse`, '-c:a', 'pcm_s16le', '-f', 'wav', output]
}

export class ReverseCancelled extends Error {
  constructor() { super('reverse was cancelled') }
}

function ffmpeg(args: string[], signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new ReverseCancelled())
    const child = spawn('ffmpeg', args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (d) => { stderr = (stderr + String(d)).slice(-600) })
    const stop = () => { child.kill('SIGKILL') }
    signal?.addEventListener('abort', stop, { once: true })
    child.on('error', reject)
    // `close`, not `exit`: the file handles are released only here, and the
    // temporary folder cannot be removed on Windows before that.
    child.on('close', (code) => {
      signal?.removeEventListener('abort', stop)
      if (signal?.aborted) reject(new ReverseCancelled())
      else if (code === 0) resolve()
      else reject(new Error(stderr.trim().slice(-300) || `ffmpeg exited with ${code}`))
    })
  })
}

export async function renderReversed(r: ReverseRequest): Promise<void> {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'weftcut-reverse-'))
  // Beside the output, so the rename stays on one volume; the work folder's
  // unique name keeps two renders of one output apart.
  const partial = `${r.output}.${path.basename(work)}.partial`
  try {
    const segments = reverseSegments(r.startFrame, r.frameCount, segmentFrames(r.width, r.height))
    const total = segments.length + (r.hasAudio ? 1 : 0) + 1
    let done = 0
    const step = () => r.onProgress?.(++done, total)
    r.onProgress?.(0, total)
    const names: string[] = []
    for (const [i, segment] of segments.entries()) {
      const name = `segment-${String(i).padStart(5, '0')}.mp4`
      await ffmpeg(segmentArgs(r, segment.first, segment.count, path.join(work, name)), r.signal)
      names.push(name)
      step()
    }
    const list = path.join(work, 'segments.txt')
    fs.writeFileSync(list, names.map((n) => `file '${n}'\n`).join(''))
    let audio: string[] = []
    let maps = ['-map', '0:v:0']
    if (r.hasAudio) {
      const wav = path.join(work, 'audio.wav')
      await ffmpeg(audioArgs(r, wav), r.signal)
      audio = ['-i', wav]
      maps = ['-map', '0:v:0', '-map', '1:a:0', '-c:a', 'aac', '-b:a', '320k']
      step()
    }
    fs.mkdirSync(path.dirname(r.output), { recursive: true })
    await ffmpeg(['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, ...audio, ...maps,
      '-c:v', 'copy', '-movflags', '+faststart', '-f', 'mp4', partial], r.signal)
    fs.renameSync(partial, r.output)
    step()
  } finally {
    fs.rmSync(partial, { force: true })
    fs.rmSync(work, { recursive: true, force: true })
  }
}
