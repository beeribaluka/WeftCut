// `claude -p --output-format stream-json` as chat events.

import type { ChatErrorKind, ChatEvent, ChatFault, ChatToolTarget } from '../../shared/chat.js'

type Json = Record<string, unknown>

const record = (value: unknown): Json | null =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : null

const TOOL_PREFIX = /^mcp__[^_]+__/

const firstString = (...values: unknown[]): string | undefined =>
  values.find((value): value is string => typeof value === 'string' && value !== '')

/** The layer or the time a tool's input names, so the editor can point at it. */
export function toolTarget(input: unknown): ChatToolTarget | undefined {
  const args = record(input)
  if (!args) return undefined
  const first = (value: unknown): unknown => (Array.isArray(value) ? value[0] : undefined)
  const layerId = firstString(args.layer_id, args.layerId, first(args.layer_ids), record(first(args.layers))?.layer_id)
  const time = [args.t_us, args.at_us, args.t_start_us].find((value): value is number => typeof value === 'number')
  if (layerId === undefined && time === undefined) return undefined
  return { ...(layerId !== undefined ? { layerId } : {}), ...(time !== undefined ? { timeUs: time } : {}) }
}

/** Which fault the CLI is reporting, from its error code or its own words. */
export function faultKind(code: string | null, text: string): ChatErrorKind {
  if (code === 'authentication_failed' || /not logged in|please run \/login|authentication/i.test(text)) return 'signed_out'
  if (code === 'rate_limit' || /hit your .*limit|usage limit|rate limit|out of .*usage|credit balance/i.test(text)) return 'usage_limit'
  if (code === 'billing_error') return 'usage_limit'
  if (code === 'overloaded' || /overloaded/i.test(text)) return 'overloaded'
  if (/unknown option|unknown argument/i.test(text)) return 'outdated'
  return 'failed'
}

export class StreamParser {
  sessionId: string | null = null
  /** Set once the run's `result` line arrived. */
  finished = false
  fault: ChatFault | null = null
  private buffer = ''
  private errorCode: string | null = null
  private wroteText = false
  private model = ''
  private readonly openTools = new Set<string>()

  constructor(private readonly turn: string) {}

  push(chunk: string): ChatEvent[] {
    this.buffer += chunk
    const lines = this.buffer.split('\n')
    this.buffer = lines.pop() ?? ''
    return lines.flatMap((line) => this.line(line))
  }

  end(): ChatEvent[] {
    const rest = this.buffer
    this.buffer = ''
    return this.line(rest)
  }

  private line(line: string): ChatEvent[] {
    if (!line.trim()) return []
    let data: Json | null
    try {
      data = record(JSON.parse(line))
    } catch {
      return []
    }
    if (!data) return []
    const turn = this.turn
    // A subagent's messages are not the answer to the user.
    if (data.parent_tool_use_id) return []

    if (data.type === 'system' && data.subtype === 'init') {
      if (typeof data.session_id === 'string') this.sessionId = data.session_id
      const servers = Array.isArray(data.mcp_servers) ? data.mcp_servers : []
      if (servers.some((server) => record(server)?.status === 'failed')) {
        this.fault = { kind: 'editor_unreachable', detail: '' }
      }
      return []
    }

    if (data.type === 'stream_event') {
      const event = record(data.event)
      if (event?.type === 'content_block_start' && record(event.content_block)?.type === 'text') {
        return this.wroteText ? [{ turn, type: 'break' }] : []
      }
      const delta = record(event?.delta)
      if (event?.type === 'content_block_delta' && delta?.type === 'text_delta' && typeof delta.text === 'string') {
        this.wroteText = true
        return [{ turn, type: 'text', delta: delta.text }]
      }
      return []
    }

    const content = record(data.message)?.content
    const blocks = Array.isArray(content) ? content.map(record) : []

    if (data.type === 'assistant') {
      // The CLI reports its own failures as a synthetic message; the text is
      // carried by the fault, not shown as an answer.
      if (typeof data.error === 'string') {
        this.errorCode = data.error
        return []
      }
      const model = record(data.message)?.model
      const ran: ChatEvent[] = []
      if (typeof model === 'string' && model !== this.model) {
        this.model = model
        ran.push({ turn, type: 'ran', model })
      }
      return [...ran, ...blocks.flatMap((block): ChatEvent[] => {
        if (block?.type !== 'tool_use' || typeof block.id !== 'string' || typeof block.name !== 'string') return []
        // Looking a tool up is not a step of the edit.
        if (block.name === 'ToolSearch') return []
        this.openTools.add(block.id)
        const target = toolTarget(block.input)
        return [{ turn, type: 'tool', id: block.id, name: block.name.replace(TOOL_PREFIX, ''), ...(target ? { target } : {}) }]
      })]
    }

    if (data.type === 'user') {
      return blocks.flatMap((block): ChatEvent[] => {
        if (block?.type !== 'tool_result' || typeof block.tool_use_id !== 'string') return []
        if (!this.openTools.delete(block.tool_use_id)) return []
        return [{ turn, type: 'tool_end', id: block.tool_use_id, ok: block.is_error !== true }]
      })
    }

    if (data.type === 'result') {
      this.finished = true
      if (typeof data.session_id === 'string') this.sessionId = data.session_id
      if (data.is_error === true) {
        const errors = Array.isArray(data.errors) ? data.errors.join('\n') : ''
        const detail = String(data.result ?? errors ?? '').trim()
        this.fault = { kind: faultKind(this.errorCode, detail), detail: detail.slice(0, 600) }
      }
    }
    return []
  }
}
