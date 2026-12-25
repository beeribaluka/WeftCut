// The four Hebrew test strings as title layers and one in the karaoke Motif:
// preview and export frames are written out to be looked at, and the export
// must match the preview.
import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { launchApp, newProject, tmpDir, waitForHook } from '../electron/helpers/driver'
import type { WeftcutApi } from '../../src/shared/ipc'

const STRINGS = ['מבצע 50% הנחה!', 'חדש: iPhone 17 Pro, רק היום', '(עד 3 יחידות) ב-₪199.90', 'קפה טרי. מאפה חם. בוקר טוב!']

test('Hebrew titles render right to left in preview and export', async ({}, info) => {
  test.setTimeout(240_000)
  const { app, page } = await launchApp({ locale: 'he-IL' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await newProject(page, { parentFolder: tmpDir('weftcut-hetext-'), name: 'text', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    const api = await page.evaluate(() => (window as unknown as { api: WeftcutApi }).api.mcp.getInfo()) as { url: string; bearer_token: string }
    const client = new Client({ name: 'hebrew-text-e2e', version: '1' }, { capabilities: {} })
    await client.connect(new StreamableHTTPClientTransport(new URL(api.url), { requestInit: { headers: { Authorization: `Bearer ${api.bearer_token}` } } }))
    const call = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
      const result = await client.callTool({ name, arguments: args })
      expect(result.isError, `${name}: ${JSON.stringify(result.content)}`).toBeFalsy()
      return result.structuredContent as T
    }
    const made = await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: STRINGS.map((content, i) => (
      { t_start_us: 0, t_end_us: 3_000_000, content: { kind: 'text', content }, transform: { x: 540, y: 300 + i * 260 } })) })
    // Wrapped, in a narrow box: the punctuation stays at the line's left end.
    const wrapped = await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: [{ t_start_us: 0, t_end_us: 3_000_000, transform: { x: 540, y: 1400 },
      content: { kind: 'text', content: 'קפה טרי. מאפה חם. בוקר טוב! (נִקּוּד: שָׁלוֹם)' } }] })
    // A box as wide as most of the frame, so long lines wrap inside it.
    for (const { layer_id } of [...made.layers, ...wrapped.layers]) await call('update_layer_params', { layer_id, patch: { kind: 'Text', box_w: 960 } })
    const all = await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: [
      { t_start_us: 0, t_end_us: 3_000_000, content: { kind: 'motif', motif_id: 'text-fx', props: { text: 'מבצע 50% הנחה!', effect: 'karaoke', v_align: 'bottom' } } },
    ] })
    expect(made.layers.length + all.layers.length).toBe(5)

    await waitForHook(page, 'weftcutSampleComposite')
    await expect.poll(() => page.evaluate(() => !!(window as any).__weftcutTest.previewResourceProbe()), { timeout: 30_000 }).toBe(true)
    await page.evaluate(() => (window as any).__weftcutTest.weftcutSeekUs(1_500_000))
    await page.waitForTimeout(4000)
    await page.screenshot({ path: info.outputPath('preview.png') })

    const output = path.join(tmpDir('weftcut-hetext-out-'), 'he.mp4')
    const { job_id } = await call<{ job_id: string }>('start_export', {
      request_id: 'he-text', output_path: output, preset_id: 'builtin:match',
      settings: { encoder_engine: 'native', hw_accel: 'software', include_audio: false, fps: 30 },
    })
    await expect.poll(async () => (await call<{ job: { state: string } }>('get_export_status', { job_id })).job.state, { timeout: 180_000 }).toBe('completed')
    execFileSync(process.env.FFMPEG || 'ffmpeg', ['-v', 'error', '-y', '-ss', '1.5', '-i', output, '-frames:v', '1', info.outputPath('export.png')])
    await client.close()
  } finally {
    await app.close()
  }
  expect(errors).toEqual([])
})
