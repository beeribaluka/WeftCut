import { CHAT_EFFORTS, CHAT_MODELS, type ChatEffort, type ChatModel, type ChatSendRequest } from '../../shared/chat.js'

/** The renderer's request, checked before anything is run with it. */
export function parseChatSend(value: unknown): ChatSendRequest {
  const request = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof ChatSendRequest, unknown>>
  const { turn, text, model, effort, projectId, spoken } = request
  if (typeof turn !== 'string' || typeof projectId !== 'string' || typeof text !== 'string' || !text.trim() || text.length > 20_000) {
    throw new Error('Invalid chat message')
  }
  return {
    turn,
    projectId,
    text,
    model: CHAT_MODELS.includes(model as ChatModel) ? (model as ChatModel) : 'sonnet',
    effort: CHAT_EFFORTS.includes(effort as ChatEffort) ? (effort as ChatEffort) : 'medium',
    ...(spoken === true ? { spoken: true } : {}),
  }
}
