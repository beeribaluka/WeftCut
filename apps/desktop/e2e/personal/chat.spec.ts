// The chat beside the editor, driven by the real Claude Code CLI with a
// scripted model in place of Anthropic's: a message in the panel ends as an
// edit on the timeline, and its undo button takes it back. Also the panel's
// instructions when Claude Code is not installed.
import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { dockPanel, launchApp, newProject, summary, tmpDir } from '../electron/helpers/driver'
import { startFakeModel } from './fixtures/fakeModel'

const realClaude = (() => {
  try {
    return execFileSync('which', ['claude'], { encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
})()

const REQUEST = 'תוסיף כותרת בתחילת הסרטון'
const canvas = { width: 1920, height: 1080, fpsNum: 30, fpsDen: 1 }

const textLayers = async (page: Parameters<typeof summary>[0]) =>
  (await summary(page)).tracks.flatMap((t) => t.layers).filter((l) => l.kind === 'Text')

test('a chat message edits the timeline and can be undone', async ({}, info) => {
  test.skip(!realClaude, 'needs the Claude Code CLI on PATH')
  test.setTimeout(240_000)
  const model = await startFakeModel(({ results, tools }) => {
    if (!tools.length) return { text: 'ok' }
    if (results.length === 0 && tools.includes('ToolSearch') && !tools.includes('mcp__weftcut__add_layers')) {
      return { tool: { name: 'ToolSearch', input: { query: 'select:mcp__weftcut__add_layers', max_results: 1 } } }
    }
    if (tools.includes('mcp__weftcut__add_layers') && !results.some((r) => r.includes('layer_id'))) {
      return { tool: { name: 'mcp__weftcut__add_layers', input: { layers: [{ t_start_us: 0, t_end_us: 3_000_000, content: { kind: 'text', content: 'שלום לכולם' } }] } } }
    }
    return { text: 'הוספתי כותרת של שלוש שניות בתחילת הסרטון.', delayMs: 6000 }
  })
  const { app, page } = await launchApp({
    locale: 'he-IL',
    env: {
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
    await newProject(page, { parentFolder: tmpDir('weftcut-chat-'), name: 'chat', canvas })
    await page.getByTestId('claude-button').click()
    const panel = dockPanel(page, 'chat')
    await expect(panel.locator('.chat-panel')).toBeVisible()
    await page.waitForTimeout(2500)
    await page.screenshot({ path: info.outputPath('chat-empty.png') })

    // Pick a model and an effort; both have to reach the CLI's own request.
    await panel.getByRole('combobox', { name: 'מודל Claude' }).click()
    await page.getByRole('option', { name: /Opus/ }).click()
    await panel.getByRole('combobox', { name: 'רמת מאמץ' }).click()
    await page.getByRole('option', { name: 'מאמץ: גבוה', exact: true }).click()

    await panel.locator('textarea').fill(REQUEST)
    await panel.locator('textarea').press('Enter')
    await expect.poll(async () => (await textLayers(page)).length, { timeout: 90_000 }).toBe(1)
    // While Claude is still working: its orange pointer and the status bar.
    await expect(page.getByTestId('claude-pointer')).toBeVisible()
    await expect(page.getByTestId('claude-status')).toBeVisible()
    await page.waitForTimeout(900)
    await page.screenshot({ path: info.outputPath('chat-working.png') })
    await expect(panel.locator('.chat-change button')).toBeVisible({ timeout: 60_000 })
    await expect(panel.locator('.chat-fault')).toHaveCount(0)
    await expect(page.getByTestId('claude-pointer')).toHaveCount(0)
    await page.waitForTimeout(1500)
    await page.screenshot({ path: info.outputPath('chat-done.png') })
    const asked = model.requests.filter((r) => r.tools.length)
    console.log('asked the API for:', [...new Set(asked.map((r) => `${r.model} / ${r.effort}`))])
    expect(asked.every((r) => r.model.includes('opus') && r.effort === 'high')).toBe(true)
    await expect(panel.locator('.chat-ran')).toContainText('Opus')
    await expect(panel.locator('.chat-ran')).toContainText('גבוה')

    // What the CLI handed the model: the editor's tools and no shell or files.
    const offered = [...new Set(model.requests.flatMap((r) => r.tools))]
    console.log('offered tools:', offered.length, offered.filter((name) => !name.startsWith('mcp__weftcut__')))
    console.log('first request:', model.requests[0]?.tools.length)
    // `DeferredToolPlaceholder` is the CLI's own stand-in while tools are
    // still deferred; it runs nothing.
    expect(offered.filter((name) => !name.startsWith('mcp__weftcut__') && name !== 'ToolSearch' && name !== 'DeferredToolPlaceholder')).toEqual([])
    for (const blocked of ['open_project', 'create_project', 'begin_agent_session']) expect(offered).not.toContain(`mcp__weftcut__${blocked}`)

    await panel.locator('.chat-change button').click()
    await expect.poll(async () => (await textLayers(page)).length).toBe(0)
    await page.screenshot({ path: info.outputPath('chat-undone.png') })
    await panel.locator('.chat-change button').click()
    await expect.poll(async () => (await textLayers(page)).length).toBe(1)
  } finally {
    console.log(JSON.stringify(model.requests.map((r) => ({ tools: r.tools.length, results: r.results.map((x) => x.slice(0, 300)) }))))
    await app.close()
    await model.close()
  }
  expect(errors).toEqual([])
})

test('without Claude Code the panel says how to install it', async ({}, info) => {
  const { app, page } = await launchApp({ locale: 'he-IL', env: { WEFTCUT_CLAUDE_BIN: '/nonexistent/claude' } })
  try {
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.setContentSize(1536, 864) })
    await page.waitForTimeout(4000)
    await page.screenshot({ path: info.outputPath('start.png') })
    await newProject(page, { parentFolder: tmpDir('weftcut-chat-missing-'), name: 'chat', canvas })
    await page.getByTestId('claude-button').click()
    const panel = dockPanel(page, 'chat')
    await expect(panel.locator('.chat-setup')).toBeVisible()
    await page.waitForTimeout(2500)
    await page.screenshot({ path: info.outputPath('chat-missing.png') })
  } finally {
    await app.close()
  }
})
