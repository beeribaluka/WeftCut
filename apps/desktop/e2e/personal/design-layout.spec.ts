// The redesigned editor: the default layout and glass theme, the toolbar, the
// main track magnet through the UI's own commands, the volume line and fade dots
// on a sound clip, the keyframe button, the Claude column and the color themes.
// Set DESIGN_SHOTS to a folder to keep screenshots.
import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import type { Page } from '@playwright/test'
import { launchApp, newProject, summary, tmpDir, invokeCmd } from '../electron/helpers/driver'
import type { WeftcutApi } from '../../src/shared/ipc'

const S = 1_000_000
const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const make = (args: string[], out: string) => { execFileSync(ffmpeg, ['-v', 'error', '-y', ...args, out]); return out }

async function connect(page: Page) {
  const api = await page.evaluate(() => (window as unknown as { api: WeftcutApi }).api.mcp.getInfo()) as { url: string; bearer_token: string }
  const client = new Client({ name: 'design-e2e', version: '1' }, { capabilities: {} })
  await client.connect(new StreamableHTTPClientTransport(new URL(api.url), { requestInit: { headers: { Authorization: `Bearer ${api.bearer_token}` } } }))
  return async <T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
    const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 120_000 })
    expect(result.isError, `${name}: ${JSON.stringify(result.content)}`).toBeFalsy()
    return (result.structuredContent ?? JSON.parse((result.content as Array<{ text: string }>)[0]!.text)) as T
  }
}

const aRoll = async (page: Page) => (await summary(page)).tracks.find((t) => t.layers.some((l) => l.kind === 'VideoClip'))!.layers
  .map((l) => [l.t_start_us, l.t_end_us])

