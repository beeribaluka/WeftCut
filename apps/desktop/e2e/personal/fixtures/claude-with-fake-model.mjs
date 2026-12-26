#!/usr/bin/env node
// Stands in for the user's `claude` in the chat spec: the real CLI, pointed at
// a scripted model on this machine. `auth status` answers as a signed-in
// subscriber, because the CLI here has no account of its own.
import { spawnSync } from 'node:child_process'

if (process.argv[2] === 'auth') {
  console.log(JSON.stringify({ loggedIn: true, authMethod: 'claude.ai' }))
  process.exit(0)
}

const keep = [
  'PATH', 'ENABLE_CLAUDEAI_MCP_SERVERS', 'CLAUDE_CODE_DISABLE_ARTIFACT', 'CLAUDE_CODE_DISABLE_AUTO_MEMORY',
  'CLAUDE_CODE_DISABLE_CLAUDE_MDS', 'CLAUDE_CODE_MCP_AUTO_BACKGROUND_MS', 'MCP_TOOL_TIMEOUT',
  'CLAUDE_CODE_MCP_TOOL_IDLE_TIMEOUT', 'ENABLE_TOOL_SEARCH',
]
const env = Object.fromEntries(keep.filter((name) => process.env[name] !== undefined).map((name) => [name, process.env[name]]))
const result = spawnSync(process.env.FAKE_CLAUDE_REAL, process.argv.slice(2), {
  stdio: 'inherit',
  env: {
    ...env,
    HOME: process.env.FAKE_CLAUDE_HOME,
    ANTHROPIC_BASE_URL: process.env.FAKE_CLAUDE_MODEL_URL,
    ANTHROPIC_API_KEY: 'sk-ant-fake-key-for-the-scripted-model',
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
  },
})
process.exit(result.status ?? 1)
