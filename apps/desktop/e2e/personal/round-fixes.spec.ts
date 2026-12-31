// The comfort round: the reset button and the drop captions, a click anywhere on
// the timeline, merged picture-and-sound clips with fade dots on both, clip
// tools only for a selection, the tabbed details column with sliders, and the
// player's shape, quality, magnifier and full screen.
// Set DESIGN_SHOTS to a folder to keep screenshots.
import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import type { Page } from '@playwright/test'
import { launchApp, newProject, summary, tmpDir } from '../electron/helpers/driver'
import type { WeftcutApi } from '../../src/shared/ipc'

const S = 1_000_000
const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const make = (args: string[], out: string) => { execFileSync(ffmpeg, ['-v', 'error', '-y', ...args, out]); return out }

async function connect(page: Page) {
  const api = await page.evaluate(() => (window as unknown as { api: WeftcutApi }).api.mcp.getInfo()) as { url: string; bearer_token: string }
  const client = new Client({ name: 'round-e2e', version: '1' }, { capabilities: {} })
  await client.connect(new StreamableHTTPClientTransport(new URL(api.url), { requestInit: { headers: { Authorization: `Bearer ${api.bearer_token}` } } }))
  return async <T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 120_000 })
    expect(result.isError, `${name}: ${JSON.stringify(result.content)}`).toBeFalsy()
    return (result.structuredContent ?? JSON.parse((result.content as Array<{ text: string }>)[0]!.text)) as T
  }
}

const layerOf = async (page: Page, id: string) => (await summary(page)).tracks.flatMap((t) => t.layers).find((l) => l.id === id)!
const params = async (page: Page, id: string) => (await layerOf(page, id)).params as unknown as Record<string, any>

