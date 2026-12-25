// The Version 1 editing tools against the running app: every edit goes through
// MCP, the exported file's pixels are read back, the preview's composite is
// compared with them, and the project is saved, reopened and undone.
import { test, expect, type Page } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { execFileSync } from 'node:child_process'
import { statSync } from 'node:fs'
import path from 'node:path'
import { launchApp, newProject, tmpDir, invokeCmd, summary, waitForHook } from '../electron/helpers/driver'
import type { WeftcutApi } from '../../src/shared/ipc'

const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const ff = (args: string[]) => execFileSync(ffmpeg, ['-v', 'error', '-y', ...args], { timeout: 60_000 })

const PALETTE = { red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255], white: [255, 255, 255], black: [0, 0, 0], yellow: [255, 255, 0], cyan: [0, 255, 255] } as const
type Colour = keyof typeof PALETTE
const nearest = (rgb: readonly number[]): Colour => (Object.keys(PALETTE) as Colour[])
  .reduce((best, name) => {
    const d = (c: Colour) => rgb.reduce((s, v, i) => s + (v - PALETTE[c][i]!) ** 2, 0)
    return d(name) < d(best) ? name : best
  })

/** [time s, x, y, what must be there, why] on the 640x360 canvas. */
const EXPECTED: Array<[number, number, number, Colour, string]> = [
  [0.5, 320, 180, 'white', 'reversed: the last second plays first'],
  [1.2, 320, 180, 'blue', 'reversed: third second'],
  [2.2, 320, 180, 'blue', 'freeze frame holds the source picture'],
  [3.7, 320, 180, 'green', 'after the freeze the clip goes on'],
  [4.7, 320, 180, 'red', 'reversed: the first second plays last'],
  [5.5, 100, 180, 'cyan', 'mirrored image, left'],
  [5.5, 540, 180, 'yellow', 'mirrored image, right'],
  [6.5, 40, 40, 'black', 'outside the rectangle mask'],
  [6.5, 240, 180, 'yellow', 'inside the mask, left'],
  [6.5, 400, 180, 'cyan', 'inside the mask, right'],
  [7.5, 160, 180, 'black', 'cropped away'],
  [7.5, 480, 180, 'cyan', 'kept by the crop'],
]

async function connect(page: Page): Promise<{ client: Client; call: <T>(name: string, args?: Record<string, unknown>) => Promise<T> }> {
  const info = await page.evaluate(() => (window as unknown as { api: WeftcutApi }).api.mcp.getInfo()) as { url: string; bearer_token: string }
  const client = new Client({ name: 'v1-tools-e2e', version: '1' }, { capabilities: {} })
  await client.connect(new StreamableHTTPClientTransport(new URL(info.url), { requestInit: { headers: { Authorization: `Bearer ${info.bearer_token}` } } }))
  const call = async <T>(name: string, args: Record<string, unknown> = {}): Promise<T> => {
    const result = await client.callTool({ name, arguments: args })
    expect(result.isError, `${name}: ${JSON.stringify(result.content)}`).toBeFalsy()
    return result.structuredContent as T
  }
  return { client, call }
}

/** The parts of the timeline an edit changes, without ids that do not matter. */
const shape = async (page: Page) => (await summary(page)).tracks.map((t) => t.layers.map((l) => ({
  kind: l.kind, start: l.t_start_us, end: l.t_end_us, reversed: l.reversed ?? false,
  params: l.params, effects: l.effects.map((e) => ({ kind: e.kind, params: e.params })),
})))

