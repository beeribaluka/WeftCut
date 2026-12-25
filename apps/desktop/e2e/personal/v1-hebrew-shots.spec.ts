// The Hebrew interface in the running app: right-to-left document, the
// timeline still left to right, and pictures of it to look at.
import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { launchApp, newProject, importAndPlaceMedia, tmpDir, waitForHook } from '../electron/helpers/driver'

test('Hebrew interface: right to left, timeline left to right', async ({}, info) => {
  test.setTimeout(180_000)
  const media = tmpDir('weftcut-he-media-')
  const video = path.join(media, 'clip.mp4')
  execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', video])
  const { app, page } = await launchApp({ locale: 'he-IL' })
  try {
    await expect.poll(() => page.evaluate(() => document.documentElement.dir)).toBe('rtl')
    await page.screenshot({ path: info.outputPath('start.png') })
    await newProject(page, { parentFolder: tmpDir('weftcut-he-project-'), name: 'עברית', canvas: { width: 640, height: 360, fpsNum: 30, fpsDen: 1 } })
    const { layerId } = await importAndPlaceMedia(page, { mediaAbsPath: video })
    await waitForHook(page, 'revealLayer')
    await page.evaluate((id) => (window as any).__weftcutTest.revealLayer({ layerId: id }), layerId)
    await expect(page.locator('.prop-section[aria-label="כלי קליפ"]')).toBeVisible()
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('[data-panel-kind="timeline"].weft-dock-panel')!).direction)).toBe('ltr')
    await page.waitForTimeout(1500)
    await page.screenshot({ path: info.outputPath('editor.png') })
    await page.keyboard.press('Control+,')
    await page.waitForTimeout(800)
    await page.screenshot({ path: info.outputPath('settings.png') })
  } finally {
    await app.close()
  }
})
