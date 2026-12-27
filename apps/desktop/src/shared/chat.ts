// The editor's built-in chat: types shared by main (which runs the user's own
// Claude Code CLI) and the renderer panel.

/** Model aliases of the Claude Code CLI: each names its family's newest model. */
export const CHAT_MODELS = ['sonnet', 'opus', 'haiku', 'fable'] as const
export type ChatModel = (typeof CHAT_MODELS)[number]

/** The CLI's `--effort` levels: how long the model thinks before it acts. */
export const CHAT_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const
export type ChatEffort = (typeof CHAT_EFFORTS)[number]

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
  | { turn: string; type: 'tool'; id: string; name: string; target?: ChatToolTarget }
  /** The model the CLI reports is answering, which can differ from the alias
   *  asked for (the plan decides what is available). */
  | { turn: string; type: 'ran'; model: string }
  | { turn: string; type: 'tool_end'; id: string; ok: boolean }
  | { turn: string; type: 'done'; stopped: boolean; fault?: ChatFault }

/** What a tool call points at, when its input names it. */
export interface ChatToolTarget {
  layerId?: string
  timeUs?: number
}

export interface ChatSendRequest {
  turn: string
  text: string
  model: ChatModel
  effort: ChatEffort
  /** The open project; a different one starts a new conversation. */
  projectId: string
  /** Said by voice, and the answer will be read aloud. */
  spoken?: boolean
}

/** What a dictation came to. `no_model`: no transcription model can run. */
export type DictationResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'no_model' | 'failed'; detail: string }

export interface ChatApi {
  status(): Promise<ChatAvailability>
  send(request: ChatSendRequest): Promise<void>
  /** Whether a transcription model is chosen, asked before recording. */
  dictationReady(): Promise<boolean>
  /** Speech to text, on the model chosen in Settings. `wav` is 16 kHz mono. */
  transcribe(wav: Uint8Array, language: string): Promise<DictationResult>
  stop(): Promise<void>
  /** Forget the conversation so the next message starts a new one. */
  reset(): Promise<void>
}
