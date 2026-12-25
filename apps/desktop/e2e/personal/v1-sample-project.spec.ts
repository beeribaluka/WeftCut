// The Version 1 sample project: 20 s of generated media with video, images,
// masks, keyframes, colour, music, Hebrew titles and captions. It is exported
// and the files are measured, then saved, reopened, undone, and an export is
// cancelled.
import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { Page } from '@playwright/test'
import { launchApp, newProject, summary, tmpDir, invokeCmd } from '../electron/helpers/driver'
import type { WeftcutApi } from '../../src/shared/ipc'

const S = 1_000_000
const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const ffprobe = process.env.FFPROBE || 'ffprobe'
const make = (args: string[], out: string) => { execFileSync(ffmpeg, ['-v', 'error', '-y', ...args, out]); return out }
const probe = (file: string) => JSON.parse(execFileSync(ffprobe, ['-v', 'error', '-count_frames', '-show_entries',
  'stream=codec_type,width,height,r_frame_rate,nb_read_frames:format=duration', '-of', 'json', file]).toString()) as
  { streams: Array<{ codec_type: string; width?: number; height?: number; r_frame_rate: string; nb_read_frames?: string }>; format: { duration: string } }
/** RGB of one pixel of the frame at `t`. */
const pixel = (file: string, t: number, x: number, y: number) =>
  [...execFileSync(ffmpeg, ['-v', 'error', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', `crop=1:1:${x}:${y},format=rgb24`, '-f', 'rawvideo', '-'])]

async function connect(page: Page) {
  const api = await page.evaluate(() => (window as unknown as { api: WeftcutApi }).api.mcp.getInfo()) as { url: string; bearer_token: string }
  const client = new Client({ name: 'sample-e2e', version: '1' }, { capabilities: {} })
  await client.connect(new StreamableHTTPClientTransport(new URL(api.url), { requestInit: { headers: { Authorization: `Bearer ${api.bearer_token}` } } }))
  const call = async <T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 120_000 })
    expect(result.isError, `${name}: ${JSON.stringify(result.content)}`).toBeFalsy()
    return (result.structuredContent ?? JSON.parse((result.content as Array<{ text: string }>)[0]!.text)) as T
  }
  return { client, call }
}
type Call = Awaited<ReturnType<typeof connect>>['call']

async function exported(call: Call, id: string, file: string, preset: string, settings: Record<string, unknown> = {}, range?: [number, number]) {
  const { job_id } = await call<{ job_id: string }>('start_export', { request_id: id, output_path: file, preset_id: preset,
    settings: { encoder_engine: 'native', hw_accel: 'software', ...settings }, ...(range ? { range: { t_start_us: range[0] * S, t_end_us: range[1] * S } } : {}) })
  let state = ''
  for (let i = 0; i < 20 && state !== 'completed' && state !== 'failed'; i++) state = (await call('get_export_status', { job_id, wait_s: 30 })).job.state
  expect(state, id).toBe('completed')
}

const shape = async (page: Page) => (await summary(page)).tracks.map((t) => t.layers.map((l) => ({
  kind: l.kind, start: l.t_start_us, end: l.t_end_us, params: l.params, effects: l.effects.map((e) => ({ kind: e.kind, params: e.params })),
})))

