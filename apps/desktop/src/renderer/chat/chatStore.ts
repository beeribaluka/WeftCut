// The chat conversation. It lives outside the panel so that hiding or moving
// the panel loses nothing.

import { create } from 'zustand'
import type { ChatAvailability, ChatEffort, ChatEvent, ChatFault, ChatModel, ChatToolTarget } from '../../shared/chat'
import { CHAT_EFFORTS, CHAT_MODELS } from '../../shared/chat'
import { listen } from '../bridge/events'
import { projectHistoryView, projectJumpTo, type HistoryStackView } from '../ipc'

export interface ChatStep { id: string; name: string; ok: boolean | null }

/** What the undo button under a reply would move between. */
export interface ChatChange {
  before: string
  after: string
  state: 'applied' | 'undone'
  /** The project moved on since, so jumping would drop later work. */
  stale: boolean
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  steps: ChatStep[]
  running: boolean
  stopped: boolean
  fault?: ChatFault
  change?: ChatChange
  /** What this reply was run with: the effort passed to the CLI, and the model
   *  the CLI reported once it answered. */
  ran?: { effort: ChatEffort; model?: string }
}

/** The tool call the on-screen Claude pointer is showing. */
export interface ChatActivity { name: string; target?: ChatToolTarget; count: number }

interface ChatState {
  projectId: string | null
  messages: ChatMessage[]
  running: string | null
  model: ChatModel
  effort: ChatEffort
  activity: ChatActivity | null
  availability: ChatAvailability | null
  setModel(model: ChatModel): void
  setEffort(effort: ChatEffort): void
  checkStatus(): Promise<void>
  openProject(projectId: string | null): void
  /** Resolves to the turn's id once it is on its way, or `null` when nothing was sent. */
  send(text: string, options?: { spoken?: boolean }): Promise<string | null>
  stop(): void
  newChat(): void
  undo(messageId: string): Promise<void>
  redo(messageId: string): Promise<void>
}

const MODEL_KEY = 'weftcut.chat.model'

function storedModel(): ChatModel {
  const value = globalThis.localStorage?.getItem(MODEL_KEY)
  return CHAT_MODELS.includes(value as ChatModel) ? (value as ChatModel) : 'sonnet'
}

const EFFORT_KEY = 'weftcut.chat.effort'

function storedEffort(): ChatEffort {
  const value = globalThis.localStorage?.getItem(EFFORT_KEY)
  return CHAT_EFFORTS.includes(value as ChatEffort) ? (value as ChatEffort) : 'medium'
}

const currentOp = (view: HistoryStackView): string | null => view.ops[view.cursor - view.window_start]?.op_id ?? null

async function readCurrentOp(): Promise<string | null> {
  try {
    return currentOp(await projectHistoryView())
  } catch {
    return null
  }
}

/** Where each running turn started in the undo history. */
const startedAt = new Map<string, string | null>()
let listening: Promise<unknown> | null = null

export const useChatStore = create<ChatState>((set, get) => {
  const patch = (id: string, change: (message: ChatMessage) => ChatMessage) =>
    set((state) => ({ messages: state.messages.map((m) => (m.id === id ? change(m) : m)) }))

  const finish = async (turn: string, stopped: boolean, fault: ChatFault | undefined) => {
    set((state) => (state.running === turn ? { running: null, activity: null } : {}))
    patch(turn, (m) => ({
      ...m,
      running: false,
      stopped,
      steps: m.steps.map((step) => (step.ok === null ? { ...step, ok: false } : step)),
      ...(fault ? { fault } : {}),
    }))
    if (fault && (fault.kind === 'missing' || fault.kind === 'signed_out' || fault.kind === 'api_billing')) {
      set({ availability: { state: fault.kind } })
    }
    const before = startedAt.get(turn)
    startedAt.delete(turn)
    const after = await readCurrentOp()
    if (before && after && before !== after) {
      patch(turn, (m) => ({ ...m, change: { before, after, state: 'applied', stale: false } }))
    }
  }

  const receive = (event: ChatEvent) => {
    if (event.type === 'done') return void finish(event.turn, event.stopped, event.fault)
    if (event.type === 'tool' && event.turn === get().running) {
      set((state) => ({ activity: { name: event.name, ...(event.target ? { target: event.target } : {}), count: (state.activity?.count ?? 0) + 1 } }))
    }
    patch(event.turn, (m) => {
      if (event.type === 'text') return { ...m, text: m.text + event.delta }
      if (event.type === 'break') return { ...m, text: m.text && !m.text.endsWith('\n\n') ? `${m.text}\n\n` : m.text }
      if (event.type === 'ran') return m.ran ? { ...m, ran: { ...m.ran, model: event.model } } : m
      if (event.type === 'tool') return { ...m, steps: [...m.steps, { id: event.id, name: event.name, ok: null }] }
      return { ...m, steps: m.steps.map((step) => (step.id === event.id ? { ...step, ok: event.ok } : step)) }
    })
  }

  /** Moves history from one end of a reply's change to the other. */
  const jump = async (messageId: string, from: 'before' | 'after', to: 'before' | 'after', state: ChatChange['state']) => {
    const change = get().messages.find((m) => m.id === messageId)?.change
    if (!change || get().running) return
    const view = await projectHistoryView()
    const target = view.ops.findIndex((op) => op.op_id === change[to])
    if (currentOp(view) !== change[from] || target < 0) {
      patch(messageId, (m) => ({ ...m, change: { ...change, stale: true } }))
      return
    }
    await projectJumpTo(view.window_start + target)
    patch(messageId, (m) => ({ ...m, change: { ...change, state, stale: false } }))
  }

  return {
    projectId: null,
    messages: [],
    running: null,
    model: storedModel(),
    effort: storedEffort(),
    activity: null,
    availability: null,

    setModel(model) {
      globalThis.localStorage?.setItem(MODEL_KEY, model)
      set({ model })
    },

    setEffort(effort) {
      globalThis.localStorage?.setItem(EFFORT_KEY, effort)
      set({ effort })
    },

    async checkStatus() {
      try {
        set({ availability: await window.api.chat.status() })
      } catch (error) {
        set({ availability: { state: 'error', detail: String(error) } })
      }
    },

    openProject(projectId) {
      if (projectId === get().projectId) return
      if (get().running) void window.api.chat.stop()
      set({ projectId, messages: [], running: null, activity: null })
    },

    async send(text, options) {
      const { running, projectId, model, effort } = get()
      const body = text.trim()
      if (running || !projectId || !body) return null
      listening ??= listen<ChatEvent>('chat:event', (event) => receive(event.payload))
      await listening
      const turn = crypto.randomUUID()
      const blank = { steps: [], running: false, stopped: false }
      set((state) => ({
        running: turn,
        activity: null,
        messages: [
          ...state.messages,
          { ...blank, id: `${turn}:user`, role: 'user', text: body },
          { ...blank, id: turn, role: 'assistant', text: '', running: true, ran: { effort } },
        ],
      }))
      startedAt.set(turn, await readCurrentOp())
      try {
        await window.api.chat.send({ turn, text: body, model, effort, projectId, ...(options?.spoken ? { spoken: true } : {}) })
      } catch (error) {
        await finish(turn, false, { kind: 'failed', detail: String(error) })
      }
      return turn
    },

    stop() {
      void window.api.chat.stop()
    },

    newChat() {
      void window.api.chat.reset()
      set({ messages: [], running: null, activity: null })
    },

    undo: (messageId) => jump(messageId, 'after', 'before', 'undone'),
    redo: (messageId) => jump(messageId, 'before', 'after', 'applied'),
  }
})