test('Version 1 tools: edit over MCP, preview and export agree, save, reopen, undo', async ({}, info) => {
  test.setTimeout(300_000)
  const media = tmpDir('weftcut-v1-media-')
  const video = path.join(media, 'seconds.mp4')
  ff(['-f', 'lavfi', '-i', 'color=c=0xff0000:s=640x360:r=30:d=1', '-f', 'lavfi', '-i', 'color=c=0x00ff00:s=640x360:r=30:d=1',
    '-f', 'lavfi', '-i', 'color=c=0x0000ff:s=640x360:r=30:d=1', '-f', 'lavfi', '-i', 'color=c=white:s=640x360:r=30:d=1',
    '-f', 'lavfi', '-i', 'sine=frequency=440:duration=4', '-filter_complex', '[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0[v]',
    '-map', '[v]', '-map', '4:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', video])
  const image = path.join(media, 'halves.png')
  ff(['-f', 'lavfi', '-i', 'color=c=0xffff00:s=640x360:d=1', '-vf', 'drawbox=x=320:y=0:w=320:h=360:color=0x00ffff:t=fill', '-frames:v', '1', image])

  const userDataDir = tmpDir('weftcut-v1-userdata-')
  const parent = tmpDir('weftcut-v1-project-')
  let { app, page } = await launchApp({ userDataDir })
  const errors: string[] = []
  const watch = (p: Page) => { p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (/Could not initialize shader|shader is not compiled/i.test(m.text())) errors.push(m.text()) }) }
  watch(page)
  let project = ''
  let saved: unknown
  try {
    const { client, call } = await connect(page)
    // Through the window, as a person would, so the editor is on screen.
    await newProject(page, { parentFolder: parent, name: 'v1', canvas: { width: 640, height: 360, fpsNum: 30, fpsDen: 1 } })
    project = path.join(parent, 'v1')
    const imported = await call<{ media: Array<{ media_id: string }> }>('import_media', { paths: [video, image] })
    const [videoId, imageId] = imported.media.map((i) => i.media_id)
    const [clip] = (await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: [
      { t_start_us: 0, t_end_us: 4_000_000, content: { kind: 'video', media_id: videoId, src_in_us: 0, audio: 'linked' } },
    ] })).layers

    // Reverse (sound too), then hold the frame at 1.5 s for a second.
    await call('reverse_clip', { layer_id: clip!.layer_id })
    await call('freeze_frame', { layer_id: clip!.layer_id, t_us: 1_500_000, duration_us: 1_000_000 })

    const stills = (await call<{ layers: Array<{ layer_id: string }> }>('add_layers', { layers: [5, 6, 7].map((s) => (
      { t_start_us: s * 1_000_000, t_end_us: (s + 1) * 1_000_000, content: { kind: 'image', media_id: imageId } })) })).layers
    const [mirrored, masked, cropped] = stills.map((s) => s.layer_id)
    await call('update_layer_params', { layer_id: mirrored, patch: { kind: 'ImageOverlay', flip_h: true } })
    await call('add_effect', { layer_id: masked, kind: 'mask_rectangle', params: { width: 0.5, height: 0.5 } })
    await call('update_layer_params', { layer_id: cropped, patch: { kind: 'ImageOverlay', crop: { x: 0.5, y: 0, w: 0.5, h: 1 } } })

    // Sound: the clip's audio as its own clip, then saved as WAV.
    const sound = await call<{ layer_id: string }>('detach_audio', { layer_id: clip!.layer_id })
    const wav = path.join(tmpDir('weftcut-v1-out-'), 'sound.wav')
    await call('save_clip_audio', { layer_id: sound.layer_id, path: wav, format: 'wav' })
    expect(statSync(wav).size).toBeGreaterThan(10_000)

    // Undo and redo are one step per action.
    const beforePaste = await shape(page)
    await call('paste_attributes', { source_layer_id: mirrored, layer_ids: [cropped], attributes: ['transform', 'crop'] })
    const afterPaste = await shape(page)
    expect(afterPaste).not.toEqual(beforePaste)
    await call('undo')
    expect(await shape(page)).toEqual(beforePaste)
    await call('redo')
    expect(await shape(page)).toEqual(afterPaste)
    await call('undo')

    // Preview: the composite at each sample point.
    await waitForHook(page, 'weftcutSampleComposite')
    await expect.poll(() => page.evaluate(() => !!(window as any).__weftcutTest.previewResourceProbe()), { timeout: 30_000 }).toBe(true)
    for (const [t, x, y, colour, why] of EXPECTED) {
      await expect.poll(async () => {
        const c = await page.evaluate(async ({ us, x, y }) => {
          const hook = (window as any).__weftcutTest
          hook.weftcutSeekUs(us)
          return hook.weftcutSampleComposite(x, y) as Promise<{ r: number; g: number; b: number }>
        }, { us: t * 1_000_000, x, y })
        return nearest([c.r, c.g, c.b])
      }, { message: `preview ${t}s (${x},${y}): ${why}`, timeout: 20_000 }).toBe(colour)
    }
    await page.screenshot({ path: info.outputPath('editor.png') })

    // Export, and read the same points back out of the file.
    const output = path.join(tmpDir('weftcut-v1-export-'), 'v1.mp4')
    const { job_id } = await call<{ job_id: string }>('start_export', {
      request_id: 'v1-tools', output_path: output, preset_id: 'builtin:match',
      settings: { encoder_engine: 'native', hw_accel: 'software', include_audio: true, fps: 30 },
    })
    await expect.poll(async () => (await call<{ job: { state: string } }>('get_export_status', { job_id })).job.state, { timeout: 180_000 }).toBe('completed')
    for (const [t, x, y, colour, why] of EXPECTED) {
      const pixel = execFileSync(ffmpeg, ['-v', 'error', '-ss', String(t), '-i', output, '-vf', `crop=2:2:${x}:${y}`, '-frames:v', '1', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'])
      expect(nearest([pixel[0]!, pixel[1]!, pixel[2]!]), `export ${t}s (${x},${y}): ${why}; rgb ${[...pixel.subarray(0, 3)]}`).toBe(colour)
    }

    // The same tools from the window: the Clip tools buttons, and the mask
    // handle dragged on the canvas. Each press is one step of undo.
    await page.getByRole('button', { name: 'Dismiss' }).click()
    const beforeUi = await shape(page)
    const reveal = (layerId: string) => page.evaluate((id) => (window as any).__weftcutTest.revealLayer({ layerId: id }), layerId)
    const tools = page.locator('.prop-section[aria-label="Clip tools"]')
    const layers = async () => (await summary(page)).tracks.flatMap((t) => t.layers)
    const layer = async (id: string) => (await layers()).find((l) => l.id === id)!
    await reveal(clip!.layer_id)
    await tools.getByRole('button', { name: 'Play forwards' }).click()
    await expect.poll(async () => (await layer(clip!.layer_id)).reversed ?? false).toBe(false)
    await tools.getByRole('button', { name: 'Play backwards' }).click()
    await expect.poll(async () => (await layer(clip!.layer_id)).reversed ?? false).toBe(true)

    const count = (await layers()).length
    await page.evaluate(() => (window as any).__weftcutTest.weftcutSeekUs(500_000))
    await invokeCmd(page, 'project_summary')
    await page.locator('.ruler, [data-testid="timeline-ruler"]').first().click({ position: { x: 40, y: 8 }, force: true }).catch(() => {})
    await tools.getByRole('button', { name: 'Overlay' }).click()
    await expect.poll(async () => (await layers()).length).toBe(count + 1)

    await reveal(cropped!)
    await tools.getByRole('button', { name: 'Ellipse' }).click()
    await expect.poll(async () => (await layer(cropped!)).effects.map((e) => e.kind)).toEqual(['mask_ellipse'])
    const overlay = page.getByTestId('mask-overlay')
    await expect(overlay).toBeAttached()
    await page.evaluate(() => (window as any).__weftcutTest.weftcutSeekUs(7_500_000))
    await page.screenshot({ path: info.outputPath('mask.png') })

    // Drag the mask's width handle outward.
    const handle = overlay.locator('[data-mask-handle="width"] circle').first()
    const box = (await handle.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 5 })
    await page.mouse.up()
    const width = async () => ((await layer(cropped!)).effects[0]!.params.width as { value: number } | undefined)?.value ?? 0.6
    await expect.poll(width).toBeGreaterThan(0.7)

    // Copy from the mirrored image, paste onto the masked one.
    const attributes = page.locator('.prop-section[aria-label="Copy attributes"]')
    await reveal(mirrored!)
    await page.getByRole('button', { name: 'Copy attributes' }).click()
    await attributes.getByRole('button', { name: 'Copy from this clip' }).click()
    await reveal(masked!)
    await attributes.getByRole('button', { name: /^Paste to/ }).click()
    await expect.poll(async () => ((await layer(masked!)).params as { flip_h?: boolean }).flip_h).toBe(true)
    await page.screenshot({ path: info.outputPath('paste.png') })

    // Six actions in the window, six undos, and nothing is left of them.
    await reveal(masked!)
    for (let i = 0; i < 6; i++) await call('undo')
    await expect.poll(() => shape(page)).toEqual(beforeUi)
    saved = beforeUi
    await invokeCmd(page, 'project_save')
    await client.close()
  } finally {
    await app.close()
  }

  // A second launch opens what the first one saved.
  ;({ app, page } = await launchApp({ userDataDir }))
  watch(page)
  try {
    const { client, call } = await connect(page)
    await call('open_project', { path: project })
    await expect.poll(async () => (await summary(page)).tracks.length).toBeGreaterThan(0)
    expect(await shape(page)).toEqual(saved)
    await client.close()
  } finally {
    await app.close()
  }
  expect(errors).toEqual([])
})
