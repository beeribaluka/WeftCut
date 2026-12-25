// A captioned Hebrew clip: a transcript with the word times the ivrit.ai model
// gave for a FLEURS recording, highlighted word by word. Frames of the export
// are written out to be looked at, the SRT is read back, and the Captions panel
// shows the controls.
import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { dockPanel, invokeCmd, launchApp, newProject, tmpDir, waitForHook } from '../electron/helpers/driver'
import type { WeftcutApi } from '../../src/shared/ipc'

const TEXT = 'יש הרבה השפעות חברתיות ופוליטיות, כמו השימוש בשיטה המטרית.'
const STARTS = [760, 760, 760, 890, 1430, 2420, 2480, 2900, 3210]

test('Hebrew captions light each spoken word and export as SRT', async ({}, info) => {
  test.setTimeout(240_000)
  const { app, page } = await launchApp({ locale: 'he-IL' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await newProject(page, { parentFolder: tmpDir('weftcut-captions-'), name: 'captions', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    const api = await page.evaluate(() => (window as unknown as { api: WeftcutApi }).api.mcp.getInfo()) as { url: string; bearer_token: string }
    const client = new Client({ name: 'captions-e2e', version: '1' }, { capabilities: {} })
    await client.connect(new StreamableHTTPClientTransport(new URL(api.url), { requestInit: { headers: { Authorization: `Bearer ${api.bearer_token}` } } }))
    const call = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
      const result = await client.callTool({ name, arguments: args })
      expect(result.isError, `${name}: ${JSON.stringify(result.content)}`).toBeFalsy()
      return result.structuredContent as T
    }
    // A coloured backdrop under the captions, so their shaded box shows.
    await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 4_500_000, content: { kind: 'color', color: { r: 40, g: 120, b: 200, a: 255 } } }] })
    const words = TEXT.split(' ').map((text, i) => ({ text, t_start_us: STARTS[i]! * 1000, t_end_us: (STARTS[i + 1] ?? 4000) * 1000 }))
    const made = await call<{ cue_layer_ids: string[] }>('apply_transcripts', { transcripts: [
      { word_timing: 'exact', segments: [{ text: TEXT, t_start_us: 500_000, t_end_us: 4_200_000, words }] },
    ] })
    await call('set_caption_highlight', { highlight_color: { r: 255, g: 214, b: 0, a: 255 }, highlight_bg: { r: 124, g: 58, b: 237, a: 255 },
      background: { r: 0, g: 0, b: 0, a: 170 }, words_per_line: 3, y: 1500 })
    expect(made.cue_layer_ids.length).toBeGreaterThan(0)

    await waitForHook(page, 'weftcutSampleComposite')
    await expect.poll(() => page.evaluate(() => !!(window as any).__weftcutTest.previewResourceProbe()), { timeout: 30_000 }).toBe(true)
    await page.evaluate(() => (window as any).__weftcutTest.weftcutSeekUs(2_500_000))
    await page.waitForTimeout(3000)
    await page.screenshot({ path: info.outputPath('preview.png') })

    const output = path.join(tmpDir('weftcut-captions-out-'), 'captions.mp4')
    const { job_id } = await call<{ job_id: string }>('start_export', {
      request_id: 'captions', output_path: output, preset_id: 'builtin:match',
      settings: { encoder_engine: 'native', hw_accel: 'software', include_audio: false, fps: 30 },
    })
    await expect.poll(async () => (await call<{ job: { state: string } }>('get_export_status', { job_id })).job.state, { timeout: 180_000 }).toBe('completed')
    for (const t of ['0.9', '2.5', '3.5']) execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-ss', t, '-i', output, '-frames:v', '1', info.outputPath(`export-${t}.png`)])

    // The same captions as an SRT file, written by the app itself.
    const srt = path.join(tmpDir('weftcut-captions-srt-'), 'captions.srt')
    await invokeCmd(page, 'save_captions_srt', { path: srt })
    const body = readFileSync(srt, 'utf8')
    expect(body.charCodeAt(0)).toBe(0xfeff)
    expect(body).toContain('-->')
    expect(body.replace(/\s+/g, ' ')).toContain('בשיטה המטרית.')
    info.annotations.push({ type: 'srt', description: body })
    console.log(body)

    // The same controls in the Captions panel.
    await page.keyboard.press('Escape')
    await page.locator('.menu-trigger').nth(2).click()
    await page.locator('.app-menu-item').filter({ hasText: /^כתובית|^כתוביות$/ }).first().click()
    const panel = dockPanel(page, 'caption')
    await expect(panel).toHaveCount(1)
    await panel.screenshot({ path: info.outputPath('captions-panel.png') })
    await client.close()
  } finally {
    await app.close()
  }
  expect(errors).toEqual([])
})
