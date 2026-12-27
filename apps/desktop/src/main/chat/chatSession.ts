// One chat conversation: each message is a `claude -p` run that resumes the
// conversation before it and edits through the editor's own MCP server.

import { spawn, type ChildProcess } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { ChatAvailability, ChatEvent, ChatFault, ChatSendRequest } from '../../shared/chat.js'
import { CHAT_SERVER_NAME, chatArgs, chatEnv, findClaude, readAvailability } from './claudeCli.js'
import { faultKind, StreamParser } from './streamParser.js'
import { CHAT_SYSTEM_PROMPT, SPOKEN_PROMPT } from './systemPrompt.js'

export interface ChatSessionDeps {
  /** A folder of the app's own, where runs start and their config is written. */
  dir: string
  mcp(): { url: string; bearer_token: string }
  emit(event: ChatEvent): void
  find?: () => string | null
  availability?: (bin: string, env: NodeJS.ProcessEnv) => Promise<ChatAvailability>
}

interface Run {
  turn: string
  child: ChildProcess | null
  stopped: boolean
}

export class ChatSession {
  private run: Run | null = null
  private conversation: string | null = null
  private projectId: string | null = null

  constructor(private readonly deps: ChatSessionDeps) {}

  async status(): Promise<ChatAvailability> {
    const bin = (this.deps.find ?? findClaude)()
    if (!bin) return { state: 'missing' }
    return (this.deps.availability ?? readAvailability)(bin, chatEnv())
  }

  /** Answers once the run has started; what happens in it arrives as events. */
  async send(request: ChatSendRequest): Promise<void> {
    if (this.run) throw new Error('A message is already running')
    const run: Run = { turn: request.turn, child: null, stopped: false }
    this.run = run
    if (request.projectId !== this.projectId) {
      this.projectId = request.projectId
      this.conversation = null
    }
    void this.execute(run, request).catch((error: unknown) => {
      this.finish(run, { kind: 'failed', detail: error instanceof Error ? error.message : String(error) })
    })
  }

  stop(): void {
    const run = this.run
    if (!run) return
    run.stopped = true
    if (run.child) run.child.kill()
    else this.finish(run)
  }

  reset(): void {
    this.stop()
    this.conversation = null
  }

  private finish(run: Run, fault?: ChatFault): void {
    if (this.run !== run) return
    this.run = null
    this.deps.emit({ turn: run.turn, type: 'done', stopped: run.stopped, ...(fault && !run.stopped ? { fault } : {}) })
  }

  private async execute(run: Run, request: ChatSendRequest): Promise<void> {
    const bin = (this.deps.find ?? findClaude)()
    if (!bin) return this.finish(run, { kind: 'missing', detail: '' })
    const env = chatEnv()
    const availability = await (this.deps.availability ?? readAvailability)(bin, env)
    if (availability.state === 'signed_out' || availability.state === 'api_billing') {
      return this.finish(run, { kind: availability.state, detail: '' })
    }
    if (run.stopped || this.run !== run) return

    await mkdir(this.deps.dir, { recursive: true })
    const mcpConfigPath = path.join(this.deps.dir, 'mcp.json')
    const systemPromptPath = path.join(this.deps.dir, 'system-prompt.txt')
    const { url, bearer_token } = this.deps.mcp()
    // Written for this run only: the port and token can change between runs.
    // The token stays off the command line, where other processes could read it.
    await writeFile(mcpConfigPath, JSON.stringify({
      mcpServers: { [CHAT_SERVER_NAME]: { type: 'http', url, headers: { Authorization: `Bearer ${bearer_token}` } } },
    }), { mode: 0o600 })
    await writeFile(systemPromptPath, request.spoken ? `${CHAT_SYSTEM_PROMPT}\n\n${SPOKEN_PROMPT}` : CHAT_SYSTEM_PROMPT)

    const resume = this.conversation
    const outcome = await this.spawnOnce(run, bin, env, chatArgs({ mcpConfigPath, systemPromptPath, model: request.model, effort: request.effort, resume }), request.text)
    // A conversation the CLI no longer has starts over instead of failing.
    if (resume && outcome.fault && /no conversation found/i.test(outcome.fault.detail) && !run.stopped) {
      this.conversation = null
      const again = await this.spawnOnce(run, bin, env, chatArgs({ mcpConfigPath, systemPromptPath, model: request.model, effort: request.effort, resume: null }), request.text)
      return this.finish(run, again.fault)
    }
    this.finish(run, outcome.fault)
  }

  private spawnOnce(run: Run, bin: string, env: NodeJS.ProcessEnv, args: string[], text: string): Promise<{ fault?: ChatFault }> {
    return new Promise((resolve) => {
      if (run.stopped || this.run !== run) return resolve({})
      const parser = new StreamParser(run.turn)
      const child = spawn(bin, args, { cwd: this.deps.dir, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] })
      run.child = child
      let stderr = ''
      const forward = (events: ChatEvent[]) => {
        if (this.run === run && !run.stopped) events.forEach((event) => this.deps.emit(event))
      }
      child.stdout.setEncoding('utf8')
      child.stderr.setEncoding('utf8')
      child.stdout.on('data', (chunk: string) => forward(parser.push(chunk)))
      child.stderr.on('data', (chunk: string) => { stderr = (stderr + chunk).slice(-2000) })
      // A run that exits at once closes its stdin under the write.
      child.stdin.on('error', () => {})
      child.stdin.end(text)
      child.on('error', (error) => resolve({ fault: { kind: 'failed', detail: error.message } }))
      child.on('close', (code) => {
        forward(parser.end())
        if (parser.sessionId && parser.finished) this.conversation = parser.sessionId
        if (parser.fault) return resolve({ fault: parser.fault })
        if (parser.finished) return resolve({})
        const detail = stderr.trim() || `exit ${code}`
        resolve({ fault: { kind: faultKind(null, detail), detail: detail.slice(-600) } })
      })
    })
  }
}