test('the 20 second sample project: export, measure, reopen, undo, cancel', async ({}, info) => {
  test.setTimeout(900_000)
  const dir = tmpDir('weftcut-sample-media-')
  const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p']
  const shot = (name: string, a: string, b: string, seconds: number) => make(['-f', 'lavfi', '-i', `gradients=s=1080x1920:c0=${a}:c1=${b}:x0=0:y0=0:x1=1080:y1=1920:speed=0.015:r=30:d=${seconds}`,
    '-vf', 'drawbox=x=290:y=760:w=500:h=500:color=white@0.85:t=fill,drawbox=x=380:y=850:w=320:h=320:color=black@0.35:t=fill', ...enc], path.join(dir, name))
  const beans = shot('shot-coffee.mp4', '0x3b2314', '0xb5763c', 8)
  const bake = shot('shot-pastry.mp4', '0xc2571a', '0xf2c14e', 6)
  const morning = shot('shot-morning.mp4', '0x14507a', '0x6ec6c1', 6)
  // A white flash and a 2 kHz beep, both at 1.0 s of this clip.
  const sync = make(['-f', 'lavfi', '-i', 'color=c=0x202830:s=1080x1920:r=30:d=4', '-f', 'lavfi', '-i', 'aevalsrc=0.8*sin(2*PI*2000*t)*between(t\\,1\\,1.1):s=48000:d=4',
    '-vf', "drawbox=x=0:y=0:w=1080:h=1920:color=white:t=fill:enable='between(t,0.999,1.099)'", ...enc, '-c:a', 'aac', '-b:a', '192k'], path.join(dir, 'shot-sync.mp4'))
  // A low chord with a soft pulse twice a second.
  const music = make(['-f', 'lavfi', '-i', 'aevalsrc=0.12*sin(2*PI*110*t)+0.08*sin(2*PI*165*t)+0.06*sin(2*PI*220*t)+0.25*sin(2*PI*440*t)*exp(-25*mod(t\\,0.5)):s=48000:d=22'], path.join(dir, 'music.wav'))
  const product = make(['-f', 'lavfi', '-i', 'color=c=black@0.0:s=600x600:d=1,format=rgba', '-vf',
    'drawbox=x=150:y=150:w=300:h=360:color=0xf5efe6:t=fill:replace=1,drawbox=x=450:y=230:w=80:h=180:color=0xf5efe6:t=40:replace=1,drawbox=x=150:y=250:w=300:h=110:color=0xd62839:t=fill', '-frames:v', '1'], path.join(dir, 'product.png'))

  const userDataDir = tmpDir('weftcut-sample-userdata-')
  const parent = tmpDir('weftcut-sample-project-')
  const out = tmpDir('weftcut-sample-out-')
  const report: string[] = []
  let { app, page } = await launchApp({ userDataDir, locale: 'he-IL' })
  const project = path.join(parent, 'sample-v1')
  let saved: unknown
  try {
    const { client, call } = await connect(page)
    await newProject(page, { parentFolder: parent, name: 'sample-v1', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    const imported = await call('import_media', { paths: [beans, bake, morning, sync, music, product] })
    const [beansM, bakeM, morningM, syncM, musicM, productM] = imported.media.map((m: any) => m.media_id)

    const video = (media_id: string, from: number, to: number, audio: 'linked' | 'none' = 'none') => ({ t_start_us: from * S, t_end_us: to * S, content: { kind: 'video', media_id, src_in_us: 0, audio } })
    const first = await call('add_layers', { layers: [video(beansM, 0, 6)] })
    const [a, lane] = [first.layers[0].layer_id, first.layers[0].track_id]
    const rest = await call('add_layers', { layers: [{ ...video(bakeM, 6, 11), track_id: lane }, { ...video(morningM, 11, 16), track_id: lane }] })
    const [b, c] = rest.layers.map((l: any) => l.layer_id)
    await call('add_layers', { layers: [{ ...video(syncM, 16, 20, 'linked'), track_id: lane }] })
    const song = (await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 20 * S, content: { kind: 'audio', media_id: musicM, src_in_us: 0 } }] })).layers[0].layer_id
    await call('update_layer_params', { layer_id: song, patch: { kind: 'Audio', fade_in_us: S / 2, fade_out_us: 2 * S } })

    // Keyframes, colour, a mask and a transition.
    for (const param_key of ['scale_x', 'scale_y']) await call('set_param_track', { layer_id: a, param_key, track: { mode: 'Keyframed', value: [{ t_us: 0, value: 1 }, { t_us: 5_966_667, value: 1.12 }] } })
    await call('add_effect', { layer_id: a, kind: 'temperature', params: { amount: 25 } })
    await call('add_effect', { layer_id: b, kind: 'saturation', params: { amount: 20 } })
    await call('add_effect', { layer_id: c, kind: 'contrast', params: { amount: 15 } })
    await call('add_effect', { layer_id: c, kind: 'mask_ellipse', params: { width: 0.95, height: 0.8, feather: 0.15 } })
    await call('add_transition', { from_layer_id: b, to_layer_id: c, duration_us: S / 2, placement: 'extend' })
    const cup = (await call('add_layers', { layers: [{ t_start_us: 11 * S, t_end_us: 16 * S, content: { kind: 'image', media_id: productM }, transform: { x: 540, y: 1500 } }] })).layers[0].layer_id
    await call('set_param_track', { layer_id: cup, param_key: 'y', track: { mode: 'Keyframed', value: [{ t_us: 11 * S, value: 1750 }, { t_us: 12 * S, value: 1480 }] } })
    await call('set_param_track', { layer_id: cup, param_key: 'rotation_deg', track: { mode: 'Keyframed', value: [{ t_us: 12 * S, value: -8 }, { t_us: 15 * S, value: 8 }] } })

    // Hebrew titles with three entrances, and word-highlighted captions.
    const title = async (content: string, from: number, to: number, intro: string) => {
      const id = (await call('add_layers', { layers: [{ t_start_us: from * S, t_end_us: to * S, content: { kind: 'text', content }, transform: { x: 540, y: 380 } }] })).layers[0].layer_id
      await call('update_layer_params', { layer_id: id, patch: { kind: 'Text', intro, font_size_px: 92, outline_width: 6, box_w: 960 } })
    }
    await title('מבצע 50% הנחה!', 0.5, 3.5, 'Pop')
    await title('חדש: iPhone 17 Pro, רק היום', 6.5, 9.5, 'WordReveal')
    await title('(עד 3 יחידות) ב-₪199.90', 11.5, 15, 'BlurIn')
    const words = ['קפה', 'טרי.', 'מאפה', 'חם.', 'בוקר', 'טוב!'].map((text, i) => ({ text, t_start_us: 3 * S + i * 500_000, t_end_us: 3 * S + (i + 1) * 500_000 }))
    await call('apply_transcripts', { transcripts: [{ word_timing: 'exact', segments: [{ text: words.map((w) => w.text).join(' '), t_start_us: 3 * S, t_end_us: 6 * S, words }] }] })
    await call('set_caption_highlight', { highlight_color: { r: 255, g: 214, b: 0, a: 255 } })

    // The full file, then short ranges for the other sizes and rates.
    const main = path.join(out, 'sample-1080x1920.mp4')
    await exported(call, 'full', main, 'builtin:vertical', { fps: 30 })
    const full = probe(main)
    const v = full.streams.find((s) => s.codec_type === 'video')!
    expect([v.width, v.height, v.r_frame_rate, v.nb_read_frames]).toEqual([1080, 1920, '30/1', '600'])
    expect(Number(full.format.duration)).toBeCloseTo(20, 1)
    expect(full.streams.some((s) => s.codec_type === 'audio')).toBe(true)
    report.push(`1080x1920: ${v.width}x${v.height} ${v.r_frame_rate}, ${v.nb_read_frames} frames, ${full.format.duration} s, audio present`)

    // Sync: the flash frame and the beep's onset.
    const luma = spawnSync(ffmpeg, ['-ss', '16.5', '-t', '1', '-i', main, '-vf', 'signalstats,metadata=print:key=lavfi.signalstats.YAVG', '-f', 'null', '-']).stderr.toString()
    const bright = [...luma.matchAll(/pts_time:([\d.]+)[\s\S]*?YAVG=([\d.]+)/g)].find((m) => Number(m[2]) > 200)!
    const flashAt = 16.5 + Number(bright[1])
    const quiet = spawnSync(ffmpeg, ['-i', main, '-vn', '-af', 'highpass=f=1500,highpass=f=1500,silencedetect=n=-30dB:d=0.2', '-f', 'null', '-']).stderr.toString()
    const beepAt = Number(/silence_end: ([\d.]+)/.exec(quiet)![1])
    report.push(`sync at 17.0 s: flash ${flashAt.toFixed(3)} s, beep ${beepAt.toFixed(3)} s`)
    expect(Math.abs(flashAt - 17)).toBeLessThan(0.04)
    expect(Math.abs(beepAt - flashAt)).toBeLessThan(0.05)
    for (const t of [1.5, 4.2, 7.5, 9, 12.5, 14, 17.05, 19.5]) make(['-ss', String(t), '-i', main, '-frames:v', '1', '-vf', 'scale=360:640'], info.outputPath(`frame-${t}.png`))

    const fast = path.join(out, 'sample-60fps.mp4')
    await exported(call, 'fast', fast, 'builtin:vertical', { fps: 60 }, [0, 2])
    const f = probe(fast).streams.find((s) => s.codec_type === 'video')!
    expect([f.r_frame_rate, f.nb_read_frames]).toEqual(['60/1', '120'])
    const slow = path.join(out, 'sample-24fps.mp4')
    await exported(call, 'slow', slow, 'builtin:vertical', { fps: 24 }, [0, 2])
    expect(probe(slow).streams.find((s) => s.codec_type === 'video')!.r_frame_rate).toBe('24/1')

    const square = path.join(out, 'sample-square.mp4')
    await exported(call, 'square', square, 'builtin:square', { framing: 'fill' }, [0, 2])
    const q = probe(square).streams.find((s) => s.codec_type === 'video')!
    expect([q.width, q.height]).toEqual([1080, 1080])
    expect(Math.max(...pixel(square, 1, 5, 540))).toBeGreaterThan(30)
    const wide = path.join(out, 'sample-landscape.mp4')
    await exported(call, 'wide', wide, 'builtin:landscape', { framing: 'fit' }, [0, 2])
    const w = probe(wide).streams.find((s) => s.codec_type === 'video')!
    expect([w.width, w.height]).toEqual([1920, 1080])
    expect(Math.max(...pixel(wide, 1, 100, 540)), 'left bar is black').toBeLessThan(10)
    expect(Math.max(...pixel(wide, 1, 960, 540)), 'centre has picture').toBeGreaterThan(30)
    const custom = path.join(out, 'sample-custom.mp4')
    await exported(call, 'custom', custom, 'builtin:match', { resolution_width: 720, resolution_height: 1280, fps: 25, quality: 'custom', custom_bitrate: 3_000_000 }, [0, 2])
    const k = probe(custom).streams.find((s) => s.codec_type === 'video')!
    expect([k.width, k.height, k.r_frame_rate]).toEqual([720, 1280, '25/1'])
    make(['-ss', '1', '-i', square, '-frames:v', '1', '-vf', 'scale=360:360'], info.outputPath('square.png'))
    make(['-ss', '1', '-i', wide, '-frames:v', '1', '-vf', 'scale=640:360'], info.outputPath('landscape.png'))
    report.push('60 fps (120 frames in 2 s), 24 fps, 1080x1080 fill, 1920x1080 fit (black side bars), custom 720x1280@25: pass')

    // Undo and redo of one action.
    const before = await shape(page)
    await call('delete_layers', { layer_ids: [cup] })
    const without = await shape(page)
    expect(without).not.toEqual(before)
    await call('undo')
    expect(await shape(page)).toEqual(before)
    await call('redo')
    expect(await shape(page)).toEqual(without)
    await call('undo')
    report.push('undo/redo: pass')

    // A cancelled export leaves no file behind and does not block the next edit.
    const gone = path.join(out, 'cancelled.mp4')
    const listed = readdirSync(out).sort()
    const { job_id } = await call('start_export', { request_id: 'cancel', output_path: gone, preset_id: 'builtin:vertical', settings: { encoder_engine: 'native', hw_accel: 'software' } })
    await new Promise((r) => setTimeout(r, 4000))
    await call('cancel_export', { job_id })
    let state = ''
    for (let i = 0; i < 10 && !['cancelled', 'completed', 'failed'].includes(state); i++) state = (await call('get_export_status', { job_id, wait_s: 10 })).job.state
    expect(state).toBe('cancelled')
    expect(existsSync(gone)).toBe(false)
    expect(readdirSync(out).sort()).toEqual(listed)
    await call('update_layer_params', { layer_id: cup, patch: { kind: 'ImageOverlay', flip_h: true } })
    await call('undo')
    report.push('cancelled export: state cancelled, no output or temp file in the folder, editing works after it: pass')

    saved = await shape(page)
    await page.screenshot({ path: info.outputPath('editor-he.png') })
    await invokeCmd(page, 'project_save')
    // Kept for a person to watch and open: WEFTCUT_SAMPLE_OUT=<folder>.
    const keep = process.env.WEFTCUT_SAMPLE_OUT
    if (keep) {
      cpSync(main, path.join(keep, 'sample-1080x1920.mp4'))
      cpSync(project, path.join(keep, 'sample-v1'), { recursive: true })
      cpSync(dir, path.join(keep, 'media'), { recursive: true })
    }
    await client.close()
  } finally {
    await app.close()
  }

  ;({ app, page } = await launchApp({ userDataDir, locale: 'he-IL' }))
  try {
    const { client, call } = await connect(page)
    await call('open_project', { path: project })
    await expect.poll(async () => (await summary(page)).tracks.length).toBeGreaterThan(0)
    expect(await shape(page)).toEqual(saved)
    report.push('save, close, reopen: the timeline is identical: pass')
    await client.close()
  } finally {
    await app.close()
    writeFileSync(info.outputPath('report.txt'), `${report.join('\n')}\nproject=${project}\nout=${out}\n`)
    console.log(report.join('\n'))
  }
})
