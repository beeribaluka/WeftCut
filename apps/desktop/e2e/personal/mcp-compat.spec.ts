// Every MCP tool of the build the redesign started from still exists and still
// takes what it took: no property gone, no value gone, nothing newly required.
import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { launchApp, newProject, tmpDir } from '../electron/helpers/driver'
import { connect } from './fixtures/mcp'

interface Schema { type?: unknown; enum?: unknown[]; required?: string[]; properties?: Record<string, Schema>; items?: Schema }

function breaks(before: Schema, now: Schema | undefined, at: string): string[] {
  if (!now) return [`${at} is gone`]
  const out: string[] = []
  for (const name of now.required ?? []) if (!(before.required ?? []).includes(name)) out.push(`${at}.${name} became required`)
  if (before.enum && now.enum) for (const value of before.enum) if (!now.enum.includes(value)) out.push(`${at} no longer takes ${String(value)}`)
  // A property that moved into a branch of its own is still accepted; only a
  // schema that lists properties can be said to have lost one.
  if (now.properties) for (const [name, schema] of Object.entries(before.properties ?? {})) out.push(...breaks(schema, now.properties[name], `${at}.${name}`))
  if (before.items && now.items) out.push(...breaks(before.items, now.items, `${at}[]`))
  return out
}

test('MCP keeps every tool and argument it had', async () => {
  const before = JSON.parse(fs.readFileSync(path.resolve('e2e/personal/fixtures/mcp-tools-baseline.json'), 'utf8')) as Record<string, Schema>
  const { app, page } = await launchApp({ userDataDir: tmpDir('weftcut-compat-userdata-'), locale: 'he-IL' })
  try {
    await newProject(page, { parentFolder: tmpDir('weftcut-compat-'), name: 'compat', canvas: { width: 640, height: 360, fpsNum: 30, fpsDen: 1 } })
    const { client, close } = await connect(page)
    const now: Record<string, Schema> = {}
    let cursor: string | undefined
    do {
      const listed = await client.listTools(cursor ? { cursor } : {})
      for (const tool of listed.tools) now[tool.name] = tool.inputSchema as Schema
      cursor = listed.nextCursor
    } while (cursor)
    expect(Object.entries(before).flatMap(([name, schema]) => breaks(schema, now[name], name))).toEqual([])
    await close()
  } finally {
    await app.close()
  }
})
