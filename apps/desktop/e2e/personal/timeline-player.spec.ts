// The timeline and the player by keyboard and mouse: the keys an editor's hands
// know (also with the Hebrew layout on), copies, the shuttle, the loop, hover
// preview and frame shapes. Set DESIGN_SHOTS to a folder to keep screenshots.
import { test, expect, type Page } from '@playwright/test'
import path from 'node:path'
import fs from 'node:fs'
import { launchApp, newProject, summary, tmpDir } from '../electron/helpers/driver'
import { connect } from './fixtures/mcp'
import { makeFootage } from './fixtures/sampleFootage'

const S = 1_000_000
type Clip = { id: string; kind: string; t_start_us: number; t_end_us: number; enabled: boolean; params: any }

/** A key as the Windows Hebrew layout sends it. */
async function pressHebrew(page: Page, code: string, key: string, modifiers = 0) {
  const cdp = await page.context().newCDPSession(page)
  const event = { code, key, modifiers, windowsVirtualKeyCode: code.charCodeAt(3) }
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...event })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
  await cdp.detach()
}

test('the timeline and the player by the keys and the mouse', async () => {
  test.setTimeout(300_000)
  const shots = process.env.DESIGN_SHOTS || tmpDir('weftcut-timeline-shots-')
  fs.mkdirSync(shots, { recursive: true })
  const { clips, music } = makeFootage(tmpDir('weftcut-timeline-media-'), { count: 3, seconds: 4 })
  const { app, page } = await launchApp({ userDataDir: tmpDir('weftcut-timeline-userdata-'), locale: 'he-IL' })
  const shot = (name: string) => page.screenshot({ path: path.join(shots, `${name}.png`) })
  const root = async () => { const s = await summary(page) as any; return s.compositions[s.root_id] }
  const all = async (): Promise<Clip[]> => (await root()).tracks.flatMap((t: any) => t.layers)
  const videos = async () => (await all()).filter((l) => l.kind === 'VideoClip').sort((a, b) => a.t_start_us - b.t_start_us)
  const block = (id: string) => page.locator(`[data-layer-id="${id}"]`)
  const playheadX = async () => { const b = (await page.getByTestId('timeline-playhead').boundingBox())!; return b.x + b.width / 2 }
  try {
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setContentSize(1600, 900))
    await newProject(page, { parentFolder: tmpDir('weftcut-timeline-project-'), name: 'timeline', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    const { call, close } = await connect(page)
    const media = (await call('import_media', { paths: [...clips, music] })).media.map((m: { media_id: string }) => m.media_id) as string[]
    const main = (await root()).tracks.find((t: any) => t.role === 'a-roll').id
    for (const i of [0, 1, 2]) await call('add_layers', { layers: [{ t_start_us: i * 4 * S, t_end_us: (i + 1) * 4 * S, track_id: main, content: { kind: 'video', media_id: media[i], src_in_us: 0, audio: 'none' } }] })
    await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 12 * S, content: { kind: 'audio', media_id: media[3], src_in_us: 0 } }] })
    await page.waitForTimeout(1500)

    // A 720p clip fills a 1080p frame from the start.
    const first = (await videos())[0]!
    expect(first.params.scale_x.value).toBeCloseTo(1.5)
    expect([first.params.position.x.value, first.params.position.y.value]).toEqual([540, 960])

    // Split where the playhead is: a click brings it there. Hebrew layout on.
    const box = (await block(first.id).boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.7)
    await pressHebrew(page, 'KeyB', 'נ', 2)
    await expect.poll(async () => (await videos()).length).toBe(4)
    await pressHebrew(page, 'KeyZ', 'ז', 2)
    await expect.poll(async () => (await videos()).length).toBe(3)
    await page.keyboard.press('Control+Shift+B')
    await expect.poll(async () => (await all()).length).toBe(6)
    await page.keyboard.press('Control+z')
    await expect.poll(async () => (await all()).length).toBe(4)

    // Off and on again, by the key and as a mark on the clip.
    await block(first.id).click({ position: { x: box.width / 2, y: box.height * 0.7 } })
    await page.keyboard.press('v')
    await expect(block(first.id).locator('[data-badge="disabled"]')).toBeVisible()
    await page.keyboard.press('v')
    await expect(block(first.id).locator('[data-badge="disabled"]')).toHaveCount(0)

    // Two clips linked, cut and pasted together at the end.
    const [a, b] = await videos()
    await block(a!.id).click({ position: { x: 60, y: box.height * 0.7 } })
    await block(b!.id).click({ position: { x: 60, y: box.height * 0.7 }, modifiers: ['Shift'] })
    await page.keyboard.press('Control+g')
    await expect.poll(async () => (await root()).links.length).toBe(1)
    await page.keyboard.press('Control+Shift+g')
    await expect.poll(async () => (await root()).links.length).toBe(0)
    await page.keyboard.press('Control+d')
    await expect.poll(async () => (await videos()).length).toBe(5)
    await page.keyboard.press('Control+z')
    await expect.poll(async () => (await videos()).length).toBe(3)
    await block(a!.id).click({ position: { x: 60, y: box.height * 0.7 } })
    await page.keyboard.press('Control+x')
    await expect.poll(async () => (await videos()).length).toBe(2)
    await page.keyboard.press('End')
    await page.keyboard.press('Control+v')
    await expect.poll(async () => (await videos()).length).toBe(3)
    await page.keyboard.press('Control+z')
    await page.keyboard.press('Control+z')
    await expect.poll(async () => (await videos()).map((l) => l.id)).toEqual([a!.id, b!.id, expect.any(String)])

    // J K L.
    await page.keyboard.press('Home')
    await page.keyboard.press('l')
    await expect(page.locator('.transport-buttons .lucide-pause')).toBeVisible()
    await page.keyboard.press('l')
    await expect(page.getByTestId('player-rate')).toHaveText('2×')
    const from = await playheadX()
    await page.waitForTimeout(1000)
    expect(await playheadX()).toBeGreaterThan(from + 40)
    await page.keyboard.press('j')
    await expect(page.getByTestId('player-rate')).toHaveText('-1×')
    const back = await playheadX()
    await page.waitForTimeout(700)
    expect(await playheadX()).toBeLessThan(back)
    await page.keyboard.press('k')
    await expect(page.getByTestId('player-rate')).toHaveCount(0)

    // A marked second goes round and round.
    await page.keyboard.press('Home')
    const start = await playheadX()
    await page.keyboard.press('i')
    for (let i = 0; i < 1; i++) await page.keyboard.press('Shift+ArrowRight')
    const oneSecond = await playheadX()
    await page.keyboard.press('o')
    await page.getByTestId('player-loop').click()
    await page.keyboard.press('Home')
    await page.keyboard.press('Space')
    await page.waitForTimeout(3500)
    await expect(page.locator('.transport-buttons .lucide-pause, .transport-buttons .lucide-loader-circle')).toBeVisible()
    expect(await playheadX()).toBeLessThan(oneSecond + 12)
    await page.keyboard.press('Space')
    await page.getByTestId('player-loop').click()
    await page.keyboard.press('Alt+x')

    // Hover preview shows another moment and leaves the playhead alone.
    await page.keyboard.press('Home')
    // The colour near the picture's top left, as the window shows it.
    const picture = async () => {
      const b = (await page.locator('#video-surface').boundingBox())!
      return app.evaluate(async ({ BrowserWindow }, at) => {
        const image = await BrowserWindow.getAllWindows()[0]!.webContents.capturePage({ ...at, width: 4, height: 4 })
        return [...image.toBitmap().subarray(0, 3)]
      }, { x: Math.round(b.x + b.width / 2 - 60), y: Math.round(b.y + 60) })
    }
    const same = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]!) < 24)
    await page.waitForTimeout(500)
    const rest = await picture()
    await page.keyboard.press('s')
    const last = (await block((await videos())[2]!.id).boundingBox())!
    await page.mouse.move(last.x + 40, last.y + 30)
    await page.mouse.move(last.x + 60, last.y + 30)
    await expect(page.getByTestId('timeline-hover-line')).toBeVisible()
    await page.waitForTimeout(1200)
    await shot('hover-preview')
    expect(same(await picture(), rest)).toBe(false)
    expect(await playheadX()).toBeCloseTo(start, 0)
    await page.mouse.move(400, 300)
    await expect(page.getByTestId('timeline-hover-line')).toBeHidden()
    await expect.poll(async () => same(await picture(), rest)).toBe(true)
    await page.keyboard.press('s')

    // Frame shapes: 4:5, then a size of one's own, then back.
    const chip = page.locator('.player-chip').filter({ hasText: /:|מותאם/ })
    const shape = async () => { const c = await root(); return [c.width, c.height] }
    await chip.click()
    await page.getByRole('menuitemradio', { name: '4:5' }).click()
    await expect.poll(shape).toEqual([1080, 1350])
    await chip.click()
    await page.getByRole('menuitemradio', { name: 'מידה מותאמת…' }).click()
    await page.getByRole('textbox', { name: 'רוחב בפיקסלים' }).fill('1000')
    await page.getByRole('textbox', { name: 'גובה בפיקסלים' }).fill('1001')
    await expect(page.locator('.canvas-size-problem')).toBeVisible()
    await page.getByRole('textbox', { name: 'גובה בפיקסלים' }).fill('1400')
    await page.keyboard.press('Enter')
    await expect.poll(shape).toEqual([1000, 1400])
    // Enter closed the dialog and nothing else.
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('.preview-select-popup')).toHaveCount(0)
    await page.keyboard.press('Control+z')
    await page.keyboard.press('Control+z')
    await expect.poll(shape).toEqual([1080, 1920])
    expect((await videos())[0]!.params.scale_x.value).toBeCloseTo(1.5)

    // The music's beats, found by the app and drawn on the clip.
    const song = (await all()).find((l) => l.kind === 'Audio')!
    await block(song.id).click({ position: { x: 200, y: 60 } })
    await page.getByRole('button', { name: 'פעימות', exact: true }).click()
    await expect(page.getByTestId('clip-beats')).toBeVisible({ timeout: 30_000 })
    await shot('beats')

    // The clip's own menu.
    await block(a!.id).click({ button: 'right', position: { x: 60, y: box.height * 0.7 } })
    for (const name of ['גזירת הקליפים', 'שכפול הקליפים', 'ניגון הקליפ לאחור', 'הקפאת התמונה']) await expect(page.getByRole('menuitem', { name })).toBeVisible()
    await shot('clip-menu')
    await page.keyboard.press('Escape')

    // Ask Claude by the key.
    await page.keyboard.press('Control+k')
    await expect(page.locator('.weft-dock-panel[data-panel-kind="chat"] textarea')).toBeFocused()
    await shot('timeline-1600')
    await close()
  } finally {
    await app.close()
  }
})