test('the comfort round', async () => {
  test.setTimeout(600_000)
  const shots = process.env.DESIGN_SHOTS || tmpDir('weftcut-round-shots-')
  const shot = (page: Page, name: string) => page.screenshot({ path: path.join(shots, `${name}.png`) })
  const dir = tmpDir('weftcut-round-media-')
  const clip = (name: string, a: string, b: string) => make(['-f', 'lavfi', '-i', `gradients=s=1920x1080:c0=${a}:c1=${b}:x0=0:y0=0:x1=1920:y1=1080:speed=0.02:r=30:d=6`,
    '-f', 'lavfi', '-i', 'aevalsrc=0.4*sin(2*PI*330*t)*abs(sin(2*PI*0.7*t)):s=48000:d=6', '-vf', 'drawbox=x=710:y=290:w=500:h=500:color=white@0.8:t=fill',
    '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest'], path.join(dir, name))
  const beach = clip('beach.mp4', '0x8c6a55', '0xd9b99b')
  const field = clip('field.mp4', '0x5f735c', '0xafc0a7')

  const { app, page } = await launchApp({ userDataDir: tmpDir('weftcut-round-userdata-'), locale: 'he-IL' })
  try {
    await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]!; w.setContentSize(1536, 832) })
    await newProject(page, { parentFolder: tmpDir('weftcut-round-project-'), name: 'round', canvas: { width: 1920, height: 1080, fpsNum: 30, fpsDen: 1 } })
    await expect(page.locator('.edit-toolbar')).toBeVisible()
    await page.waitForTimeout(3000)

    const call = await connect(page)
    const media = (await call('import_media', { paths: [beach, field] })).media.map((m: any) => m.media_id)
    const video = (media_id: string, from: number, to: number) => ({ t_start_us: from * S, t_end_us: to * S, content: { kind: 'video', media_id, src_in_us: 0, audio: 'linked' } })
    const main = (await summary(page)).tracks.find((t) => (t as { role?: string }).role === 'a-roll')!.id
    const first = await call('add_layers', { layers: [{ ...video(media[0], 0, 5), track_id: main }] })
    await call('add_layers', { layers: [{ ...video(media[1], 5, 10), track_id: first.layers[0].track_id }] })
    const videoId = (await summary(page)).tracks.flatMap((t) => t.layers).find((l) => l.kind === 'VideoClip' && l.t_start_us === 0)!.id
    await page.waitForTimeout(2500)

    // With nothing selected the clip tools are out of the way.
    await expect(page.locator('[data-toolbar-action="mirror"]')).toHaveCount(0)
    await expect(page.locator('[data-toolbar-action="freeze"]')).toHaveCount(0)
    await shot(page, '1-default')

    // A click on a clip selects it and brings the playhead to the click.
    const block = page.locator(`[data-layer-id="${videoId}"]`)
    const box = (await block.boundingBox())!
    const at = { x: box.x + box.width * 0.6, y: box.y + box.height * 0.5 }
    await page.mouse.click(at.x, at.y)
    const playhead = page.getByTestId('timeline-playhead')
    await expect.poll(async () => { const p = (await playhead.boundingBox())!; return Math.abs(p.x + p.width / 2 - at.x) }).toBeLessThan(4)
    await expect(page.locator('[data-toolbar-action="mirror"]')).toBeVisible()
    await shot(page, '2-selected')

    // Fade dots: the picture's on the top part, the sound's on the strip below.
    const drag = async (testId: string, dx: number, within: string) => {
      const dot = page.locator(`${within} [data-testid="${testId}"]`)
      const d = (await dot.boundingBox())!
      await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2)
      await page.mouse.down()
      await page.mouse.move(d.x + d.width / 2 + dx, d.y + d.height / 2, { steps: 8 })
      await page.mouse.up()
    }
    await drag('video-fade-in-handle', 60, `[data-layer-id="${videoId}"]`)
    await expect.poll(async () => (await params(page, videoId)).fade_in_us).toBeGreaterThan(0)
    const audioId = (await summary(page)).tracks.flatMap((t) => t.layers).find((l) => l.kind === 'Audio' && l.t_start_us === 0)!.id
    await drag('fade-out-handle', -60, `[data-layer-id="${audioId}"]`)
    await expect.poll(async () => (await params(page, audioId)).fade_out_us).toBeGreaterThan(0)
    await shot(page, '3-fades')

    // Pressing the sound's dot selected the sound; go back to the picture.
    await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.5)

    // Sliders: right, up, size and brightness.
    await page.waitForTimeout(500)
    await shot(page, '3b-reselected')
    const before = (await params(page, videoId)).position ?? await params(page, videoId)
    const panel = page.getByTestId('transform-sliders')
    const thumb = (name: string) => panel.getByRole('slider', { name, exact: true })
    const posX = async () => { const p = await params(page, videoId); return (p.position?.x ?? p.x).value as number }
    const posY = async () => { const p = await params(page, videoId); return (p.position?.y ?? p.y).value as number }
    expect(before).toBeTruthy()
    const x0 = await posX()
    const y0 = await posY()
    await thumb('אופקי').focus()
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight')
    await expect.poll(posX).toBeGreaterThan(x0)
    await thumb('אנכי').focus()
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft')
    await expect.poll(posY).toBeLessThan(y0)
    await shot(page, '4-video-tab')
    await page.getByRole('complementary', { name: 'מאפיינים' }).getByRole('tab', { name: 'התאמה' }).click()
    await page.getByTestId('adjust-sliders').getByRole('slider', { name: 'בהירות' }).focus()
    for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight')
    await expect.poll(async () => (await layerOf(page, videoId)).effects.find((e) => e.kind === 'brightness')?.params.amount).toBeTruthy()
    await shot(page, '5-adjust-tab')
    await page.getByRole('complementary', { name: 'מאפיינים' }).getByRole('tab', { name: 'שמע' }).click()
    await shot(page, '6-audio-tab')
    await page.getByRole('complementary', { name: 'מאפיינים' }).getByRole('tab', { name: 'מהירות' }).click()
    await shot(page, '7-speed-tab')
    await page.getByRole('complementary', { name: 'מאפיינים' }).getByRole('tab', { name: 'וידאו' }).click()

    // Zoom the timeline all the way in: the ruler reads hundredths.
    const zoom = page.getByRole('slider', { name: 'זום לציר הזמן' })
    await zoom.focus()
    await page.keyboard.press('End')
    await expect.poll(() => page.locator('.edit-toolbar').evaluate(() => document.body.innerText.match(/0:0\d\.\d\d/g)?.length ?? 0)).toBeGreaterThan(1)
    // Scroll away, then the button brings the playhead back into view.
    await page.getByTestId('timeline-track-viewport').evaluate((e) => { e.scrollLeft = 0 })
    await page.locator('[data-toolbar-action="revealPlayhead"]').click()
    await expect.poll(async () => { const p = await playhead.boundingBox(); return !!p && p.x > 0 && p.x < 1536 }).toBe(true)
    await shot(page, '8-zoomed')
    await page.locator('[data-toolbar-action="zoomTimelineFit"]').click()

    // Canvas shape: tall, and the picture stays inside it.
    await page.getByRole('button', { name: 'צורת הפריים' }).click()
    await page.getByRole('menuitemradio', { name: '9:16' }).click()
    await expect.poll(async () => { const c = Object.values((await summary(page)).compositions as Record<string, any>)[0]; return `${c.width}x${c.height}` }).toBe('1080x1920')
    await expect.poll(async () => { const p = await params(page, videoId); return (p.scale_x as { value: number }).value }).toBeCloseTo(0.5625, 3)
    await page.waitForTimeout(1500)
    await shot(page, '9-tall')
    await page.getByRole('button', { name: 'צורת הפריים' }).click()
    await page.getByRole('menuitemradio', { name: '16:9' }).click()
    await expect.poll(async () => { const p = await params(page, videoId); return (p.scale_x as { value: number }).value }).toBeCloseTo(1, 3)

    await page.getByRole('button', { name: /איכות תצוגה/ }).click()
    await page.getByRole('menuitemradio', { name: /^נמוכה/ }).click()
    await expect(page.getByRole('button', { name: /איכות תצוגה/ })).toContainText('נמוכה')

    // Magnify: the small map appears and dragging its box moves the picture.
    await page.getByTestId('preview-zoom').click()
    await page.getByTestId('preview-zoom-popup').getByRole('button', { name: '200%' }).click()
    await page.keyboard.press('Escape')
    const map = page.getByTestId('preview-minimap')
    await expect(map).toBeVisible()
    const viewBox = () => map.locator('.preview-minimap-view').boundingBox()
    const from = (await viewBox())!
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
    await page.mouse.down()
    await page.mouse.move(from.x + from.width / 2 + 25, from.y + from.height / 2 + 10, { steps: 5 })
    await page.mouse.up()
    await expect.poll(async () => (await viewBox())!.x).toBeGreaterThan(from.x + 5)
    await shot(page, '10-magnified')
    await page.getByTestId('preview-zoom').click()
    await page.getByTestId('preview-zoom-popup').getByRole('button', { name: 'התאמה' }).click()
    await page.keyboard.press('Escape')
    await expect(map).toHaveCount(0)

    await page.getByTestId('preview-fullscreen').click()
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.className)).toBe('preview')
    await page.waitForTimeout(800)
    await shot(page, '11-fullscreen')
    await page.getByTestId('preview-fullscreen').click()
    await expect.poll(() => page.evaluate(() => !document.fullscreenElement)).toBe(true)
    await page.waitForTimeout(800)

    // Drag a panel: the drop target says where it will land. Then reset.
    const layoutOf = () => page.evaluate(() => [...document.querySelectorAll('.dv-groupview')].map((g) => {
      const r = g.getBoundingClientRect()
      return `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`
    }).sort().join(' | '))
    const original = await layoutOf()
    const tab = page.locator('.weft-dock-tab[data-panel-kind="attribute"]')
    const t = (await tab.boundingBox())!
    const timeline = (await page.getByTestId('timeline-track-viewport').boundingBox())!
    await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2)
    await page.mouse.down()
    await page.mouse.move(timeline.x + timeline.width / 2, timeline.y + timeline.height * 0.5, { steps: 12 })
    await page.mouse.move(timeline.x + timeline.width / 2 + 4, timeline.y + timeline.height * 0.5, { steps: 2 })
    await shot(page, '12-dragging')
    const caption = () => page.evaluate(() => [...document.querySelectorAll('.dv-drop-target-selection')]
      .map((e) => getComputedStyle(e, '::after').content).filter((c) => c !== 'none').join())
    await expect.poll(caption).toContain('יתווסף כלשונית')
    // Near the side of a window the caption names that side.
    await page.mouse.move(timeline.x + 60, timeline.y + timeline.height * 0.5, { steps: 8 })
    await expect.poll(caption).toContain('יוצב משמאל')
    await shot(page, '12b-dragging-left')
    await page.mouse.up()
    await expect.poll(layoutOf).not.toBe(original)
    await shot(page, '13-moved')
    await page.getByTestId('layout-menu').getByRole('button').click()
    await page.getByTestId('reset-layout-button').click()
    await expect.poll(layoutOf).toBe(original)
    await shot(page, '14-reset')
  } finally {
    await app.close()
  }
})
