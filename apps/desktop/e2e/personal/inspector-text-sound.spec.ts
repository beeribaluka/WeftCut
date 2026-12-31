// The text and sound halves of the inspector, by mouse and keyboard: what a
// text wears and how it comes on in parts, then what can be done to a clip's
// sound, read back from the preview, the saved project and an exported file.
// Set DESIGN_SHOTS to a folder to keep screenshots.
import { test, expect, type Page } from '@playwright/test'
import { execFileSync, spawnSync } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
import { invokeCmd, launchApp, newProject, summary, tmpDir, waitForHook } from '../electron/helpers/driver'
import { connect } from './fixtures/mcp'

const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const S = 1_000_000
type Rgb = [number, number, number]

async function open(name: string, media: string[]) {
  const shots = process.env.DESIGN_SHOTS || tmpDir('weftcut-text-sound-shots-')
  fs.mkdirSync(shots, { recursive: true })
  const { app, page } = await launchApp({ userDataDir: tmpDir(`weftcut-${name}-userdata-`), locale: 'he-IL' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setContentSize(1600, 900))
  await newProject(page, { parentFolder: tmpDir(`weftcut-${name}-project-`), name, canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
  const { call, close } = await connect(page)
  const ids = media.length ? (await call('import_media', { paths: media })).media.map((m: { media_id: string }) => m.media_id) as string[] : []
  const inspector = page.getByRole('complementary', { name: 'מאפיינים' })
  const root = async () => { const s = await summary(page) as any; return s.compositions[s.root_id] }
  return {
    app, page, errors, call, close, ids, inspector,
    layer: async (id: string) => (await root()).tracks.flatMap((t: any) => t.layers).find((l: any) => l.id === id),
    shot: (n: string) => page.screenshot({ path: path.join(shots, `${n}.png`) }),
    tab: (n: string) => inspector.getByRole('tab', { name: n, exact: true }).click(),
    pick: async (id: string) => { const b = (await page.locator(`[data-layer-id="${id}"]`).boundingBox())!; await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.7) },
    exported: async () => {
      const output = path.join(tmpDir(`weftcut-${name}-export-`), 'out.mp4')
      const { job_id } = await call<{ job_id: string }>('start_export', { request_id: name, output_path: output, preset_id: 'builtin:match', settings: { encoder_engine: 'native', hw_accel: 'software', fps: 30 } })
      await expect.poll(async () => (await call<{ job: { state: string } }>('get_export_status', { job_id })).job.state, { timeout: 120_000 }).toBe('completed')
      return output
    },
  }
}

const reader = (page: Page) => (t: number, x: number, y: number): Promise<Rgb> => page.evaluate(async ({ us, x, y }) => {
  const hook = (window as any).__weftcutTest
  hook.weftcutSeekUs(us)
  const c = await hook.weftcutSampleComposite(x, y) as { r: number; g: number; b: number }
  return [c.r, c.g, c.b]
}, { us: Math.round(t * S), x, y })

test('a text wears a look and comes on in parts', async () => {
  test.setTimeout(240_000)
  const e = await open('text', [])
  const { app, page, call, inspector } = e
  try {
    const id = (await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 6 * S, content: { kind: 'text', content: 'בּוֹקֶר טוֹב לכולם\nמבצע 50% Pro!' } }] })).layers[0].layer_id as string
    await call('update_layer_params', { layer_id: id, patch: { kind: 'Text', font_size_px: 120, intro: 'FadeIn', outro: 'SlideUp' } })
    await waitForHook(page, 'weftcutSampleComposite')
    await expect.poll(() => page.evaluate(() => !!(window as any).__weftcutTest.previewResourceProbe()), { timeout: 30_000 }).toBe(true)
    const seen = reader(page)
    const kinds = async () => (await e.layer(id)).effects.map((x: any) => x.kind) as string[]
    // How much of the frame's row is lit, by thirds from the left.
    const lit = async (t: number, y: number) => {
      const out: number[] = []
      for (let x = 160; x <= 920; x += 10) { const c = await seen(t, x, y); out.push(Math.max(...c)) }
      const third = out.length / 3
      return [0, 1, 2].map((i) => out.slice(i * third, (i + 1) * third).filter((v) => v > 120).length)
    }
    await seen(3, 540, 960)
    await e.pick(id)
    await e.tab('טקסט')
    const flip = async (kind: string) => {
      const row = inspector.getByTestId(`look-${kind}`)
      await row.getByRole('switch').first().scrollIntoViewIfNeeded()
      await row.getByRole('switch').first().click()
      return row
    }

    // A background shows beside the letters, and one undo takes it off.
    const corner: [number, number] = [122, 1040]
    await e.shot('text-0')
    expect(await seen(3, ...corner)).toEqual([0, 0, 0])
    const background = await flip('text_background')
    await expect.poll(kinds).toEqual(['text_background'])
    await call('update_effect', { layer_id: id, effect_id: (await e.layer(id)).effects[0].id, patch: { params: { red: 1, opacity: 100 } } })
    await expect.poll(() => seen(3, ...corner)).toEqual([255, 0, 0])
    await background.getByRole('slider', { name: 'ריווח מסביב', exact: true }).focus()
    await page.keyboard.press('Home')
    await expect.poll(() => seen(3, ...corner)).toEqual([0, 0, 0])
    await page.keyboard.press('Control+z')
    await expect.poll(() => seen(3, ...corner)).toEqual([255, 0, 0])
    await e.shot('text-1-background')
    await flip('text_background')
    await expect.poll(kinds).toEqual([])

    // Two colors: the first at the left, the second at the right.
    await flip('text_gradient')
    await expect.poll(kinds).toEqual(['text_gradient'])
    const colorOf = async (from: number, to: number) => {
      let best: Rgb = [0, 0, 0]
      for (let x = from; x < to; x += 5) { const c = await seen(3, x, 1040); if (c[0] > best[0]) best = c }
      return best
    }
    await expect.poll(async () => { const [l, r] = [await colorOf(180, 330), await colorOf(780, 900)]; return l[1] - r[1] > 40 && r[2] - l[2] > 20 }, { timeout: 30_000 }).toBe(true)
    await flip('text_glow')
    await e.shot('text-2-glow')
    // A curve lifts the middle of the text over its ends.
    const glow = (await e.layer(id)).effects.find((x: any) => x.kind === 'text_glow').id
    await call('delete_effect', { layer_id: id, effect_id: glow })
    const flat = await lit(3, 795)
    await flip('text_curve')
    await e.shot('text-3-curve')
    await expect.poll(async () => { const [l, m, r] = await lit(3, 795); return m! > l! && m! > r! ? 'arched' : [l, m, r].join() }, { timeout: 60_000 }).toBe('arched')
    expect(flat.reduce((a, b) => a + b)).toBe(0)
    await flip('text_curve')

    // Letter by letter: Hebrew comes on from the right.
    await e.tab('אנימציה').catch(() => undefined)
    await inspector.getByRole('combobox', { name: 'נע לפי' }).scrollIntoViewIfNeeded()
    await inspector.getByRole('combobox', { name: 'נע לפי' }).click()
    await page.getByRole('option', { name: 'אות אחר אות', exact: true }).click()
    await expect.poll(kinds).toEqual(['text_gradient', 'text_split'])
    const whole = await lit(3, 900)
    expect(whole.every((n) => n > 2)).toBe(true)
    await expect.poll(async () => { const [l, , r] = await lit(0.7, 900); return l === 0 && r! > 2 }, { timeout: 30_000 }).toBe(true)
    // By the end the first letters are gone and the last are still there.
    await expect.poll(async () => { const [, , r] = await lit(5.6, 900); return r }, { timeout: 30_000 }).toBe(0)
    await e.shot('text-4-letters')

    // The exported file holds the same pixels.
    await call('add_effect', { layer_id: id, kind: 'text_background', params: { blue: 0.8, opacity: 100 } })
    const points: [number, number, number][] = [[3, 150, 995], [3, 540, 1100], [0.7, 150, 995]]
    const preview: Rgb[] = []
    for (const p of points) { await seen(...p); await expect.poll(async () => JSON.stringify(await seen(...p)) === JSON.stringify(await seen(...p))).toBe(true); preview.push(await seen(...p)) }
    const out = await e.exported()
    points.forEach(([t, x, y], i) => {
      const px = execFileSync(ffmpeg, ['-v', 'error', '-ss', String(t), '-i', out, '-vf', `crop=2:2:${x}:${y}`, '-frames:v', '1', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'])
      ;[0, 1, 2].forEach((c) => expect(Math.abs(px[c]! - preview[i]![c]!), `export at ${t}s (${x},${y})`).toBeLessThanOrEqual(12))
    })
    expect(e.errors).toEqual([])
    await e.close()
  } finally { await app.close() }
})

