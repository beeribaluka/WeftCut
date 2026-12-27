// Talking to the chat: dictation into the message box, and a spoken
// conversation in which Claude edits. The microphone is a WAV, the recognizer a
// stand-in that answers one Hebrew sentence, and the model is scripted, so this
// covers the recording, the turn taking and the edit, not recognition quality.
import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { dockPanel, invokeCmd, launchApp, newProject, summary, tmpDir } from '../electron/helpers/driver'
import { startFakeModel } from './fixtures/fakeModel'

const realClaude = (() => {
  try {
    return execFileSync('which', ['claude'], { encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
})()
const ffmpeg = process.env.FFMPEG || 'ffmpeg'
const SENTENCE = 'תוסיף כותרת בתחילת הסרטון'

test('dictation fills the message box, and a voice conversation edits', async ({}, info) => {
  test.skip(!realClaude || process.platform === 'win32', 'needs the Claude Code CLI and a shell')
  test.setTimeout(300_000)
  const shots = process.env.DESIGN_SHOTS || tmpDir('weftcut-voice-shots-')
  const dir = tmpDir('weftcut-voice-')
  // Two seconds of a warbling tone, then silence; the fake microphone loops it.
  const speech = path.join(dir, 'speech.wav')
  execFileSync(ffmpeg, ['-v', 'error', '-y', '-f', 'lavfi', '-i',
    'aevalsrc=0.5*sin(2*PI*(300+150*sin(2*PI*3*t))*t)*lt(t\\,2):s=48000:d=8', '-ac', '1', '-c:a', 'pcm_s16le', speech])
  const model = await startFakeModel(({ results, tools }) => {
    if (!tools.length) return { text: 'ok' }
    if (results.length === 0 && tools.includes('ToolSearch') && !tools.includes('mcp__weftcut__add_layers')) {
      return { tool: { name: 'ToolSearch', input: { query: 'select:mcp__weftcut__add_layers', max_results: 1 } } }
    }
    if (tools.includes('mcp__weftcut__add_layers') && !results.some((r) => r.includes('layer_id'))) {
      return { tool: { name: 'mcp__weftcut__add_layers', input: { layers: [{ t_start_us: 0, t_end_us: 3_000_000, content: { kind: 'text', content: 'שלום לכולם' } }] } } }
    }
    return { text: 'הוספתי כותרת בתחילת הסרטון.', delayMs: 5000 }
  })
  const sizes = path.join(dir, 'sizes.txt')
  const { app, page } = await launchApp({
    locale: 'he-IL',
    fakeMedia: { audioFile: speech },
    env: {
      WHISPER_STUB_LOG: sizes,
      WEFTCUT_CLAUDE_BIN: path.resolve('e2e/personal/fixtures/claude-with-fake-model.mjs'),
      FAKE_CLAUDE_REAL: realClaude,
      FAKE_CLAUDE_MODEL_URL: model.url,
      FAKE_CLAUDE_HOME: tmpDir('weftcut-claude-home-'),
    },
  })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.setContentSize(1536, 864) })
    await newProject(page, { parentFolder: tmpDir('weftcut-voice-project-'), name: 'voice', canvas: { width: 1920, height: 1080, fpsNum: 30, fpsDen: 1 } })
    await page.getByTestId('claude-button').click()
    const panel = dockPanel(page, 'chat')
    await expect(panel.locator('.chat-panel')).toBeVisible()
    await page.waitForTimeout(2500)

    // With no transcription model chosen, it says so instead of recording.
    await panel.getByRole('button', { name: 'הכתבה' }).click()
    await expect(panel.locator('.chat-voice-problem')).toContainText('מודל תמלול')
    await page.screenshot({ path: path.join(shots, 'voice-no-model.png') })

    const weights = path.join(dir, 'ggml-model.bin')
    writeFileSync(weights, 'stand-in')
    await invokeCmd(page, 'models_use', { id: 'ivrit-turbo', name: 'stub', local: { binary: path.resolve('e2e/personal/fixtures/whisper-stub.sh'), model: weights } })
    await expect.poll(() => page.evaluate(() => (window as unknown as { api: { chat: { dictationReady(): Promise<boolean> } } }).api.chat.dictationReady()), { timeout: 60_000 }).toBe(true)

    await panel.getByRole('button', { name: 'הכתבה' }).click()
    await expect(panel.locator('.chat-dictation')).toContainText('מקליט')
    await page.waitForTimeout(2500)
    await page.screenshot({ path: path.join(shots, 'voice-dictating.png') })
    await panel.getByRole('button', { name: 'סיום והפיכה לטקסט' }).click()
    await expect(panel.locator('textarea')).toHaveValue(SENTENCE, { timeout: 60_000 })
    await page.screenshot({ path: path.join(shots, 'voice-dictated.png') })
    // The recording reached the recognizer as audio, not an empty file.
    expect(existsSync(sizes) && Number(readFileSync(sizes, 'utf8').trim().split('\n').at(-1))).toBeGreaterThan(30_000)

    await panel.locator('textarea').fill('')
    await panel.getByRole('button', { name: 'שיחה קולית' }).click()
    await expect(panel.locator('.chat-talk')).toHaveAttribute('data-phase', 'listening', { timeout: 30_000 })
    await page.waitForTimeout(600)
    await page.screenshot({ path: path.join(shots, 'voice-listening.png') })
    // Silence after the tone ends the turn without a press.
    await expect(panel.locator('.chat-talk')).toHaveAttribute('data-phase', 'working', { timeout: 60_000 })
    await expect.poll(async () => (await summary(page)).tracks.flatMap((t) => t.layers).filter((l) => l.kind === 'Text').length, { timeout: 90_000 }).toBe(1)
    await page.screenshot({ path: path.join(shots, 'voice-working.png') })
    // Then it listens again.
    await expect(panel.locator('.chat-talk')).toHaveAttribute('data-phase', /listening|speaking/, { timeout: 60_000 })
    await page.screenshot({ path: path.join(shots, 'voice-after.png') })
    await panel.getByRole('button', { name: 'סיום השיחה' }).click()
    await expect(panel.locator('.chat-talk')).toHaveCount(0)
    await expect(panel.locator('.chat-compose textarea')).toBeVisible()
    await info.attach('voices', { body: String(await page.evaluate(() => speechSynthesis.getVoices().length)) })
    expect(errors).toEqual([])
  } finally {
    await app.close()
    model.close?.()
  }
})
