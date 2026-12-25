// The eight prompt requests of Version 1, run as an agent would run them: real
// MCP calls over the app's server on a generated sample project. Each request's
// calls, the timeline it left and its verdict are written to phase-3-gate.md.
// Choosing the calls for a prompt is the agent's job and is not tested here.
import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { launchApp, newProject, summary, tmpDir } from '../electron/helpers/driver'
import type { WeftcutApi } from '../../src/shared/ipc'

const S = 1_000_000
const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const make = (args: string[], out: string) => { execFileSync(ffmpeg, ['-v', 'error', '-y', ...args, out]); return out }

test('the eight Version 1 requests over MCP', async ({}, info) => {
  test.setTimeout(420_000)
  const dir = tmpDir('weftcut-scenarios-media-')
  // Three shots that do not move and one (the product) that does.
  const still = (name: string, colour: string) => make(['-f', 'lavfi', '-i', `color=c=${colour}:s=1080x1920:r=30:d=8`,
    '-vf', 'drawbox=x=240:y=700:w=600:h=520:color=white@0.8:t=fill', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p'], path.join(dir, name))
  const videos = {
    beans: still('beans.mp4', '0x6b4423'),
    food: still('food.mp4', '0xc0602a'),
    cup: still('cup.mp4', '0x2a6f97'),
    product: make(['-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=8', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p'], path.join(dir, 'product.mp4')),
  }
  // A click on every half second (120 bpm) over a low tone.
  const music = make(['-f', 'lavfi', '-i', "aevalsrc=0.6*sin(2*PI*1000*t)*exp(-30*mod(t\\,0.5))+0.05*sin(2*PI*110*t):d=30:s=48000"], path.join(dir, 'music.wav'))
  // A stand-in voice: sound at 2–4 s and 7–9 s, silence elsewhere.
  const voice = make(['-f', 'lavfi', '-i', "aevalsrc=(between(t\\,2\\,4)+between(t\\,7\\,9))*0.4*sin(2*PI*220*t)*(0.6+0.4*sin(2*PI*5*t)):d=12:s=48000"], path.join(dir, 'voice.wav'))

  const { app, page } = await launchApp({ locale: 'en-US' })
  const report: string[] = []
  const verdicts: Array<[string, string]> = []
  try {
    await newProject(page, { parentFolder: tmpDir('weftcut-scenarios-'), name: 'sample', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    const api = await page.evaluate(() => (window as unknown as { api: WeftcutApi }).api.mcp.getInfo()) as { url: string; bearer_token: string }
    const client = new Client({ name: 'scenarios-e2e', version: '1' }, { capabilities: {} })
    await client.connect(new StreamableHTTPClientTransport(new URL(api.url), { requestInit: { headers: { Authorization: `Bearer ${api.bearer_token}` } } }))

    let calls: string[] = []
    const raw = async (name: string, args: Record<string, unknown> = {}) => {
      const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 120_000 })
      const text = JSON.stringify(args)
      calls.push(`- \`${name}\` ${text.length > 300 ? `${text.slice(0, 300)}…` : text}${result.isError ? ' → **refused**' : ''}`)
      return result
    }
    const call = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
      for (let attempt = 0; ; attempt++) {
        const result = await raw(name, args)
        if (!result.isError) return (result.structuredContent ?? JSON.parse((result.content as Array<{ text: string }>)[0]!.text)) as T
        // A new file's waveform is computed in the background.
        const why = JSON.stringify(result.content)
        if (attempt < 30 && /NotReady|not ready|waveform|peaks/i.test(why)) { await new Promise((r) => setTimeout(r, 2000)); continue }
        throw new Error(`${name}: ${why}`)
      }
    }
    type Layer = { id: string; t_start_us: number; t_end_us: number; params: Record<string, any> }
    const layers = async () => (await summary(page)).tracks.flatMap((t: { layers: Layer[] }) => t.layers) as Layer[]
    const layer = async (id: string) => (await layers()).find((l) => l.id === id)!
    const names = new Map<string, string>()
    const timeline = async () => [
      '| clip | from (s) | to (s) |', '| --- | --- | --- |',
      ...(await layers()).sort((a, b) => a.t_start_us - b.t_start_us).map((l) => `| ${names.get(l.id) ?? l.params.content ?? l.params.kind} | ${(l.t_start_us / S).toFixed(2)} | ${(l.t_end_us / S).toFixed(2)} |`),
    ].join('\n')
    const scenario = async (prompt: string, run: () => Promise<string>, verdict = 'PASS') => {
      calls = []
      let note: string
      let result = verdict
      try { note = await run() } catch (error) { note = String(error).slice(0, 600); result = 'FAIL' }
      verdicts.push([prompt, result])
      report.push(`## "${prompt}"`, '', `Result: **${result}**. ${note}`, '', 'Calls:', ...calls, '', 'Timeline after:', '', await timeline(), '')
      await page.screenshot({ path: info.outputPath(`scenario-${verdicts.length}.png`) })
    }

    // The sample project: four shots in a row, music under them.
    const imported = await call<{ media: Array<{ media_id: string }> }>('import_media', { paths: [...Object.values(videos), music, voice] })
    const [beansM, foodM, cupM, productM, musicM, voiceM] = imported.media.map((m) => m.media_id)
    const order = [['beans', beansM], ['food', foodM], ['cup', cupM], ['product', productM]] as const
    const made = await call<{ layers: Array<{ layer_id: string; track_id: string }> }>('add_layers', { layers: [{ t_start_us: 0, t_end_us: 8 * S, content: { kind: 'video', media_id: beansM, src_in_us: 0, audio: 'none' } }] })
    const lane = made.layers[0]!.track_id
    const rest = await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: order.slice(1).map(([, media_id], i) => (
      { track_id: lane, t_start_us: (i + 1) * 8 * S, t_end_us: (i + 2) * 8 * S, content: { kind: 'video', media_id, src_in_us: 0, audio: 'none' } })) })
    const [beans, food, cup, product] = [made.layers[0]!.layer_id, ...rest.layers.map((l) => l.layer_id)]
    const song = (await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: [{ t_start_us: 0, t_end_us: 30 * S, content: { kind: 'audio', media_id: musicM, src_in_us: 0 } }] })).layers[0]!.layer_id
    for (const [id, name] of [[beans, 'beans'], [food, 'food'], [cup, 'cup'], [product, 'product'], [song, 'music']] as const) names.set(id!, name)
    const before = JSON.stringify((await layers()).map((l) => [l.id, l.t_start_us, l.t_end_us]).sort())
    report.push('# Phase 3 gate: the eight requests', '', 'Sample project before:', '', await timeline(), '')
    const session = await call<Record<string, any>>('begin_agent_session', { reason: 'Version 1 requests', lock: false })

    await scenario('Cut these clips to the beat and keep the food shot for the end.', async () => {
      const out = await call<{ clips: Array<{ on_beat: boolean }>; bpm: number; rhythm: string }>('cut_to_beat', { music_layer_id: song, layer_ids: [beans, cup, product, food], every_beats: 8 })
      expect(out.clips.every((c) => c.on_beat)).toBe(true)
      const sorted = await Promise.all([beans, cup, product, food].map((id) => layer(id!)))
      for (const [i, l] of sorted.entries()) {
        if (i > 0) expect(l.t_start_us).toBe(sorted[i - 1]!.t_end_us)
        const off = Math.abs(l.t_end_us - Math.round(l.t_end_us / (S / 2)) * (S / 2))
        expect(off, `clip ${i} ends ${off} µs off a beat`).toBeLessThanOrEqual(70_000)
        expect(Math.abs(l.t_end_us - l.t_start_us - 4 * S), `clip ${i} is not 8 beats long`).toBeLessThanOrEqual(100_000)
      }
      return `Detected ${out.bpm.toFixed(1)} bpm (${out.rhythm}); cuts every 8 beats, food last, every cut within two frames of a beat.`
    })

    await scenario('Add a subtle slow zoom to every static shot.', async () => {
      const zoomed: string[] = []
      for (const id of [beans, cup, product, food]) {
        const analysis = await call<{ shots: Array<{ motion: number; flags: string[] }> }>('analyze_clip', { layer_id: id })
        const still = analysis.shots.every((s) => s.motion < 0.02 || s.flags.includes('freeze'))
        if (!still) continue
        const clip = await layer(id!)
        for (const param_key of ['scale_x', 'scale_y']) await call('set_param_track', { layer_id: id, param_key, track: { mode: 'Keyframed', value: [{ t_us: clip.t_start_us, value: 1 }, { t_us: clip.t_end_us - 33_334, value: 1.08 }] } })
        zoomed.push(names.get(id!)!)
      }
      expect(zoomed.sort()).toEqual(['beans', 'cup', 'food'])
      const read = await call<{ track: { value: Array<{ value: number }> } }>('get_param_track', { layer_id: food, param_key: 'scale_x' })
      expect(read.track.value.map((k) => k.value)).toEqual([1, 1.08])
      return `analyze_clip found ${zoomed.join(', ')} static and the product shot moving; each static one zooms 100% → 108%.`
    })

    await scenario('Lower the music by 6 dB whenever someone speaks.', async () => {
      const spoken = (await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: [{ t_start_us: 0, t_end_us: 12 * S, content: { kind: 'audio', media_id: voiceM, src_in_us: 0 } }] })).layers[0]!.layer_id
      names.set(spoken, 'voice')
      const { pauses } = await call<{ pauses: Array<{ t_start_us: number; t_end_us: number }> }>('detect_pauses', { layer_id: spoken })
      const speech: Array<[number, number]> = []
      let from = 0
      for (const p of [...pauses, { t_start_us: 12 * S, t_end_us: 12 * S }]) { if (p.t_start_us > from) speech.push([from, p.t_start_us]); from = p.t_end_us }
      expect(speech).toHaveLength(2)
      const RAMP = 200_000
      const keys = [{ t_us: 0, value: 0 }, ...speech.flatMap(([a, b]) => [{ t_us: a - RAMP, value: 0 }, { t_us: a, value: -6 }, { t_us: b, value: -6 }, { t_us: b + RAMP, value: 0 }])]
      await call('set_param_track', { layer_id: song, param_key: 'gain_db', track: { mode: 'Keyframed', value: keys } })
      const read = await call<{ track: { value: Array<{ t_us: number; value: number }> } }>('get_param_track', { layer_id: song, param_key: 'gain_db' })
      expect(read.track.value.filter((k) => k.value === -6)).toHaveLength(4)
      return `Speech at ${speech.map(([a, b]) => `${(a / S).toFixed(1)}–${(b / S).toFixed(1)} s`).join(' and ')} (from the voice track's pauses); music at -6 dB there, 0.2 s ramps. The voice here is a generated tone.`
    })

    await scenario('Add a Hebrew opening title with a pop animation.', async () => {
      const title = (await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: [{ t_start_us: 0, t_end_us: 3 * S, content: { kind: 'text', content: 'קפה טרי. מאפה חם.' }, transform: { x: 540, y: 420 } }] })).layers[0]!.layer_id
      names.set(title, 'title')
      await call('update_layer_params', { layer_id: title, patch: { kind: 'Text', intro: 'Pop', font_size_px: 110, outline_width: 5 } })
      expect((await layer(title)).params).toMatchObject({ intro: 'Pop', content: 'קפה טרי. מאפה חם.' })
      return 'Title added at 0–3 s with the Pop entrance.'
    })

    await scenario('Create Hebrew captions and highlight every spoken word.', async () => {
      const tried = await raw('transcribe_clip', { layer_ids: [(await layers()).find((l) => names.get(l.id) === 'voice')!.id] })
      const why = tried.isError ? (tried.content as Array<{ text: string }>)[0]!.text.slice(0, 200) : 'it answered'
      const words = ['קפה', 'טרי', 'מהתנור', 'כל', 'בוקר'].map((text, i) => ({ text, t_start_us: 2 * S + i * 400_000, t_end_us: 2 * S + (i + 1) * 400_000 }))
      const out = await call<{ cue_layer_ids: string[] }>('apply_transcripts', { transcripts: [{ word_timing: 'exact', segments: [{ text: words.map((w) => w.text).join(' '), t_start_us: 2 * S, t_end_us: 4 * S, words }] }] })
      await call('set_caption_highlight', { highlight_color: { r: 255, g: 214, b: 0, a: 255 } })
      names.set(out.cue_layer_ids[0]!, 'caption')
      const cue = await layer(out.cue_layer_ids[0]!)
      expect(cue.params.word_times).toHaveLength(5)
      return `Captions and highlighting work from a given transcript. Transcription itself did not run here (no model installed in this environment): ${why}`
    }, 'PARTIAL')

    await scenario('Freeze the last frame for two seconds and fade out the music.', async () => {
      const last = await layer(food!)
      const frozen = await call<{ layer_id: string; t_start_us: number; t_end_us: number }>('freeze_frame', { layer_id: food, t_us: last.t_end_us, duration_us: 2 * S })
      names.set(frozen.layer_id, 'freeze')
      expect(frozen.t_end_us - frozen.t_start_us).toBe(2 * S)
      await call('trim_layer', { layer_id: song, edge: 'out', t_edge_us: frozen.t_end_us })
      await call('update_layer_params', { layer_id: song, patch: { kind: 'Audio', fade_out_us: 2 * S } })
      expect((await layer(song)).params.fade_out_us).toBe(2 * S)
      return `Last frame held ${(frozen.t_start_us / S).toFixed(2)}–${(frozen.t_end_us / S).toFixed(2)} s; music ends with it and fades over 2 s.`
    })

    await scenario('Make the video 20 seconds long without cutting the product shot.', async () => {
      const productBefore = await layer(product!)
      const frozen = (await layers()).find((l) => names.get(l.id) === 'freeze')!
      await call('trim_layer', { layer_id: frozen.id, edge: 'out', t_edge_us: 20 * S })
      await call('trim_layer', { layer_id: song, edge: 'out', t_edge_us: 20 * S })
      const after = await layer(product!)
      expect([after.t_start_us, after.t_end_us, after.params.src_in_us, after.params.src_out_us]).toEqual([productBefore.t_start_us, productBefore.t_end_us, productBefore.params.src_in_us, productBefore.params.src_out_us])
      const end = Math.max(...(await layers()).map((l) => l.t_end_us))
      expect(end).toBe(20 * S)
      return 'The held last frame and the music are lengthened to 20 s; the product shot is untouched. (The assumption to state: which part may grow.)'
    })

    await scenario('Export at 1080x1920, 30 FPS, high quality.', async () => {
      const output = path.join(tmpDir('weftcut-scenarios-out-'), 'sample.mp4')
      const { job_id } = await call<{ job_id: string }>('start_export', { request_id: 'scenarios', output_path: output, preset_id: 'builtin:match',
        settings: { resolution_height: 1920, fps: 30, quality: 'high', encoder_engine: 'native', hw_accel: 'software' } })
      let state = ''
      for (let i = 0; i < 12 && state !== 'completed' && state !== 'failed'; i++) state = (await call<{ job: { state: string } }>('get_export_status', { job_id, wait_s: 30 })).job.state
      expect(state).toBe('completed')
      const probe = execFileSync(process.env.FFPROBE || 'ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate:format=duration', '-of', 'compact', output]).toString().trim().replace(/\n/g, '; ')
      expect(probe).toContain('width=1080|height=1920')
      expect(probe).toContain('r_frame_rate=30/1')
      for (const t of [1, 3, 10, 19]) execFileSync(ffmpeg, ['-v', 'error', '-y', '-ss', String(t), '-i', output, '-frames:v', '1', info.outputPath(`export-${t}s.png`)])
      return `ffprobe: ${probe}`
    })

    // All of it reverts as one unit.
    calls = []
    await raw('end_agent_session')
    const checkpoint = session.checkpoint_id ?? session.session?.checkpoint_id
    await call('restore_checkpoint', { checkpoint_id: checkpoint })
    const reverted = JSON.stringify((await layers()).map((l) => [l.id, l.t_start_us, l.t_end_us]).sort()) === before
    verdicts.push(['Revert every agent edit as one unit', reverted ? 'PASS' : 'FAIL'])
    report.push('## Revert every agent edit as one unit', '', `Result: **${reverted ? 'PASS' : 'FAIL'}**. The session's checkpoint restores the sample project (session answer: ${JSON.stringify(session).slice(0, 200)}).`, '', ...calls, '')
    await client.close()
  } finally {
    writeFileSync(info.outputPath('phase-3-gate.md'), `${report.join('\n')}\n`)
    console.log(verdicts.map(([p, v]) => `${v}  ${p}`).join('\n'))
    await app.close()
  }
  expect(verdicts.filter(([, v]) => v === 'FAIL')).toEqual([])
})