/** Mean level of a stretch, dB, optionally only near one pitch. */
function level(file: string, from: number, to: number, hz?: number): number {
  const filters = [`atrim=${from}:${to}`, ...(hz ? [`bandpass=f=${hz}:width_type=h:w=30`, `bandpass=f=${hz}:width_type=h:w=30`] : []), 'volumedetect']
  const { stderr } = spawnSync(ffmpeg, ['-hide_banner', '-i', file, '-af', filters.join(','), '-vn', '-f', 'null', '-'], { encoding: 'utf8' })
  return Number(/mean_volume: (-?[\d.]+) dB/.exec(stderr)![1])
}

test('a clip\'s sound is evened out, colored, moved and lowered under speech', async () => {
  test.setTimeout(240_000)
  const media = tmpDir('weftcut-sound-media-')
  const make = (name: string, args: string[]) => { const out = path.join(media, name); execFileSync(ffmpeg, ['-v', 'error', '-y', ...args, out]); return out }
  const music = make('music.wav', ['-f', 'lavfi', '-i', 'aevalsrc=0.1*sin(2*PI*220*t)|0.1*sin(2*PI*220*t):s=48000:d=10'])
  const voice = make('voice.wav', ['-f', 'lavfi', '-i', 'aevalsrc=(between(t\\,3\\,5))*0.4*sin(2*PI*1500*t)*(0.6+0.4*sin(2*PI*5*t)):d=10:s=48000'])
  const e = await open('sound', [music, voice])
  const { app, page, call, inspector } = e
  try {
    const add = async (id: string, role: string) => (await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 10 * S, content: { kind: 'audio', media_id: id, src_in_us: 0, role } }] })).layers[0].layer_id as string
    const song = await add(e.ids[0]!, 'music')
    await add(e.ids[1]!, 'voiceover')
    await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 10 * S, content: { kind: 'text', content: 'צליל' } }] })
    await e.pick(song)
    const tools = inspector.getByTestId('sound-tools')
    const said = tools.getByRole('status')
    await tools.getByRole('button', { name: 'איזון עוצמה', exact: true }).click()
    await expect(said.first()).toContainText('הווליום נקבע', { timeout: 60_000 })
    const gain = async () => (await e.layer(song)).params.gain_db
    const even = JSON.stringify(await gain())
    await tools.getByRole('button', { name: 'להנמיך', exact: true }).click()
    await expect(said.first()).toContainText('המוזיקה הונמכה במקום אחד', { timeout: 60_000 })
    expect(JSON.stringify(await gain())).not.toBe(even)
    await e.shot('sound-1-ducked')

    // An octave up, one undo per run of presses.
    const kinds = async () => (await e.layer(song)).effects.map((x: any) => [x.kind, Object.fromEntries(Object.entries(x.params).map(([k, v]: any) => [k, v.value]))])
    await tools.getByRole('slider', { name: 'גובה הצליל', exact: true }).focus()
    for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight')
    await expect.poll(kinds).toEqual([['audio.pitch', { semitones: 12 }]])
    await page.keyboard.press('Control+z')
    await expect.poll(kinds).toEqual([])
    await page.keyboard.press('Control+y')
    await expect.poll(kinds).toHaveLength(1)
    await tools.getByRole('combobox', { name: 'אקולייזר' }).click()
    await page.getByRole('option', { name: 'חם', exact: true }).click()
    await expect.poll(async () => (await kinds()).map((k: any) => k[0])).toEqual(['audio.pitch', 'audio.tone'])
    await tools.getByRole('slider', { name: 'קול ברור', exact: true }).focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(async () => (await kinds()).map((k: any) => k[0])).toContain('audio.voice')
    await page.keyboard.press('ArrowLeft')
    await expect.poll(async () => (await kinds()).map((k: any) => k[0])).toEqual(['audio.pitch', 'audio.tone'])
    await tools.getByRole('combobox', { name: 'צד ההקלטה' }).click()
    await page.getByRole('option', { name: 'רק שמאל', exact: true }).click()
    await expect.poll(async () => (await kinds()).length).toBe(3)
    await expect(tools.getByText('מעבד את השמע…')).toHaveCount(0, { timeout: 60_000 })
    await e.shot('sound-2-tools')

    await invokeCmd(page, 'project_save')
    const out = await e.exported()
    // The pitch moved, and the music is lower while the voice speaks.
    expect(level(out, 7, 9, 440) - level(out, 7, 9, 220)).toBeGreaterThan(15)
    const drop = level(out, 7, 9, 440) - level(out, 3.6, 4.6, 440)
    expect(drop).toBeGreaterThan(9)
    expect(drop).toBeLessThan(15)
    expect(e.errors).toEqual([])
    await e.close()
  } finally { await app.close() }
})

