// The entrance presets on Hebrew titles: frames of the export are written out
// to be looked at, and the panel section reads and changes the preset.
import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { launchApp, newProject, tmpDir, waitForHook } from '../electron/helpers/driver'
import type { WeftcutApi } from '../../src/shared/ipc'

test('text entrance presets play in preview and export', async ({}, info) => {
  test.setTimeout(240_000)
  const { app, page } = await launchApp({ locale: 'en-US' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await newProject(page, { parentFolder: tmpDir('weftcut-textanim-'), name: 'text', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    const api = await page.evaluate(() => (window as unknown as { api: WeftcutApi }).api.mcp.getInfo()) as { url: string; bearer_token: string }
    const client = new Client({ name: 'hebrew-text-e2e', version: '1' }, { capabilities: {} })
    await client.connect(new StreamableHTTPClientTransport(new URL(api.url), { requestInit: { headers: { Authorization: `Bearer ${api.bearer_token}` } } }))
    const call = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
      const result = await client.callTool({ name, arguments: args })
      expect(result.isError, `${name}: ${JSON.stringify(result.content)}`).toBeFalsy()
      return result.structuredContent as T
    }
    const intros = ['Pop', 'ScaleIn', 'BlurIn', 'WordReveal']
    const made = await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: intros.map((intro, i) => (
      { t_start_us: 0, t_end_us: 3_000_000, content: { kind: 'text', content: i === 3 ? 'חדש: iPhone 17 Pro, רק היום ב-₪199.90 (עד 3)' : `קפה טרי ${intro}!` }, transform: { x: 540, y: 300 + i * 300 } })) })
    for (const [i, { layer_id }] of made.layers.entries()) {
      await call('update_layer_params', { layer_id, patch: { kind: 'Text', intro: intros[i], intro_us: 2_000_000, intro_easing: i === 0 ? null : 'Linear', font_size_px: 90, box_w: 960, outline_width: 4 } })
    }
    await waitForHook(page, 'weftcutSampleComposite')
    await expect.poll(() => page.evaluate(() => !!(window as any).__weftcutTest.previewResourceProbe()), { timeout: 30_000 }).toBe(true)
    await page.evaluate(() => (window as any).__weftcutTest.weftcutSeekUs(900_000))
    await page.waitForTimeout(3000)
    await page.screenshot({ path: info.outputPath('preview.png') })

    const output = path.join(tmpDir('weftcut-textanim-out-'), 'anim.mp4')
    const { job_id } = await call<{ job_id: string }>('start_export', {
      request_id: 'text-anim', output_path: output, preset_id: 'builtin:match',
      settings: { encoder_engine: 'native', hw_accel: 'software', include_audio: false, fps: 30 },
    })
    await expect.poll(async () => (await call<{ job: { state: string } }>('get_export_status', { job_id })).job.state, { timeout: 180_000 }).toBe('completed')
    for (const t of ['0.2', '0.9', '2.5']) execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-ss', t, '-i', output, '-frames:v', '1', info.outputPath(`export-${t}.png`)])

    // The panel shows the preset and changes it.
    await page.getByRole('button', { name: 'Dismiss' }).click()
    await page.evaluate((id) => (window as any).__weftcutTest.revealLayer({ layerId: id }), made.layers[0]!.layer_id)
    await page.getByRole('tab', { name: 'Animation', exact: true }).click()
    const section = page.locator('.prop-section[aria-label="Animation"]')
    await expect(section).toContainText('Pop')
    await section.scrollIntoViewIfNeeded()
    await page.screenshot({ path: info.outputPath('panel.png') })
    await section.getByRole('combobox', { name: 'Entrance', exact: true }).click()
    await page.getByRole('option', { name: 'Scale in' }).click()
    await expect(section.getByRole('combobox', { name: 'Entrance', exact: true })).toContainText('Scale in')
    await page.screenshot({ path: info.outputPath('panel-after.png') })
    await client.close()
  } finally {
    await app.close()
  }
  expect(errors).toEqual([])
})
