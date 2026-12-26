// The gallery at the top of the Captions panel: Hebrew and English fonts on
// their own buttons, ready styles applied to every caption, and the export
// drawing what the preview draws.
import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { dockPanel, dockTab, launchApp, newProject, summary, tmpDir, waitForHook } from '../electron/helpers/driver'
import type { WeftcutApi } from '../../src/shared/ipc'

const TEXT = 'הקיץ הזה מתחיל כאן ועכשיו עם Claude'

test('caption styles and fonts apply to the preview and the export', async ({}, info) => {
  test.setTimeout(600_000)
  const { app, page } = await launchApp({ locale: 'he-IL' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.setContentSize(1536, 960) })
    await newProject(page, { parentFolder: tmpDir('weftcut-looks-'), name: 'looks', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    const api = await page.evaluate(() => (window as unknown as { api: WeftcutApi }).api.mcp.getInfo()) as { url: string; bearer_token: string }
    const client = new Client({ name: 'looks-e2e', version: '1' }, { capabilities: {} })
    await client.connect(new StreamableHTTPClientTransport(new URL(api.url), { requestInit: { headers: { Authorization: `Bearer ${api.bearer_token}` } } }))
    const call = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
      const result = await client.callTool({ name, arguments: args })
      expect(result.isError, `${name}: ${JSON.stringify(result.content)}`).toBeFalsy()
      return result.structuredContent as T
    }
    await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 5_000_000, content: { kind: 'color', color: { r: 40, g: 120, b: 160, a: 255 } } }] })
    const words = TEXT.split(' ').map((text, i) => ({ text, t_start_us: 500_000 + i * 500_000, t_end_us: 1_000_000 + i * 500_000 }))
    await call('apply_transcripts', { transcripts: [{ word_timing: 'exact', segments: [{ text: TEXT, t_start_us: 500_000, t_end_us: 4_500_000, words }] }] })

    await dockTab(page, 'caption').click()
    const panel = dockPanel(page, 'caption')
    await expect(panel.locator('.caption-looks')).toBeVisible()
    await expect(panel.locator('.caption-model')).toBeVisible()
    await waitForHook(page, 'weftcutSampleComposite')
    await expect.poll(() => page.evaluate(() => !!(window as any).__weftcutTest.previewResourceProbe()), { timeout: 30_000 }).toBe(true)
    await page.evaluate(() => (window as any).__weftcutTest.weftcutSeekUs(2_200_000))

    const captionParams = async () => (await summary(page)).tracks.flatMap((t) => t.layers)
      .filter((l) => l.kind === 'Text').map((l) => l.params as { font_family: string; highlight_bg?: unknown })
    const shot = async (name: string) => {
      await page.waitForTimeout(1500)
      await page.screenshot({ path: info.outputPath(`${name}.png`) })
    }
    const exportFrame = async (name: string) => {
      const output = path.join(tmpDir('weftcut-looks-out-'), `${name}.mp4`)
      const { job_id } = await call<{ job_id: string }>('start_export', {
        request_id: name, output_path: output, preset_id: 'builtin:match',
        settings: { encoder_engine: 'native', hw_accel: 'software', include_audio: false, fps: 30 },
      })
      await expect.poll(async () => (await call<{ job: { state: string } }>('get_export_status', { job_id })).job.state, { timeout: 240_000 }).toBe('completed')
      execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-ss', '2.2', '-i', output, '-frames:v', '1', info.outputPath(`${name}-export.png`)])
      // The export reports itself in a dialog over the editor.
      await page.keyboard.press('Escape')
      await expect(page.locator('[data-slot="dialog-overlay"]')).toHaveCount(0)
    }

    await shot('styles')
    await panel.locator('[data-style="spoken-box"]').click()
    await expect.poll(async () => (await captionParams()).every((p) => !!p.highlight_bg)).toBe(true)
    await shot('spoken-box')
    await exportFrame('spoken-box')

    await panel.locator('.caption-tabs button').nth(1).click()
    await shot('fonts-hebrew')
    await panel.locator('[data-font="Karantina"]').click()
    await expect.poll(async () => (await captionParams()).every((p) => p.font_family === 'Karantina')).toBe(true)
    await shot('karantina')
    await exportFrame('karantina')

    await panel.locator('.caption-scripts button').nth(1).click()
    await shot('fonts-english')
    await panel.locator('[data-font="Bangers"]').click()
    await expect.poll(async () => (await captionParams()).every((p) => p.font_family === 'Bangers, Heebo')).toBe(true)
    await shot('bangers')
    await exportFrame('bangers')

    await panel.locator('.caption-tabs button').nth(2).click()
    await shot('motion')
    await client.close()
  } finally {
    await app.close()
  }
  expect(errors).toEqual([])
})
