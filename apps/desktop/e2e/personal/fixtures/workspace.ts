// Opens the Hebrew editor on a new vertical project, with the few reads and
// gestures the workspace specs share.
import { expect, type Page } from '@playwright/test'
import path from 'node:path'
import fs from 'node:fs'
import { launchApp, newProject, summary, tmpDir } from '../../electron/helpers/driver'
import { connect } from './mcp'

export const ffmpeg = process.env.FFMPEG || 'ffmpeg'
export const S = 1_000_000
export type Rgb = [number, number, number]

export async function open(name: string, media: string[]) {
  const shots = process.env.DESIGN_SHOTS || tmpDir('weftcut-text-sound-shots-')
  fs.mkdirSync(shots, { recursive: true })
  const { app, page } = await launchApp({ userDataDir: tmpDir(`weftcut-${name}-userdata-`), locale: 'he-IL' })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setContentSize(1600, 900))
  await newProject(page, { parentFolder: tmpDir(`weftcut-${name}-project-`), name, canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
  const { call, close } = await connect(page)
  const ids = media.length ? (await call('import_media', { paths: media })).media.map((m: { media_id: string }) => m.media_id) as string[] : []
  const inspector = page.getByRole('complementary', { name: 'מאפיינים' })
  const root = async () => { const s = await summary(page) as any; return s.compositions[s.root_id] }
  return {
    app, page, errors, call, close, ids, inspector,
    layer: async (id: string) => (await root()).tracks.flatMap((t: any) => t.layers).find((l: any) => l.id === id),
    shot: (n: string) => page.screenshot({ path: path.join(shots, `${n}.png`) }),
    tab: (n: string) => inspector.getByRole('tab', { name: n, exact: true }).click(),
    pick: async (id: string) => { const b = (await page.locator(`[data-layer-id="${id}"]`).boundingBox())!; await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.7) },
    exported: async () => {
      const output = path.join(tmpDir(`weftcut-${name}-export-`), 'out.mp4')
      const { job_id } = await call<{ job_id: string }>('start_export', { request_id: name, output_path: output, preset_id: 'builtin:match', settings: { encoder_engine: 'native', hw_accel: 'software', fps: 30 } })
      await expect.poll(async () => (await call<{ job: { state: string } }>('get_export_status', { job_id })).job.state, { timeout: 120_000 }).toBe('completed')
      return output
    },
  }
}

export const reader = (page: Page) => (t: number, x: number, y: number): Promise<Rgb> => page.evaluate(async ({ us, x, y }) => {
  const hook = (window as any).__weftcutTest
  hook.weftcutSeekUs(us)
  const c = await hook.weftcutSampleComposite(x, y) as { r: number; g: number; b: number }
  return [c.r, c.g, c.b]
}, { us: Math.round(t * S), x, y })