test('the glass layout, the toolbar, sound clips, Claude and the color themes', async () => {
  test.setTimeout(600_000)
  const shots = process.env.DESIGN_SHOTS || tmpDir('weftcut-design-shots-')
  const dir = tmpDir('weftcut-design-media-')
  const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p']
  const clip = (name: string, a: string, b: string) => make(['-f', 'lavfi', '-i', `gradients=s=1080x1920:c0=${a}:c1=${b}:x0=0:y0=0:x1=1080:y1=1920:speed=0.02:r=30:d=6`,
    '-vf', 'drawbox=x=290:y=760:w=500:h=500:color=white@0.8:t=fill', ...enc], path.join(dir, name))
  const beach = clip('beach.mp4', '0x8c6a55', '0xd9b99b')
  const field = clip('field.mp4', '0x5f735c', '0xafc0a7')
  const sea = clip('sea.mp4', '0x52707e', '0xa9c1cc')
  const music = make(['-f', 'lavfi', '-i', 'aevalsrc=0.2*sin(2*PI*220*t)*exp(-6*mod(t\\,0.5)):s=48000:d=16'], path.join(dir, 'music.wav'))

  const { app, page } = await launchApp({ userDataDir: tmpDir('weftcut-design-userdata-'), locale: 'he-IL' })
  try {
    await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]!; w.setContentSize(1536, 832) })
    await newProject(page, { parentFolder: tmpDir('weftcut-design-project-'), name: 'first-video', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    await expect(page.locator('html')).toHaveAttribute('data-color-theme', 'studio')
    await invokeCmd(page, 'app_settings_set', { patch: { color_theme: 'glass' } })
    await expect(page.locator('html')).toHaveAttribute('data-color-theme', 'glass')
    await expect(page.locator('.edit-toolbar')).toBeVisible()
    // The launch splash fades out over the editor.
    await page.waitForTimeout(3000)
    await page.screenshot({ path: path.join(shots, 'empty.png') })
    // The dock fits its host: no scrollbar eats the right edge.
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.dv-view:has(> .weft-dockview)')]
      .every((e) => e.clientWidth === Math.round(e.getBoundingClientRect().width)))).toBe(true)

    const call = await connect(page)
    const media = (await call('import_media', { paths: [beach, field, sea, music] })).media.map((m: any) => m.media_id)
    const video = (media_id: string, from: number, to: number) => ({ t_start_us: from * S, t_end_us: to * S, content: { kind: 'video', media_id, src_in_us: 0, audio: 'none' } })
    const tracks = (await summary(page)).tracks
    const main = tracks.find((t) => (t as { role?: string }).role === 'a-roll')!.id
    const first = await call('add_layers', { layers: [{ ...video(media[0], 0, 5), track_id: main }] })
    const lane = first.layers[0].track_id
    const second = (await call('add_layers', { layers: [{ ...video(media[1], 5, 9), track_id: lane }] })).layers[0].layer_id
    await call('add_layers', { layers: [{ ...video(media[2], 9, 14), track_id: lane }] })
    await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 14 * S, content: { kind: 'audio', media_id: media[3], src_in_us: 0 } }] })
    await call('add_layers', { layers: [{ t_start_us: 1 * S, t_end_us: 4 * S, content: { kind: 'text', content: 'קיץ מתחיל כאן' }, transform: { x: 540, y: 1500 } }] })


    // The new sound track sits under the picture.
    expect((await summary(page)).tracks[0]!.layers.map((l) => l.kind)).toEqual(['Audio'])

    // A user delete closes the hole; the toolbar's magnet button switches that off.
    await invokeCmd(page, 'delete_layers', { layerIds: [second] })
    await expect.poll(() => aRoll(page)).toEqual([[0, 5 * S], [5 * S, 10 * S]])
    await invokeCmd(page, 'project_undo')
    await expect.poll(async () => (await aRoll(page)).length).toBe(3)
    const magnet = page.locator('[data-toolbar-action="magnet"]')
    await expect(magnet).toHaveAttribute('aria-pressed', 'true')
    await magnet.click()
    await expect(magnet).toHaveAttribute('aria-pressed', 'false')
    await invokeCmd(page, 'delete_layers', { layerIds: [second] })
    await expect.poll(() => aRoll(page)).toEqual([[0, 5 * S], [9 * S, 14 * S]])
    await invokeCmd(page, 'project_undo')
    await magnet.click()

    // Select a clip and use a toolbar operation on it.
    await page.locator(`[data-layer-id="${second}"]`).click()
    await page.locator('[data-toolbar-action="mirror"]').click()
    await expect.poll(async () => ((await summary(page)).tracks.flatMap((t) => t.layers).find((l) => l.id === second)!.params as { flip_h?: boolean }).flip_h).toBe(true)
    await page.waitForTimeout(2500)
    await page.screenshot({ path: path.join(shots, 'glass.png') })

    // The keyframe button pins the selected clip at the playhead, then unpins it.
    // Drag the music clip's level line up, and a fade in from its start.
    const tune = (await summary(page)).tracks.flatMap((t) => t.layers).find((l) => l.kind === 'Audio')!
    const sound = async () => (await summary(page)).tracks.flatMap((t) => t.layers).find((l) => l.id === tune.id)!.params as { gain_db: { value: number }; fade_in_us: number; fade_out_us: number }
    await page.locator(`[data-layer-id="${tune.id}"]`).scrollIntoViewIfNeeded()
    const clipBox = (await page.locator(`[data-layer-id="${tune.id}"]`).boundingBox())!
    const line = page.locator(`[data-layer-id="${tune.id}"] [data-testid="volume-line"]`)
    const lineBox = (await line.boundingBox())!
    await page.mouse.move(clipBox.x + 90, lineBox.y + lineBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(clipBox.x + 90, lineBox.y - 9, { steps: 6 })
    await page.screenshot({ path: path.join(shots, 'volume-drag.png') })
    await page.mouse.up()
    await expect.poll(async () => (await sound()).gain_db.value).toBeGreaterThan(1)
    for (const [side, dx] of [['in', 90], ['out', -90]] as const) {
      const dot = (await page.locator(`[data-layer-id="${tune.id}"] [data-testid="fade-${side}-handle"]`).boundingBox())!
      await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2)
      await page.mouse.down()
      await page.mouse.move(dot.x + dot.width / 2 + dx, dot.y + dot.height / 2, { steps: 6 })
      await page.mouse.up()
    }
    await expect.poll(async () => (await sound()).fade_in_us).toBeGreaterThan(200_000)
    await expect.poll(async () => (await sound()).fade_out_us).toBeGreaterThan(200_000)
    // The drags moved no clip.
    expect((await summary(page)).tracks.flatMap((t) => t.layers).find((l) => l.id === tune.id)!.t_start_us).toBe(tune.t_start_us)
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(shots, 'sound.png') })

    // The playhead is taken by its line, down over the clips, and dragged along;
    // no clip moves with it.
    const playheadX = async () => (await page.getByTestId('timeline-playhead').boundingBox())!.x
    const clipStarts = async () => (await summary(page)).tracks.flatMap((t) => t.layers).map((l) => `${l.id}:${l.t_start_us}-${l.t_end_us}`).sort().join()
    const unmoved = await clipStarts()
    const viewport = page.getByTestId('timeline-track-viewport')
    const view = (await viewport.boundingBox())!
    const from = await playheadX()
    await page.mouse.move(from + 1, view.y + view.height - 20)
    await page.mouse.down()
    await page.mouse.move(from + 240, view.y + view.height - 20, { steps: 8 })
    await page.screenshot({ path: path.join(shots, 'playhead-drag.png') })
    await page.mouse.up()
    await expect.poll(playheadX).toBeGreaterThan(from + 200)
    expect(await clipStarts()).toBe(unmoved)
    // On the edge between two rows, where the row-height handle runs across.
    const edge = (await page.getByTestId('track-height-handle').first().boundingBox())!
    const onEdge = await playheadX()
    await page.mouse.move(onEdge + 1, edge.y + edge.height / 2)
    await page.mouse.down()
    await page.mouse.move(onEdge + 41, edge.y + edge.height / 2, { steps: 4 })
    await page.mouse.up()
    await expect.poll(playheadX).toBeGreaterThan(onEdge + 30)
    // And back to the start, grabbed from above the clips this time.
    await page.mouse.move(await playheadX(), view.y + 6)
    await page.mouse.down()
    await page.mouse.move(from - 60, view.y + 6, { steps: 8 })
    await page.mouse.up()
    await expect.poll(playheadX).toBeLessThan(from + 2)

    // Up and down on the wheel moves between the rows, never along the time.
    await page.locator('[data-toolbar-action="rowsTaller"]').click()
    await page.locator('[data-toolbar-action="rowsTaller"]').click()
    const scrolled = () => viewport.evaluate((e) => ({ top: e.scrollTop, left: e.scrollLeft, room: e.scrollHeight - e.clientHeight }))
    await viewport.evaluate((e) => { e.scrollTop = 0 })
    expect((await scrolled()).room).toBeGreaterThan(20)
    await page.mouse.move(view.x + view.width / 2, view.y + view.height / 2)
    await page.mouse.wheel(0, 400)
    await expect.poll(async () => (await scrolled()).top).toBeGreaterThan(20)
    expect((await scrolled()).left).toBe(0)
    await page.screenshot({ path: path.join(shots, 'rows-taller.png') })
    await page.mouse.wheel(0, -2000)
    await expect.poll(async () => (await scrolled()).top).toBe(0)
    await page.locator('[data-toolbar-action="rowsShorter"]').click()
    await page.locator('[data-toolbar-action="rowsShorter"]').click()

    // The clip at the start, where the playhead stands.
    const opening = (await summary(page)).tracks.flatMap((t) => t.layers).find((l) => l.kind === 'VideoClip' && l.t_start_us === 0)!.id
    const keyed = async () => ((await summary(page)).tracks.flatMap((t) => t.layers).find((l) => l.id === opening)!.params as { opacity: { mode: string } }).opacity.mode
    await page.locator(`[data-layer-id="${opening}"]`).click()
    const diamond = page.locator('[data-toolbar-action="keyframe"]')
    await diamond.click()
    await expect.poll(keyed).toBe('Keyframed')
    await expect(diamond).toHaveAttribute('aria-pressed', 'true')
    await page.screenshot({ path: path.join(shots, 'keyframe.png') })
    await diamond.click()
    await expect.poll(keyed).toBe('Static')

    await page.locator('[data-toolbar-action="allTools"]').click()
    await expect(page.getByTestId('tool-sheet')).toBeVisible()
    await page.screenshot({ path: path.join(shots, 'all-tools.png') })
    await page.keyboard.press('Escape')

    await page.getByTestId('claude-button').click()
    await expect(page.locator('.chat-panel')).toBeVisible()
    await page.waitForTimeout(1200)
    await page.screenshot({ path: path.join(shots, 'claude.png') })
    await page.getByTestId('app-menu').click()
    await page.getByRole('menuitem', { name: 'צבעי התצוגה' }).hover()
    await page.getByRole('menuitem', { name: 'זכוכית כהה' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-color-theme', 'glass-dark')
    await page.waitForTimeout(1500)
    await page.screenshot({ path: path.join(shots, 'claude-dark.png') })
    await page.getByTestId('claude-button').click()
    await expect(page.locator('.chat-panel')).toHaveCount(0)

    for (const tab of ['text', 'role-mixer', 'effect', 'transitions', 'caption', 'media']) {
      await page.locator(`.weft-dock-tab[data-panel-kind="${tab}"]`).click()
      await page.waitForTimeout(500)
      await page.screenshot({ path: path.join(shots, `tab-${tab}.png`) })
    }
    await page.locator('.weft-dock-tab[data-panel-kind="text"]').click()
    const before = (await summary(page)).tracks.flatMap((t) => t.layers).length
    await page.locator('.library-card:visible').first().click()
    await expect.poll(async () => (await summary(page)).tracks.flatMap((t) => t.layers).length).toBe(before + 1)

    for (const theme of ['classic', 'cream', 'modern', 'tech', 'soft', 'nature', 'dark', 'glass-dark']) {
      await invokeCmd(page, 'app_settings_set', { patch: { color_theme: theme } })
      await expect(page.locator('html')).toHaveAttribute('data-color-theme', theme)
      await page.waitForTimeout(1500)
      await page.screenshot({ path: path.join(shots, `theme-${theme}.png`) })
    }
    await invokeCmd(page, 'app_settings_set', { patch: { color_theme: 'glass' } })
    await page.keyboard.press('Control+Comma')
    await page.waitForTimeout(800)
    await page.screenshot({ path: path.join(shots, 'settings.png') })
  } finally {
    await app.close()
  }
})
