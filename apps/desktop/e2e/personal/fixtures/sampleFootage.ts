// Invented footage for the personal specs: short vertical scenes drawn by
// ffmpeg, a beat with a bass line, and a spoken-like tone track with pauses.
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const run = (args: string[], out: string) => { execFileSync(ffmpeg, ['-v', 'error', '-y', ...args, out]); return out }
const H264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p']

/** Two colors of the sky and one of the subject, per scene. */
const SCENES = [
  ['0xf2b705', '0xd9480f', '0xffffff'], ['0x0b7285', '0x99e9f2', '0xffd43b'], ['0x5f3dc4', '0xe599f7', '0xfff3bf'], ['0x2b8a3e', '0xd8f5a2', '0xff6b6b'],
  ['0xc92a2a', '0xffc078', '0xe7f5ff'], ['0x1864ab', '0xa5d8ff', '0xff922b'], ['0x495057', '0xf1f3f5', '0xf03e3e'], ['0xe64980', '0xffdeeb', '0x15aabf'],
] as const

export interface Footage { clips: string[]; music: string; voice: string }

export function makeFootage(dir: string, { count = 8, seconds = 5, size = '720x1280' } = {}): Footage {
  const [w, h] = size.split('x').map(Number) as [number, number]
  const names = ['sunrise', 'sea', 'night-market', 'garden', 'kitchen', 'runner', 'studio', 'balloon']
  const clips = SCENES.slice(0, count).map(([a, b, c], i) => run([
    '-f', 'lavfi', '-i', `gradients=s=${w}x${h}:c0=${a}:c1=${b}:x0=0:y0=0:x1=${w}:y1=${h}:speed=0.015:r=30:d=${seconds}`,
    '-f', 'lavfi', '-i', `color=c=${c}:s=${Math.round(w * 0.42)}x${Math.round(w * 0.42)}:r=30:d=${seconds},format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(hypot(X-W/2,Y-H/2),W/2-2),235,0)'`,
    '-filter_complex', `[0][1]overlay=x='(W-w)/2+${i % 2 ? '-' : ''}${Math.round(w * 0.18)}*sin(t*${1 + i * 0.2})':y='H*0.42-h/2+${Math.round(h * 0.05)}*cos(t*1.7)',drawbox=y=ih*0.78:h=ih*0.22:c=black@0.18:t=fill`,
    '-t', String(seconds), ...H264], path.join(dir, `${names[i]}.mp4`)))
  const length = Math.max(12, count * 4)
  // 120 BPM: a kick on every beat, a softer tick between, a slow bass.
  const music = run(['-f', 'lavfi', '-i',
    `aevalsrc='0.55*sin(2*PI*(48+60*exp(-28*mod(t\\,0.5)))*mod(t\\,0.5))*exp(-9*mod(t\\,0.5))+0.09*sin(2*PI*5200*t)*exp(-60*mod(t+0.25\\,0.5))+0.12*sin(2*PI*(110+27.5*floor(mod(t/2\\,4)))*t)':s=48000:d=${length}`], path.join(dir, 'beat.wav'))
  const voice = run(['-f', 'lavfi', '-i',
    `aevalsrc='if(lt(mod(t\\,3)\\,2.1)\\,0.3*sin(2*PI*(170+22*sin(2*PI*3*t))*t)*(0.55+0.45*sin(2*PI*4.5*t))\\,0)':s=48000:d=${Math.min(length, 12)}`], path.join(dir, 'voice.wav'))
  return { clips, music, voice }
}