test('several clips change together, and the project shows its own details', async () => {
  test.setTimeout(120_000)
  const e = await open('several', [])
  const { app, page, call, inspector } = e
  try {
    const add = async (at: number, x: number) => (await call('add_layers', { layers: [{ t_start_us: at * S, t_end_us: (at + 2) * S, content: { kind: 'text', content: '███' }, transform: { x, y: 960 } }] })).layers[0].layer_id as string
    const ids = [await add(0, 300), await add(2, 700)]
    await waitForHook(page, 'weftcutSampleComposite')
    await expect.poll(() => page.evaluate(() => !!(window as any).__weftcutTest.previewResourceProbe()), { timeout: 30_000 }).toBe(true)
    const seen = reader(page)

    // With nothing selected: the project, and a background behind it all.
    await expect.poll(() => seen(1, 300, 960)).toEqual([255, 255, 255])
    await seen(1, 5, 5)
    await expect(inspector.getByText('Rec. 709')).toBeVisible()
    await call('update_composition', { patch: { background: { r: 0, g: 80, b: 160, a: 255 } } })
    await expect.poll(() => seen(1, 100, 100)).toEqual([0, 80, 160])
    expect(await seen(1, 300, 960)).toEqual([255, 255, 255])
    await e.shot('several-0-project')
    await page.keyboard.press('Control+z')
    await expect.poll(() => seen(1, 100, 100)).toEqual([0, 0, 0])
    await page.keyboard.press('Control+y')
    await expect.poll(() => seen(1, 100, 100)).toEqual([0, 80, 160])

    await e.pick(ids[0]!)
    await page.keyboard.down('Control')
    await e.pick(ids[1]!)
    await page.keyboard.up('Control')
    const shared = inspector.getByTestId('multi-fields')
    await expect(shared.locator('[data-mixed]')).toHaveCount(1)
    await expect(shared.locator('[data-mixed]')).toContainText('שונים')
    await e.shot('several-1-mixed')
    const of = async (key: string) => Promise.all(ids.map(async (id) => (await e.layer(id)).params[key].value))
    await shared.getByRole('slider', { name: 'גודל', exact: true }).focus()
    for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowRight')
    await expect.poll(() => of('scale_x')).toEqual([1.2, 1.2])
    expect(await of('scale_y')).toEqual([1.2, 1.2])
    await page.keyboard.press('Control+z')
    await expect.poll(() => of('scale_x')).toEqual([1, 1])
    // A drag moves both, live and then for good.
    const line = (await shared.getByRole('slider', { name: 'אופקי', exact: true }).locator('xpath=ancestor::*[contains(@class,"app-slider")][1]').boundingBox())!
    await page.mouse.move(line.x + line.width / 2, line.y + line.height / 2)
    await page.mouse.down()
    await page.mouse.move(line.x + line.width * 0.6, line.y + line.height / 2, { steps: 5 })
    await page.mouse.up()
    await expect.poll(async () => new Set(await of('x')).size).toBe(1)
    await expect(shared.locator('[data-mixed]')).toHaveCount(0)
    expect(e.errors).toEqual([])
    await e.close()
  } finally { await app.close() }
})
