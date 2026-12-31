// The editing workspace: the title bar, layouts, the player's row, the toolbar
// and the home screen, by mouse and in Hebrew. Set DESIGN_SHOTS to a folder to
// keep screenshots.
import { test, expect } from '@playwright/test'
import path from 'node:path'
import fs from 'node:fs'
import { launchApp, newProject, summary, tmpDir, invokeCmd } from '../electron/helpers/driver'
import { connect } from './fixtures/mcp'
import { makeFootage } from './fixtures/sampleFootage'

const S = 1_000_000

test('the workspace: title bar, layouts, player, toolbar and home screen', async () => {
  test.setTimeout(420_000)
  const shots = process.env.DESIGN_SHOTS || tmpDir('weftcut-workspace-shots-')
  fs.mkdirSync(shots, { recursive: true })
  const dir = tmpDir('weftcut-workspace-media-')
  const { clips, music } = makeFootage(dir, { count: 6, seconds: 4 })
  const parent = tmpDir('weftcut-workspace-project-')

  const { app, page } = await launchApp({ userDataDir: tmpDir('weftcut-workspace-userdata-'), locale: 'he-IL' })
  const size = (width: number, height: number) => app.evaluate(({ BrowserWindow }, s) => { BrowserWindow.getAllWindows()[0]!.setContentSize(s.width, s.height) }, { width, height })
  const shot = (name: string) => page.screenshot({ path: path.join(shots, `${name}.png`) })
  try {
    await size(1366, 768)
    await newProject(page, { parentFolder: parent, name: 'מודעת קיץ', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    await expect(page.locator('html')).toHaveAttribute('data-color-theme', 'studio')
    await expect(page.locator('.edit-toolbar')).toBeVisible()
    await page.waitForTimeout(3000)
    await shot('empty-1366')

    const { call, close } = await connect(page)
    const media = (await call('import_media', { paths: [...clips, music] })).media.map((m: { media_id: string }) => m.media_id) as string[]
    const main = (await summary(page)).tracks.find((t) => (t as { role?: string }).role === 'a-roll')!.id
    for (const [i, id] of media.slice(0, 6).entries()) {
      await call('add_layers', { layers: [{ t_start_us: i * 3 * S, t_end_us: (i + 1) * 3 * S, track_id: main, content: { kind: 'video', media_id: id, src_in_us: 0, audio: 'none' } }] })
    }
    await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 18 * S, content: { kind: 'audio', media_id: media[6], src_in_us: 0 } }] })
    await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 3 * S, content: { kind: 'text', content: 'קיץ חדש מתחיל' }, transform: { x: 540, y: 1480 } }] })
    await call('add_layers', { layers: [{ t_start_us: 6 * S, t_end_us: 9 * S, content: { kind: 'text', content: 'רק השבוע 20% הנחה' }, transform: { x: 540, y: 1480 } }] })
    const layers = (await summary(page)).tracks.flatMap((t) => t.layers)
    const video = layers.filter((l) => l.kind === 'VideoClip')
    await page.evaluate((id) => (window as any).__weftcutTest.revealLayer({ layerId: id }), video[0]!.id)
    await page.waitForTimeout(3500)
    await shot('default-1366')

    // The name is edited where it stands, and the rename is the project's.
    await page.getByTestId('project-name').click()
    await page.getByTestId('project-name-field').fill('קמפיין קיץ')
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await summary(page)).name).toBe('קמפיין קיץ')
    await expect(page.getByTestId('project-name')).toHaveText('קמפיין קיץ')
    await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'saved', { timeout: 15_000 })

    // The app menu holds every menu.
    await page.getByTestId('app-menu').click()
    await page.getByRole('menuitem', { name: 'קובץ' }).hover()
    await expect(page.getByRole('menuitem', { name: /ייצוא/ })).toBeVisible()
    await shot('menu-1366')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')

    // Each layout, then back to the first.
    await size(1920, 1040)
    await page.waitForTimeout(600)
    await shot('default-1920')
    const box = async (kind: string) => (await page.locator(`.weft-dock-panel[data-panel-kind="${kind}"]`).first().boundingBox())!
    const pick = async (preset: string) => {
      await page.getByTestId('layout-menu').getByRole('button').click()
      await page.getByTestId(`layout-${preset}`).click()
      await page.waitForTimeout(500)
    }
    const before = await box('timeline')
    await pick('vertical')
    expect((await box('preview')).height).toBeGreaterThan(before.height * 1.5)
    await shot('vertical-1920')
    await pick('timeline')
    expect((await box('timeline')).height).toBeGreaterThan(before.height * 1.2)
    await shot('timeline-1920')
    await pick('captions')
    await expect(page.locator('.weft-dock-panel[data-panel-kind="caption"]')).toHaveAttribute('data-panel-visible', 'true')
    await shot('captions-1920')
    await pick('claude')
    const chat = await box('chat')
    const player = await box('preview')
    const timeline = await box('timeline')
    expect(chat.x + 1 >= player.x + player.width || chat.x + chat.width <= player.x + 1).toBe(true)
    expect(chat.y + chat.height).toBeLessThanOrEqual(timeline.y + 1)
    await shot('claude-1920')
    await pick('default')
    expect(Math.abs((await box('timeline')).height - before.height)).toBeLessThan(4)

    // The player: magnify, shape, quality.
    await page.getByTestId('preview-zoom').click()
    await page.getByTestId('preview-zoom-popup').getByRole('button', { name: '200%' }).click()
    await expect(page.locator('.preview-minimap')).toBeVisible()
    await shot('zoom-1920')
    await page.getByTestId('preview-zoom-popup').getByRole('button', { name: 'התאמה' }).click()
    await page.keyboard.press('Escape')
    await expect(page.locator('.preview-minimap')).toHaveCount(0)

    // Home: the project with its cover, rename, duplicate.
    await page.waitForTimeout(7000)
    await invokeCmd(page, 'project_save')
    await page.getByTestId('app-menu').click()
    await page.getByRole('menuitem', { name: 'קובץ' }).hover()
    await page.getByRole('menuitem', { name: /שמירה וסגירה/ }).click()
    await expect(page.locator('.home-card')).toHaveCount(1)
    await expect(page.locator('.home-card img')).toBeVisible()
    await expect(page.locator('.home-card-duration')).toHaveText('0:18')
    await page.locator('.home-card').hover()
    await page.locator('.home-card-menu').click()
    await page.getByRole('menuitem', { name: 'שכפול' }).click()
    await expect(page.locator('.home-card')).toHaveCount(2)
    await shot('home-1920')
    await size(1366, 768)
    await page.waitForTimeout(400)
    await shot('home-1366')
    await page.getByRole('searchbox').fill('אין כזה')
    await expect(page.locator('.home-card')).toHaveCount(0)
    await page.getByRole('searchbox').fill('')
    await page.locator('.home-card-open').first().click()
    await expect(page.locator('.edit-toolbar')).toBeVisible({ timeout: 30_000 })
    await close()
  } finally {
    await app.close()
  }
})
