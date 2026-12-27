import { describe, expect, it } from 'vitest'
import { faultKind, StreamParser } from './streamParser.js'

const lines = (...events: object[]) => events.map((event) => `${JSON.stringify(event)}\n`).join('')

describe('StreamParser', () => {
  it('turns a run into text, tool steps and a remembered conversation', () => {
    const parser = new StreamParser('t1')
    const events = parser.push(lines(
      { type: 'system', subtype: 'init', session_id: 's1', mcp_servers: [{ name: 'weftcut', status: 'connected' }] },
      { type: 'stream_event', event: { type: 'content_block_start', content_block: { type: 'text' } } },
      { type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'שלום' } } },
      { type: 'assistant', message: { content: [{ type: 'tool_use', id: 'c1', name: 'mcp__weftcut__remove_pauses' }] } },
      { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'c1' }] } },
      { type: 'stream_event', event: { type: 'content_block_start', content_block: { type: 'text' } } },
      { type: 'result', is_error: false, session_id: 's1', result: 'שלום' },
    ))
    expect(events).toEqual([
      { turn: 't1', type: 'text', delta: 'שלום' },
      { turn: 't1', type: 'tool', id: 'c1', name: 'remove_pauses' },
      { turn: 't1', type: 'tool_end', id: 'c1', ok: true },
      { turn: 't1', type: 'break' },
    ])
    expect(parser.sessionId).toBe('s1')
    expect(parser.finished).toBe(true)
    expect(parser.fault).toBeNull()
  })

  it('reports the model that answers and what a tool points at', () => {
    const parser = new StreamParser('t1')
    const call = (id: string, input: object) => ({ type: 'assistant', message: { model: 'claude-test-model', content: [{ type: 'tool_use', id, name: 'mcp__weftcut__split_layer', input }] } })
    expect(parser.push(lines(call('c1', { layer_id: 'a', t_us: 5 }), call('c2', { layer_ids: ['b'] })))).toEqual([
      { turn: 't1', type: 'ran', model: 'claude-test-model' },
      { turn: 't1', type: 'tool', id: 'c1', name: 'split_layer', target: { layerId: 'a', timeUs: 5 } },
      { turn: 't1', type: 'tool', id: 'c2', name: 'split_layer', target: { layerId: 'b' } },
    ])
  })

  it('reads a line that arrives in pieces', () => {
    const parser = new StreamParser('t1')
    const line = lines({ type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'hi' } } })
    expect(parser.push(line.slice(0, 20))).toEqual([])
    expect(parser.push(line.slice(20))).toEqual([{ turn: 't1', type: 'text', delta: 'hi' }])
  })

  it('names a sign-in failure and does not show it as an answer', () => {
    const parser = new StreamParser('t1')
    const events = parser.push(lines(
      { type: 'assistant', error: 'authentication_failed', message: { content: [{ type: 'text', text: 'Please run /login' }] } },
      { type: 'result', is_error: true, result: 'Please run /login' },
    ))
    expect(events).toEqual([])
    expect(parser.fault).toEqual({ kind: 'signed_out', detail: 'Please run /login' })
  })

  it('reports an editor server that did not connect', () => {
    const parser = new StreamParser('t1')
    parser.push(lines({ type: 'system', subtype: 'init', mcp_servers: [{ name: 'weftcut', status: 'failed' }] }))
    expect(parser.fault?.kind).toBe('editor_unreachable')
  })

  it('tells limits, load and an old CLI apart', () => {
    expect(faultKind('rate_limit', '')).toBe('usage_limit')
    expect(faultKind(null, "You've hit your session limit · resets 3pm")).toBe('usage_limit')
    expect(faultKind('overloaded', '')).toBe('overloaded')
    expect(faultKind(null, "error: unknown option '--tools'")).toBe('outdated')
    expect(faultKind(null, 'boom')).toBe('failed')
  })
})
