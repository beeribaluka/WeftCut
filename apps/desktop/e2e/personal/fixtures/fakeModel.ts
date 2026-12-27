// A scripted Messages API: enough for `claude -p` to take one turn that calls
// an editor tool and then says what it did.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

export interface ModelStep {
  text?: string
  tool?: { name: string; input: Record<string, unknown> }
  /** Answer only after this long, to look at the editor while a run is going. */
  delayMs?: number
}

export interface ModelRequest {
  tools: string[]
  system: string
  results: string[]
  /** What the CLI asked the API to run. */
  model: string
  effort: string | undefined
}

export async function startFakeModel(script: (request: ModelRequest) => ModelStep) {
  const requests: ModelRequest[] = []
  let calls = 0
  const server = createServer((req, res) => {
    let body = ''
    req.on('data', (chunk) => { body += chunk })
    req.on('end', () => {
      if (!req.url?.startsWith('/v1/messages') || req.url.includes('count_tokens')) {
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ input_tokens: 1 }))
        return
      }
      const data = JSON.parse(body) as {
        model: string; output_config?: { effort?: string }; tools?: Array<{ name: string }>; system?: unknown; messages: Array<{ content: unknown }>
      }
      const last = data.messages.filter((message) => Array.isArray(message.content))
      const request: ModelRequest = {
        tools: (data.tools ?? []).map((tool) => tool.name),
        system: JSON.stringify(data.system ?? ''),
        model: data.model,
        effort: data.output_config?.effort,
        results: last.flatMap((message) => (message.content as Array<{ type: string; content?: unknown }>)
          .filter((block) => block.type === 'tool_result').map((block) => JSON.stringify(block.content))),
      }
      requests.push(request)
      const step = script(request)
      const answer = () => {
      const id = `msg_${++calls}`
      res.writeHead(200, { 'content-type': 'text/event-stream' })
      const send = (type: string, value: Record<string, unknown>) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...value })}\n\n`)
      send('message_start', { message: { id, type: 'message', role: 'assistant', model: data.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } })
      if (step.tool) {
        send('content_block_start', { index: 0, content_block: { type: 'tool_use', id: `toolu_${calls}`, name: step.tool.name, input: {} } })
        send('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify(step.tool.input) } })
      } else {
        send('content_block_start', { index: 0, content_block: { type: 'text', text: '' } })
        send('content_block_delta', { index: 0, delta: { type: 'text_delta', text: step.text ?? 'ok' } })
      }
      send('content_block_stop', { index: 0 })
      send('message_delta', { delta: { stop_reason: step.tool ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } })
      send('message_stop', {})
      res.end()
      }
      setTimeout(answer, step.delayMs ?? 0)
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    requests,
    close: () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()) }),
  }
}
