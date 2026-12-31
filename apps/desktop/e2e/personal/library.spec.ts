// The library side of the workspace, by mouse: files in folders, a part picked
// from a file, the person's own sounds, titles, looks and fonts, and the
// caption list. Read back from the preview, the saved project and an export.
// Set DESIGN_SHOTS to a folder to keep screenshots.
import { test, expect, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
import { invokeCmd, summary, tmpDir, waitForHook } from '../electron/helpers/driver'
import { ffmpeg, open, reader, S } from './fixtures/workspace'

type App = Awaited<ReturnType<typeof open>>['app']
const make = (dir: string, name: string, args: string[]) => { const out = path.join(dir, name); execFileSync(ffmpeg, ['-v', 'error', '-y', ...args, out]); return out }
/** The next file dialog answers with these. */
const answer = (app: App, files: string[]) => app.evaluate(({ dialog }, filePaths) => { (dialog as any).showOpenDialog = async () => ({ canceled: false, filePaths }) }, files)
const section = (page: Page, name: string) => page.locator('.weft-dock-tab--library', { hasText: name }).click()
const seek = (page: Page, t: number) => page.evaluate((us) => (window as any).__weftcutTest.weftcutSeekUs(us), t * S)

test('files go into folders, a part of a video is added, and a sound comes from a folder', async () => {
  test.setTimeout(300_000)
  const media = tmpDir('weftcut-library-media-'), sounds = tmpDir('weftcut-library-sounds-')
  // Red for two seconds, then green, then blue.
  const clip = make(media, 'colors.mp4', ['-f', 'lavfi', '-i', 'color=red:s=360x640:d=2:r=30', '-f', 'lavfi', '-i', 'color=lime:s=360x640:d=2:r=30', '-f', 'lavfi', '-i', 'color=blue:s=360x640:d=2:r=30', '-filter_complex', '[0][1][2]concat=n=3', '-pix_fmt', 'yuv420p'])
  const other = make(media, 'white.mp4', ['-f', 'lavfi', '-i', 'color=white:s=360x640:d=6:r=30', '-pix_fmt', 'yuv420p'])
  const photo = make(media, 'photo.png', ['-f', 'lavfi', '-i', 'color=orange:s=640x360:d=1', '-frames:v', '1'])
  fs.mkdirSync(path.join(sounds, 'מעברים'))
  make(path.join(sounds, 'מעברים'), 'whoosh.wav', ['-f', 'lavfi', '-i', 'sine=440:d=1'])
  const e = await open('library', [clip, other, photo])
  const { app, page, call } = e
  const seen = reader(page)
  try {
    const card = (name: string) => page.locator('.media-item', { hasText: name })
    const list = async () => (await summary(page) as any).media as Array<{ id: string; label: string; bin?: string; path: string }>
    // A new folder from the menu, then the photo leaves it by undo and returns by drag.
    await card('photo.png').click({ button: 'right' })
    await page.getByRole('menuitem', { name: 'העברה לתיקייה' }).hover()
    await page.getByRole('menuitem', { name: 'תיקייה חדשה…' }).click()
    await page.getByRole('dialog').getByRole('textbox').fill('תמונות')
    await page.getByRole('dialog').getByRole('button', { name: 'יצירה', exact: true }).click()
    const bin = page.locator('.media-bin', { hasText: 'תמונות' })
    await expect(bin).toBeVisible()
    await bin.click()
    await expect(page.locator('.media-item')).toHaveCount(1)
    await e.shot('media-1-folder')
    await page.locator('.media-bin', { hasText: 'הכול' }).click()
    await expect(page.locator('.media-item')).toHaveCount(3)
    await card('white.mp4').dragTo(bin)
    await expect.poll(async () => (await list()).filter((m) => m.bin === 'תמונות').length).toBe(2)
    // Longest first; the photo has no length.
    await page.getByRole('button', { name: 'מיון, סינון ויצירה' }).click()
    await page.getByRole('menuitemcheckbox', { name: 'אורך', exact: true }).or(page.getByRole('menuitem', { name: 'אורך', exact: true })).click()
    await page.keyboard.press('Escape')
    await expect(page.locator('.media-item').last()).toContainText('photo.png')

    // Only the green part: marks at 2 and 4 seconds.
    await card('colors.mp4').dblclick()
    const viewer = page.getByTestId('source-viewer')
    const bar = (await viewer.locator('.source-bar').boundingBox())!
    const press = async (s: number) => page.mouse.click(bar.x + (bar.width * s) / 6, bar.y + bar.height / 2)
    await press(2.2)
    await viewer.getByRole('button', { name: 'התחלה כאן' }).last().click()
    await press(3.8)
    await viewer.getByRole('button', { name: 'סיום כאן' }).last().click()
    await e.shot('media-2-source')
    await viewer.getByRole('button', { name: 'הוספת הקטע' }).click()
    await expect(viewer).toHaveCount(0)
    const placed = async () => { const s = await summary(page) as any; return s.compositions[s.root_id].tracks.flatMap((t: any) => t.layers) as any[] }
    await expect.poll(async () => (await placed()).length).toBe(1)
    const [part] = await placed()
    expect(part.t_end_us - part.t_start_us).toBeGreaterThan(1.4 * S)
    expect(part.t_end_us - part.t_start_us).toBeLessThan(1.8 * S)
    await expect.poll(async () => { const [r, g] = await seen(0.8, 540, 960); return g > 200 && r < 60 }, { timeout: 30_000 }).toBe(true)
    await expect(card('colors.mp4').locator('.media-used-badge')).toBeVisible()
    // Another file takes its place in the clip.
    await call('replace_media', { media_id: e.ids[0]!, with_media_id: e.ids[1]! })
    await expect.poll(async () => (await seen(0.8, 540, 960)).every((v) => v > 230), { timeout: 30_000 }).toBe(true)
    await page.keyboard.press('Control+z')
    await expect.poll(async () => (await seen(0.8, 540, 960))[0] < 60, { timeout: 30_000 }).toBe(true)
    // A gradient made here lies over it, first color above and second below.
    await page.getByRole('button', { name: 'מיון, סינון ויצירה' }).click()
    await page.getByRole('menuitem', { name: 'מעבר צבע', exact: true }).click()
    await expect.poll(async () => { const [top, low] = [await seen(1, 540, 40), await seen(1, 540, 1880)]; return top[0] - low[0] > 60 && low[2] - top[2] > 60 }, { timeout: 30_000 }).toBe(true)
    await e.shot('media-3-gradient')

    // The person's sound folder: heard, starred, added.
    await section(page, 'שמע')
    await answer(app, [sounds])
    await page.getByRole('button', { name: 'הוספת תיקייה' }).click()
    const row = page.locator('.sound-row', { hasText: 'whoosh' })
    await expect(row).toContainText('מעברים')
    await row.hover()
    await expect(row.locator('.sound-wave i').first()).toBeAttached()
    await row.getByRole('button', { name: 'השמעת whoosh' }).click()
    await expect(row.getByRole('button', { name: 'עצירת whoosh' })).toBeVisible()
    await row.getByRole('button', { name: 'הוספת whoosh למועדפים' }).click()
    await seek(page, 0.5)
    await row.getByRole('button', { name: 'הוספת whoosh', exact: true }).click()
    await expect.poll(async () => (await placed()).filter((l) => l.kind === 'Audio').map((l) => [l.t_start_us, l.t_end_us])).toEqual([[0.5 * S, 1.5 * S]])
    await e.shot('sound-folder')
    await page.locator('.sound-library .media-bin', { hasText: 'מועדפים' }).click()
    await expect(page.locator('.sound-row')).toHaveCount(1)
    expect((await call('list_library', {})).sound_folders).toEqual([{ folder: sounds, sounds: [{ name: 'whoosh', path: path.join(sounds, 'מעברים', 'whoosh.wav') }] }])

    // Folders and the part survive a reopen.
    const before = JSON.stringify([await list(), await placed()])
    const dir = await invokeCmd<string>(page, 'project_directory')
    await invokeCmd(page, 'project_save')
    await page.reload()
    await waitForHook(page, 'openProject')
    await page.evaluate((d) => (window as any).__weftcutTest.openProject(d), dir)
    await expect.poll(async () => JSON.stringify([await list(), await placed()]), { timeout: 30_000 }).toBe(before)
    expect(e.errors).toEqual([])
  } finally { await e.close(); await app.close() }
})

test('titles, looks and fonts from the Text section', async () => {
  test.setTimeout(300_000)
  const e = await open('titles', [])
  const { app, page, call } = e
  const seen = reader(page)
  try {
    const texts = async () => { const s = await summary(page) as any; return (s.compositions[s.root_id].tracks.flatMap((t: any) => t.layers) as any[]).filter((l) => l.kind === 'Text') }
    await call('add_layers', { layers: [{ t_start_us: 0, t_end_us: 8 * S, content: { kind: 'color', color: { r: 30, g: 60, b: 120, a: 255 } } }] })
    await section(page, 'טקסט')
    await expect(page.locator('.library-item')).toHaveCount(18)
    await e.shot('text-looks')
    await page.getByRole('tab', { name: 'תבניות' }).click()
    await expect(page.locator('.library-item')).toHaveCount(10)
    await page.waitForTimeout(400)
    await e.shot('text-titles')
    // A press adds the title at the playhead; its box is drawn where it says.
    await seek(page, 1)
    await page.locator('[data-item="title:title-offer"] .library-item-main').click()
    await expect.poll(async () => (await texts()).length).toBe(3)
    const offer = await texts()
    expect(offer.map((l) => l.t_end_us)).toEqual([4 * S, 4 * S, 4 * S])
    // Red behind "on the whole collection", away from its letters.
    const box = offer.find((l) => l.params.content === 'על כל הקולקציה')
    const y = box.params.y.value
    await expect.poll(async () => { for (let x = 200; x < 540; x += 10) { const [r, g, b] = await seen(2.5, x, y - 38); if (r > 180 && g < 90 && b < 110) return true } return false }, { timeout: 30_000 }).toBe(true)
    await e.shot('text-title-placed')
    await page.keyboard.press('Control+z')
    await expect.poll(async () => (await texts()).length).toBe(0)

    // A heading, dressed by a press, saved, and worn by another text.
    await seek(page, 0)
    await page.getByRole('button', { name: 'כותרת', exact: true }).click()
    await expect.poll(async () => (await texts()).length).toBe(1)
    await page.getByRole('tab', { name: 'סגנונות' }).click()
    await expect(page.getByText('לחיצה משנה את הטקסט שנבחר', { exact: true })).toBeVisible()
    await page.locator('[data-item="title:bold-yellow"] .library-item-main').click()
    await expect.poll(async () => (await texts())[0].params.font_family).toBe('Secular One')
    await page.getByRole('tab', { name: 'שלי' }).click()
    await page.getByLabel('שם לסגנון').fill('הצהוב שלי')
    await page.getByRole('button', { name: 'שמירה', exact: true }).click()
    const mine = page.locator('.library-item', { hasText: 'הצהוב שלי' })
    await expect(mine).toBeVisible()
    await seek(page, 4)
    await mine.locator('.library-item-main').click()
    // It dressed the selected text, which looks that way already.
    await expect.poll(async () => (await texts()).length).toBe(1)
    await page.keyboard.press('Escape')
    await page.evaluate(() => (window as any).__weftcutTest.weftcutClearSelection?.())

    // The person's own font: added, shown in itself, worn, exported.
    await e.pick((await texts())[0].id)
    await section(page, 'טקסט')
    await page.getByRole('tab', { name: 'פונטים' }).click()
    const file = path.join(tmpDir('weftcut-own-font-'), 'DejaVuSerif-Bold.ttf')
    fs.copyFileSync('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', file)
    await answer(app, [file])
    await page.getByRole('button', { name: 'הוספת פונטים' }).click()
    await expect(page.getByText('נוסף קובץ פונט אחד')).toBeVisible()
    await page.getByLabel('חיפוש פונט').fill('DejaVu Serif')
    const row = page.locator('[data-font="DejaVu Serif"]')
    await expect(row).toBeVisible()
    await row.click()
    await expect.poll(async () => (await texts())[0].params.font_family).toBe('DejaVu Serif')
    await e.shot('text-fonts')
    await page.getByLabel('חיפוש פונט').fill('')
    await page.getByRole('button', { name: 'הוספת Rubik למועדפים' }).click({ force: true })
    await page.getByRole('button', { name: 'מועדפים', exact: true }).click()
    await expect(page.locator('.font-row')).toHaveCount(1)
    // Preview and export agree on where the letters are.
    const lit = async () => { const out: boolean[] = []; for (let x = 150; x <= 930; x += 30) out.push((await seen(3, x, 960))[0] > 150); return out }
    const preview = await lit()
    expect(preview.some(Boolean)).toBe(true)
    const file2 = await e.exported()
    const raw = execFileSync(ffmpeg, ['-v', 'error', '-ss', '3', '-i', file2, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 })
    const exported = Array.from({ length: preview.length }, (_, i) => raw[(960 * 1080 + 150 + i * 30) * 3]! > 150)
    expect(exported.filter((v, i) => v !== preview[i]).length).toBeLessThanOrEqual(2)
    expect(e.errors).toEqual([])
  } finally { await e.close(); await app.close() }
})

test('the caption list: written by hand, cut, joined, replaced, fitted and played word by word', async () => {
  test.setTimeout(300_000)
  const e = await open('caption-list', [])
  const { app, page, call } = e
  const seen = reader(page)
  try {
    const cues = async () => { const s = await summary(page) as any; return (s.compositions[s.root_id].tracks.filter((t: any) => t.role === 'caption').flatMap((t: any) => t.layers) as any[]).sort((a, b) => a.t_start_us - b.t_start_us) }
    const words = async () => (await cues()).map((l) => l.params.content)
    const spoken = 'היום נראה איך עורכים סרטון קצר'.split(' ')
    await call('apply_transcripts', { transcripts: [{ word_timing: 'exact', segments: [{ text: spoken.join(' '), t_start_us: 0, t_end_us: 3 * S, words: spoken.map((text, i) => ({ text, t_start_us: i * S / 2, t_end_us: (i + 1) * S / 2 })) }] }] })
    const [first] = await cues()
    await call('set_caption_look', { style: 'classic', font_size_px: 90 })
    await section(page, 'כתוביות')
    const row = page.locator('.caption-row').first()
    await row.getByRole('button').first().click()
    // The cut falls after the word the text cursor is in.
    await row.getByRole('textbox').first().click()
    await page.evaluate(() => { const f = document.querySelector<HTMLTextAreaElement>('.caption-row textarea')!; f.focus(); f.setSelectionRange(8, 8) })
    await row.getByRole('button', { name: 'פיצול' }).click()
    await expect.poll(async () => (await words()).map((w: string) => w.replace(/\n/g, ' '))).toEqual(['היום נראה', 'איך עורכים סרטון קצר'])
    expect((await cues()).map((l) => l.t_start_us)).toEqual([0, S])
    await e.shot('captions-1-split')
    await row.getByRole('button', { name: 'מיזוג עם הבאה' }).click()
    await expect.poll(async () => (await cues()).length).toBe(1)

    await page.getByRole('button', { name: 'חיפוש והחלפה' }).click()
    await page.getByLabel('חיפוש', { exact: true }).last().fill('סרטון')
    await page.getByLabel('להחליף ב').fill('Reel')
    await page.getByRole('button', { name: 'החלפת הכול' }).click()
    await expect(page.getByText('הוחלף מקום אחד')).toBeVisible()
    expect((await words()).join(' ')).toContain('עורכים Reel קצר')
    await page.getByRole('button', { name: 'אורך שורה' }).click()
    await page.getByLabel('תווים בשורה').fill('10')
    await page.getByLabel('תווים בשורה').press('Enter')
    await page.locator('.caption-tools').getByRole('button', { name: 'התאמה', exact: true }).click()
    await expect.poll(async () => (await words()).every((w: string) => w.split('\n').length <= 2 && w.split('\n').every((l) => l.length <= 10))).toBe(true)
    await e.shot('captions-2-fitted')
    for (let i = 0; i < 2; i++) await page.keyboard.press('Control+z')
    await expect.poll(async () => (await cues()).length).toBe(1)

    // One word at a time: the lit columns change from word to word, and only
    // the last one is there at the end.
    const lit = async (t: number) => { let n = 0; for (let x = 100; x <= 980; x += 16) if ((await seen(t, x, rowY)).every((v) => v > 200)) n++; return n }
    await call('update_layer_params', { layer_id: first.id, patch: { kind: 'Text', y: 960, intro: null, content: spoken.join(' ') } })
    const rowY = 915
    await page.getByRole('tab', { name: 'תנועה' }).click()
    const whole = await lit(2.8)
    await page.locator('[data-word-motion="Single"]').click()
    await expect.poll(async () => (await cues())[0].params.word_motion).toBe('Single')
    await expect.poll(async () => { const n = await lit(2.8); return n > 0 && n < whole / 2 }, { timeout: 30_000 }).toBe(true)
    await page.locator('[data-word-motion="Fade"]').click()
    // Early on most words have not come yet; at the end all are there.
    await expect.poll(async () => { const [a, b] = [await lit(0.45), await lit(2.8)]; return a < b / 2 && b >= whole * 0.8 }, { timeout: 30_000 }).toBe(true)
    await page.locator('[data-word-motion="Fill"]').click()
    const yellow = async (t: number) => { let n = 0; for (let x = 100; x <= 980; x += 16) { const [r, g, b] = await seen(t, x, rowY - 100); if (r > 200 && g > 160 && b < 90) n++ } return n }
    await seek(page, 1.4); await page.waitForTimeout(500); await e.shot('captions-3-fill')
    await expect.poll(async () => { const at = [await yellow(0.2), await yellow(1.4), await yellow(2.95)]; return at[0]! < at[1]! && at[1]! < at[2]! ? 'fills' : at.join() }, { timeout: 60_000 }).toBe('fills')
    await seek(page, 1.4)
    await e.shot('captions-3-fill')

    // By hand, at the playhead, dressed like the others.
    await seek(page, 5)
    await page.getByRole('button', { name: 'הוספת כתובית' }).click()
    await expect.poll(async () => (await cues()).map((l) => l.t_start_us)).toEqual([0, 5 * S])
    expect((await cues())[1].params.font_size_px).toBe(90)
    // A style for the selected one alone.
    await page.getByRole('button', { name: 'רק מה שנבחר' }).click()
    await page.getByRole('tab', { name: 'סגנונות' }).click()
    await page.locator('[data-style="paper"]').click()
    await expect.poll(async () => (await cues()).map((l) => !!l.params.background)).toEqual([false, true])
    expect(await call('export_captions', { format: 'txt' })).toMatchObject({ body: `${spoken.join(' ')}\nכתובית חדשה\n` })
    expect(e.errors).toEqual([])
  } finally { await e.close(); await app.close() }
})
