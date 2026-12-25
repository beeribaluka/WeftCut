// One source frame as a full-resolution PNG, for freeze frame. The bundled
// ffmpeg is on PATH (main/index.ts).
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

export interface StillRequest {
  input: string
  /** Content time, µs (0 = the first frame). */
  atUs: number
  output: string
  /** ffprobe's tags; untagged HD is read as BT.709, as the preview reads it. */
  colorMatrix?: string | null
  height?: number
  fps?: number
}

/** `-ss` returns the first frame at or after its time; the preview shows the
 *  frame at or before it. Aim half a frame ahead of that frame's start. */
export function stillSeekSeconds(atUs: number, fps: number | undefined): number {
  const seconds = atUs / 1e6
  if (!fps || !(fps > 0)) return Math.max(0, seconds)
  return Math.max(0, (Math.floor(seconds * fps + 1e-3) - 0.5) / fps)
}

export function stillArgs(request: StillRequest, seekSeconds: number): string[] {
  const tagged = request.colorMatrix && request.colorMatrix !== 'unknown'
  const matrix = !tagged && (request.height ?? 0) >= 720 ? 'bt709' : 'auto'
  return ['-v', 'error', '-y', '-ss', seekSeconds.toFixed(6), '-i', request.input, '-map', '0:v:0', '-frames:v', '1',
    '-vf', `scale=in_color_matrix=${matrix}:in_range=auto,format=rgb24`, '-c:v', 'png', '-f', 'image2', request.output]
}

const run = (args: string[]): Promise<string> => new Promise((resolve, reject) => {
  execFile('ffmpeg', args, { windowsHide: true, timeout: 120_000 }, (error, _out, stderr) => {
    if (error) reject(new Error(String(stderr || error).slice(0, 300)))
    else resolve(String(stderr))
  })
})

export async function grabStill(request: StillRequest): Promise<void> {
  fs.mkdirSync(path.dirname(request.output), { recursive: true })
  const partial = `${request.output}.${process.pid}.tmp.png`
  try {
    const seek = stillSeekSeconds(request.atUs, request.fps)
    const args = stillArgs({ ...request, output: partial }, seek)
    await run(args)
    // A time past the last frame decodes nothing: decode the tail instead and
    // keep overwriting, so what remains is the last frame.
    if (!fs.existsSync(partial)) {
      const at = args.indexOf('-ss')
      args.splice(at, 2, '-sseof', '-1')
      args.splice(args.indexOf('-frames:v'), 2, '-update', '1')
      await run(args)
    }
    if (!fs.existsSync(partial)) throw new Error(`no frame at ${request.atUs} µs in ${path.basename(request.input)}`)
    fs.renameSync(partial, request.output)
  } finally {
    fs.rmSync(partial, { force: true })
  }
}
