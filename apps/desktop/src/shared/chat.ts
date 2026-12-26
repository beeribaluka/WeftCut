// The editor's built-in chat: types shared by main (which runs the user's own
// Claude Code CLI) and the renderer panel.

export const CHAT_MODELS = ['sonnet', 'opus', 'haiku'] as const
export type ChatModel = (typeof CHAT_MODELS)[number]

/** Whether a message can be sent right now, and why not. */
export type ChatAvailability =
  | { state: 'ready' }
  /** No `claude` command was found on this computer. */
  | { state: 'missing' }
  /** Claude Code is installed, nobody is signed in. */
  | { state: 'signed_out' }
  /** Signed in with a per-token API account, which the chat does not use. */
  | { state: 'api_billing' }
  /** The command is there and did not answer as expected. */
  | { state: 'error'; detail: string }

export type ChatErrorKind =
  | 'missing'
  | 'signed_out'
  | 'api_billing'
  | 'usage_limit'
  | 'overloaded'
  | 'outdated'
  | 'editor_unreachable'
  | 'failed'

export interface ChatFault {
  kind: ChatErrorKind
  /** The CLI's own words, shown under the translated sentence. */
  detail: string
}

export type ChatEvent =
  | { turn: string; type: 'text'; delta: string }
  /** A new block of the answer starts: separate it from the one before. */
  | { turn: string; type: 'break' }
  | { turn: string; type: 'tool'; id: string; name: string }
  | { turn: string; type: 'tool_end'; id: string; ok: boolean }
  | { turn: string; type: 'done'; stopped: boolean; fault?: ChatFault }

export interface ChatSendRequest {
  turn: string
  text: string
  model: ChatModel
  /** The open project; a different one starts a new conversation. */
  projectId: string
}

export interface ChatApi {
  status(): Promise<ChatAvailability>
  send(request: ChatSendRequest): Promise<void>
  stop(): Promise<void>
  /** Forget the conversation so the next message starts a new one. */
  reset(): Promise<void>
}
