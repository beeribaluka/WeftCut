// The inspector by mouse and keyboard, read back as pixels: color tools, blend
// modes, backdrops, masks, alignment and clip animations, then the same frames
// out of an exported file and after the project is opened again. Set
// DESIGN_SHOTS to a folder to keep screenshots.
import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
import { invokeCmd, launchApp, newProject, summary, tmpDir, waitForHook } from '../electron/helpers/driver'
import { connect } from './fixtures/mcp'

const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const S = 1_000_000
type Rgb = [number, number, number]
const near = (a: Rgb, b: Rgb, by: number) => a.every((v, i) => Math.abs(v - b[i]!) <= by)

test('the inspector changes what is seen, saved and exported', async () => {
  test.setTimeout(420_000)
  const shots = process.env.DESIGN_SHOTS || tmpDir('weftcut-inspector-shots-')
  fs.mkdirSync(shots, { recursive: true })
  const media = tmpDir('weftcut-inspector-media-')
  const still = (name: string, colour: string, size: string) => {
    const out = path.join(media, `${name}.png`)
    execFileSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=${colour}:s=${size}`, '-frames:v', '1', out])
    return out
  }
  const files = [still('grey', '0x808080', '1080x1920'), still('wide', '0xff8000', '1280x720'), still('blue', '0x2060c0', '1080x1920')]
  const userDataDir = tmpDir('weftcut-inspector-userdata-')
  let { app, page } = await launchApp({ userDataDir, locale: 'he-IL' })
  const errors: string[] = []
  const watch = (p: Page) => {
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => { if (/shader|WGSL|GPUValidation|validation error/i.test(m.text())) errors.push(m.text().slice(0, 600)) })
  }
  watch(page)
  let project = ''
  let saved = ''
  const shot = (name: string) => page.screenshot({ path: path.join(shots, `${name}.png`) })
  const root = async () => { const s = await summary(page) as any; return s.compositions[s.root_id] }
  const look = async () => JSON.stringify((await root()).tracks.map((t: any) => t.layers.map((l: any) => [l.effects, l.params.blend_mode])))
  const layer = async (id: string) => (await root()).tracks.flatMap((t: any) => t.layers).find((l: any) => l.id === id)
  const kinds = async (id: string) => (await layer(id)).effects.map((e: any) => e.kind) as string[]
  const seen = (t: number, x: number, y: number): Promise<Rgb> => page.evaluate(async ({ us, x, y }) => {
    const hook = (window as any).__weftcutTest
    hook.weftcutSeekUs(us)
    const c = await hook.weftcutSampleComposite(x, y) as { r: number; g: number; b: number }
    return [c.r, c.g, c.b]
  }, { us: Math.round(t * S), x, y })
  const shows = (t: number, x: number, y: number, want: Rgb, why: string, by = 5) =>
    expect.poll(async () => { const got = await seen(t, x, y); return near(got, want, by) ? 'ok' : got.join() }, { message: why, timeout: 20_000 }).toBe('ok')
  const inspector = page.getByRole('complementary', { name: 'מאפיינים' })
  const tab = (name: string) => inspector.getByRole('tab', { name, exact: true }).click()
  const open = async (title: string) => {
    const head = inspector.getByRole('button', { name: title, exact: true }).first()
    if (await head.getAttribute('aria-expanded') === 'false') await head.click()
  }
  const press = async (key: string, times: number) => { for (let i = 0; i < times; i++) await page.keyboard.press(key) }
  try {
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setContentSize(1600, 900))
    const parent = tmpDir('weftcut-inspector-project-')
    project = path.join(parent, 'inspector')
    await newProject(page, { parentFolder: parent, name: 'inspector', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    const { call, close } = await connect(page)
    const [grey, wide, blue] = (await call('import_media', { paths: files })).media.map((m: { media_id: string }) => m.media_id) as string[]
    const tracks = (await root()).tracks
    const main = tracks.find((t: any) => t.role === 'a-roll').id
    const place = async (id: string, at: number, track?: string) => (await call('add_layers', { layers: [{
      t_start_us: at * S, t_end_us: (at + 2) * S, ...(track ? { track_id: track } : {}), content: { kind: 'image', media_id: id } }] })).layers[0].layer_id as string
    const color = await place(grey!, 0, main)
    const framed = await place(wide!, 2, main)
    await place(grey!, 4, main)
    const masked = await place(blue!, 6, main)
    const moving = await place(blue!, 8, main)
    const over = await place(wide!, 4)
    await call('frame_layers', { layer_ids: [over], action: 'fill' })
    await waitForHook(page, 'weftcutSampleComposite')
    await expect.poll(() => page.evaluate(() => !!(window as any).__weftcutTest.previewResourceProbe()), { timeout: 30_000 }).toBe(true)
    const pick = async (id: string, at: number) => {
      await seen(at, 540, 960)
      const box = (await page.locator(`[data-layer-id="${id}"]`).boundingBox())!
      await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.7)
      await seen(at, 540, 960)
    }

    // Color: a slider, one undo, a diamond.
    await pick(color, 1)
    await tab('התאמה')
    await shows(1, 540, 960, [128, 128, 128], 'the grey clip before any change', 3)
    const exposure = page.getByTestId('adjust-sliders').getByRole('slider', { name: 'חשיפה', exact: true })
    await exposure.focus()
    await press('ArrowRight', 20)
    await expect.poll(async () => (await layer(color)).effects[0]?.params.amount.value).toBe(20)
    const lit = await seen(1, 540, 960)
    expect(lit[0]).toBeGreaterThan(140)
    await shot('1-adjust')
    // Dragging one slider from rest to a value is one step.
    await page.getByTestId('adjust-sliders').getByRole('button', { name: 'איפוס הצבע', exact: true }).click()
    await expect.poll(() => kinds(color)).toEqual([])
    await shows(1, 540, 960, [128, 128, 128], 'reset takes the color off', 3)
    const track = (await page.locator('[data-param="exposure.amount"] .app-slider').boundingBox())!
    await page.mouse.move(track.x + track.width / 2, track.y + track.height / 2)
    await page.mouse.down()
    await page.mouse.move(track.x + track.width * 0.7, track.y + track.height / 2, { steps: 6 })
    // The picture follows before the mouse is up.
    await expect.poll(async () => (await seen(1, 540, 960))[0]).toBeGreaterThan(140)
    expect(await kinds(color)).toEqual([])
    await page.mouse.up()
    await expect.poll(() => kinds(color)).toEqual(['exposure'])
    await page.keyboard.press('Control+z')
    await expect.poll(() => kinds(color)).toEqual([])
    await page.keyboard.press('Control+y')
    await expect.poll(() => kinds(color)).toEqual(['exposure'])
    await page.locator('[data-param="exposure.amount"] .adjust-row-key').click()
    await expect.poll(async () => (await layer(color)).effects[0].params.amount.mode).toBe('Keyframed')
    await page.locator('[data-param="exposure.amount"] .adjust-row-key').click()
    await expect.poll(async () => (await layer(color)).effects[0].params.amount.mode).toBe('Static')
    await page.getByTestId('adjust-sliders').getByRole('button', { name: 'איפוס הצבע', exact: true }).click()

    expect(errors).toEqual([])

    // Curves and wheels.
    await open('עקומות')
    await page.getByTestId('curves-board').locator('circle').nth(2).focus()
    await press('ArrowUp', 10)
    await expect.poll(async () => (await layer(color)).effects[0]?.params.all_2?.value).toBeCloseTo(0.7)
    await page.waitForTimeout(800)
    expect(errors).toEqual([])
    await shows(1, 540, 960, [179, 179, 179], 'the middle of the curve raised to 70%', 6)
    await open('גלגלי צבע')
    const wheel = page.getByTestId('color-wheel-midtones')
    await wheel.scrollIntoViewIfNeeded()
    await wheel.focus()
    await press('ArrowRight', 8)
    await expect.poll(async () => { const [r, , b] = await seen(1, 540, 960); return r - b }).toBeGreaterThan(15)
    await wheel.scrollIntoViewIfNeeded()
    await shot('2-curves-wheels')

    // A clip that leaves bars: fill them.
    await pick(framed, 3)
    await tab('וידאו')
    await shows(3, 540, 100, [0, 0, 0], 'bars above a wide clip')
    await open('רקע')
    await page.getByTestId('backdrop-kinds').getByRole('button', { name: 'טשטוש', exact: true }).click()
    await shows(3, 540, 100, [217, 109, 0], 'the same picture, blurred and a little darker', 8)
    await shows(3, 540, 960, [255, 128, 0], 'the clip itself is untouched')
    await shot('3-backdrop')
    await page.getByTestId('backdrop-kinds').getByRole('button', { name: 'צבע', exact: true }).click()
    await shows(3, 540, 100, [255, 255, 255], 'a plain color')
    expect(await kinds(framed)).toEqual(['backdrop_color'])
    await page.getByTestId('backdrop-kinds').getByRole('button', { name: 'מעבר צבע', exact: true }).click()
    await expect.poll(async () => { const [a, b] = [await seen(3, 540, 60), await seen(3, 540, 1860)]; return a[0] - b[0] }).toBeGreaterThan(80)
    // One edge to the frame's edge.
    await inspector.getByRole('button', { name: 'לקצה העליון', exact: true }).click()
    await shows(3, 540, 100, [255, 128, 0], 'the clip moved to the top edge')
    await page.keyboard.press('Control+z')

    // Blend modes.
    await pick(over, 5)
    await shows(5, 540, 960, [255, 128, 0], 'the clip on top covers')
    const blend = async (name: string) => {
      await inspector.getByRole('combobox', { name: 'מצב מיזוג' }).click()
      await page.getByRole('option', { name, exact: true }).click()
    }
    const mixes: [string, Rgb][] = [
      ['כפל (מכהה)', [128, 64, 0]], ['מסך (מבהיר)', [255, 192, 128]], ['שכבת על (ניגודיות)', [255, 128, 1]],
      ['הכהה מבין השניים', [128, 128, 0]], ['הבהיר מבין השניים', [255, 128, 128]], ['הוספת אור', [255, 255, 128]], ['הפרש', [127, 0, 128]],
    ]
    for (const [name, want] of mixes) { await blend(name); await shows(5, 540, 960, want, name) }
    // The mode holds on a clip that has effects of its own.
    await call('add_effect', { layer_id: over, kind: 'saturation', params: { amount: -100 } })
    await blend('כפל (מכהה)')
    await expect.poll(async () => { const [r, g, b] = await seen(5, 540, 960); return Math.abs(r - g) < 4 && Math.abs(g - b) < 4 && r < 110 && r > 50 }).toBe(true)
    await shot('4-blend')

    // Mask shapes: inside shows, outside does not.
    await pick(masked, 7)
    await open('כלי קליפ')
    for (const [name, kind, inside, outside] of [
      ['כוכב', 'mask_star', [540, 960], [330, 640]], ['לב', 'mask_heart', [400, 800], [540, 420]], ['פס', 'mask_band', [100, 960], [100, 300]],
    ] as const) {
      await inspector.getByRole('button', { name, exact: true }).click()
      await expect.poll(() => kinds(masked)).toEqual([kind])
      await shows(7, inside[0], inside[1], [32, 96, 192], `${kind} inside`)
      await shows(7, outside[0], outside[1], [0, 0, 0], `${kind} outside`)
      await shot(`5-${kind}`)
      await page.keyboard.press('Control+z')
      await expect.poll(() => kinds(masked)).toEqual([])
    }
    await call('add_effect', { layer_id: masked, kind: 'mask_star', params: { width: 0.9, height: 0.5 } })

    // An entrance from a tile, a longer one from its slider.
    await pick(moving, 9)
    await tab('אנימציה')
    const motion = page.getByTestId('clip-motion')
    await motion.locator('[data-motion="from_left"]').click()
    await expect.poll(() => kinds(moving)).toEqual(['motion_in'])
    await expect(motion.locator('[data-motion="from_left"]')).toHaveAttribute('aria-pressed', 'true')
    await shows(8.05, 1000, 960, [0, 0, 0], 'on its way in')
    await shows(9, 1000, 960, [32, 96, 192], 'in place')
    await motion.getByRole('tab', { name: /יציאה/ }).click()
    await motion.locator('[data-motion="fade"]').click()
    await expect.poll(() => kinds(moving)).toEqual(['motion_in', 'motion_out'])
    await expect.poll(async () => (await seen(9.9, 540, 960))[2]).toBeLessThan(150)
    await motion.getByRole('tab', { name: /לאורך הקליפ/ }).click()
    await motion.locator('[data-motion="slow_zoom"]').click()
    await expect.poll(() => kinds(moving)).toHaveLength(3)
    await shot('6-motion')

    // The exported file shows what the preview showed.
    const points: [number, number, number][] = [[1, 540, 960], [3, 540, 100], [3, 540, 960], [3, 540, 1860], [5, 540, 960], [7, 540, 960], [7, 100, 200], [8.2, 100, 960], [9, 1000, 960]]
    const preview: Rgb[] = []
    for (const [t, x, y] of points) { await seen(t, x, y); await page.waitForTimeout(150); preview.push(await seen(t, x, y)) }
    const output = path.join(tmpDir('weftcut-inspector-export-'), 'out.mp4')
    const { job_id } = await call<{ job_id: string }>('start_export', { request_id: 'inspector', output_path: output, preset_id: 'builtin:match', settings: { encoder_engine: 'native', hw_accel: 'software', include_audio: false, fps: 30 } })
    await expect.poll(async () => (await call<{ job: { state: string } }>('get_export_status', { job_id })).job.state, { timeout: 180_000 }).toBe('completed')
    points.forEach(([t, x, y], i) => {
      const px = execFileSync(ffmpeg, ['-v', 'error', '-ss', String(t), '-i', output, '-vf', `crop=2:2:${x}:${y}`, '-frames:v', '1', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'])
      const got: Rgb = [px[0]!, px[1]!, px[2]!]
      expect(near(got, preview[i]!, 10), `export at ${t}s (${x},${y}): ${got} against ${preview[i]}`).toBe(true)
    })

    // Saved, and opened again by a second launch.
    saved = await look()
    await invokeCmd(page, 'project_save')
    await close()
  } finally { await app.close() }
  ;({ app, page } = await launchApp({ userDataDir, locale: 'he-IL' }))
  try {
    const { call, close } = await connect(page)
    await call('open_project', { path: project })
    await expect.poll(look).toBe(saved)
    await close()
  } finally { await app.close() }
})
