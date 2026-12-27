// Finding and describing the user's own Claude Code CLI.
//
// The chat runs the unmodified `claude` binary the user installed and signed in
// to themselves. The app never sees or stores their credentials; signing in
// happens only through Claude Code's own flow.

import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import type { ChatAvailability, ChatEffort, ChatModel } from '../../shared/chat.js'

/** Server name the chat registers the editor under, so tools are `mcp__weftcut__*`. */
export const CHAT_SERVER_NAME = 'weftcut'

/** Editor tools the chat does not get: switching projects under the user, and
 *  the work session that locks their undo button. */
export const CHAT_BLOCKED_TOOLS = ['open_project', 'create_project', 'begin_agent_session', 'end_agent_session'] as const

export function findClaude(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
  exists: (file: string) => boolean = existsSync,
): string | null {
  const paths = platform === 'win32' ? path.win32 : path.posix
  const override = env.WEFTCUT_CLAUDE_BIN
  if (override) return exists(override) ? override : null

  const candidates: string[] = []
  // Windows environment names are case-insensitive; `process.env` handles that,
  // a plain object in a test does not.
  const searchPath = env.PATH ?? env.Path ?? ''
  const dirs = searchPath.split(platform === 'win32' ? ';' : ':').filter(Boolean)
  if (platform === 'win32') {
    for (const dir of dirs) {
      candidates.push(paths.join(dir, 'claude.exe'))
      // An npm install puts only `claude.cmd` on PATH; spawning a .cmd needs a
      // shell, so reach past it to the binary it wraps.
      candidates.push(paths.join(dir, 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe'))
    }
    // The native installer's folder, which is not always on PATH.
    if (env.USERPROFILE) candidates.push(paths.join(env.USERPROFILE, '.local', 'bin', 'claude.exe'))
    if (env.LOCALAPPDATA) candidates.push(paths.join(env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', 'claude.exe'))
    if (env.APPDATA) candidates.push(paths.join(env.APPDATA, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe'))
  } else {
    for (const dir of dirs) candidates.push(paths.join(dir, 'claude'))
    if (env.HOME) candidates.push(paths.join(env.HOME, '.local', 'bin', 'claude'))
    candidates.push('/usr/local/bin/claude', '/opt/homebrew/bin/claude')
  }
  return candidates.find((file) => exists(file)) ?? null
}

/** The environment a chat run gets. API keys are dropped so a key left in the
 *  system never turns a chat message into a per-token bill. */
export function chatEnv(base: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...base }
  delete env.ANTHROPIC_API_KEY
  delete env.ANTHROPIC_AUTH_TOKEN
  delete env.CLAUDECODE
  // Would outrank the effort picked in the chat.
  delete env.CLAUDE_CODE_EFFORT_LEVEL
  return {
    ...env,
    // Only the editor's tools: no claude.ai connectors, artifacts, memory or
    // CLAUDE.md files of the user's other work.
    ENABLE_CLAUDEAI_MCP_SERVERS: 'false',
    CLAUDE_CODE_DISABLE_ARTIFACT: '1',
    CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1',
    CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1',
    ENABLE_TOOL_SEARCH: 'true',
    // Transcription and exports run for minutes. A call moved to the background
    // is lost when a non-interactive run ends, so wait for it.
    CLAUDE_CODE_MCP_AUTO_BACKGROUND_MS: '0',
    MCP_TOOL_TIMEOUT: '1800000',
    CLAUDE_CODE_MCP_TOOL_IDLE_TIMEOUT: '1800000',
  }
}

export function chatArgs(options: {
  mcpConfigPath: string
  systemPromptPath: string
  model: ChatModel
  effort: ChatEffort
  resume: string | null
}): string[] {
  return [
    '-p',
    '--output-format', 'stream-json',
    '--verbose',
    '--include-partial-messages',
    '--strict-mcp-config',
    '--mcp-config', options.mcpConfigPath,
    // No shell, file or web tools. The one built-in left is the CLI's own tool
    // search, which loads an editor tool's description when it is needed
    // instead of sending all of them with every message.
    '--tools', 'ToolSearch',
    '--allowedTools', `ToolSearch,mcp__${CHAT_SERVER_NAME}`,
    '--disallowedTools', CHAT_BLOCKED_TOOLS.map((tool) => `mcp__${CHAT_SERVER_NAME}__${tool}`).join(','),
    // Anything not allowed above is refused; nobody is there to be asked.
    '--permission-mode', 'dontAsk',
    '--setting-sources', '',
    '--disable-slash-commands',
    '--system-prompt-file', options.systemPromptPath,
    '--model', options.model,
    '--effort', options.effort,
    ...(options.resume ? ['--resume', options.resume] : []),
  ]
}

interface AuthStatus { loggedIn?: unknown; authMethod?: unknown }

/** `claude auth status` as an availability answer. */
export function availabilityFromStatus(stdout: string, stderr: string): ChatAvailability {
  let status: AuthStatus
  try {
    status = JSON.parse(stdout) as AuthStatus
  } catch {
    return { state: 'error', detail: (stderr || stdout).trim().slice(0, 400) }
  }
  if (status.loggedIn !== true) return { state: 'signed_out' }
  const method = String(status.authMethod ?? '')
  return method === 'claude.ai' || method === 'oauth_token' ? { state: 'ready' } : { state: 'api_billing' }
}

export function readAvailability(bin: string, env: NodeJS.ProcessEnv): Promise<ChatAvailability> {
  return new Promise((resolve) => {
    execFile(bin, ['auth', 'status'], { env, windowsHide: true, timeout: 20_000 }, (error, stdout, stderr) => {
      // Signed out exits 1 and still prints the JSON.
      if (!stdout.trim() && error) resolve({ state: 'error', detail: (stderr || error.message).trim().slice(0, 400) })
      else resolve(availabilityFromStatus(stdout, stderr))
    })
  })
}
