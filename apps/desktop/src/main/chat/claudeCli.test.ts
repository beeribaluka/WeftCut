import { describe, expect, it } from 'vitest'
import { availabilityFromStatus, chatArgs, chatEnv, findClaude } from './claudeCli.js'

const only = (...files: string[]) => (file: string) => files.includes(file)

describe('findClaude', () => {
  it('finds the native installer on Windows when it is not on PATH', () => {
    const exe = 'C:\\Users\\u\\.local\\bin\\claude.exe'
    expect(findClaude({ PATH: 'C:\\Windows', USERPROFILE: 'C:\\Users\\u' }, 'win32', only(exe))).toBe(exe)
  })

  it('reaches past an npm claude.cmd to the binary', () => {
    const exe = 'C:\\Users\\u\\AppData\\Roaming\\npm\\node_modules\\@anthropic-ai\\claude-code\\bin\\claude.exe'
    expect(findClaude({ PATH: 'C:\\Users\\u\\AppData\\Roaming\\npm' }, 'win32', only(exe))).toBe(exe)
  })

  it('answers null when there is none', () => {
    expect(findClaude({ PATH: '/usr/bin', HOME: '/home/u' }, 'linux', () => false)).toBeNull()
  })
})

describe('chat runs', () => {
  it('drops API keys, so a message is never billed per token', () => {
    const env = chatEnv({ ANTHROPIC_API_KEY: 'k', ANTHROPIC_AUTH_TOKEN: 't', PATH: 'p' })
    expect(env).not.toHaveProperty('ANTHROPIC_API_KEY')
    expect(env).not.toHaveProperty('ANTHROPIC_AUTH_TOKEN')
    expect(env.PATH).toBe('p')
  })

  it('gives the model the editor tools and nothing else', () => {
    const args = chatArgs({ mcpConfigPath: 'm.json', systemPromptPath: 's.txt', model: 'sonnet', effort: 'high', resume: null })
    const value = (flag: string) => args[args.indexOf(flag) + 1]
    expect(args).toContain('--strict-mcp-config')
    expect(value('--tools')).toBe('ToolSearch')
    expect(value('--allowedTools')).toBe('ToolSearch,mcp__weftcut')
    expect(value('--permission-mode')).toBe('dontAsk')
    expect(value('--disallowedTools')).toContain('mcp__weftcut__begin_agent_session')
    expect(args).not.toContain('--resume')
    expect(args).not.toContain('--dangerously-skip-permissions')
  })

  it('runs with the model and effort that were picked', () => {
    const args = chatArgs({ mcpConfigPath: 'm.json', systemPromptPath: 's.txt', model: 'opus', effort: 'max', resume: null })
    expect(args[args.indexOf('--model') + 1]).toBe('opus')
    expect(args[args.indexOf('--effort') + 1]).toBe('max')
    // The environment variable would override the flag.
    expect(chatEnv({ CLAUDE_CODE_EFFORT_LEVEL: 'low' })).not.toHaveProperty('CLAUDE_CODE_EFFORT_LEVEL')
  })

  it('accepts a subscription sign-in and refuses an API account', () => {
    expect(availabilityFromStatus('{"loggedIn":true,"authMethod":"claude.ai"}', '')).toEqual({ state: 'ready' })
    expect(availabilityFromStatus('{"loggedIn":true,"authMethod":"api_key"}', '')).toEqual({ state: 'api_billing' })
    expect(availabilityFromStatus('{"loggedIn":false,"authMethod":"none"}', '')).toEqual({ state: 'signed_out' })
    expect(availabilityFromStatus('', 'nope')).toEqual({ state: 'error', detail: 'nope' })
  })
})
