// The chat beside the editor: ask for an edit in words and watch the timeline
// change. It runs the user's own Claude Code (main/chat).

import { useChatFocusRequest } from './focusRequest'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowUp, AudioLines, Check, Copy, LoaderCircle, MessageSquarePlus, Mic, RefreshCw, RotateCcw, RotateCw, Sparkles, Square, X,
} from 'lucide-react'
import { AppIcon } from '@/components/AppIcon'
import { AppSelect } from '../components/AppSelect'
import { CHAT_EFFORTS, CHAT_MODELS, type ChatAvailability, type ChatEffort, type ChatModel } from '../../shared/chat'
import { useProjectStore } from '../state/projectStore'
import { useChatStore, type ChatMessage } from './chatStore'
import { modelName } from './modelName'
import { stepKind } from './stepLabel'
import { Dictating, Talking, VoiceProblemNote } from './VoiceControls'
import { useVoiceStore } from './voiceStore'

const SUGGESTIONS = ['pauses', 'captions', 'style', 'title'] as const

function CommandLine({ command }: { command: string }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  return (
    <div className="chat-command" dir="ltr">
      <code>{command}</code>
      <button type="button" title={t('chat.copy')} aria-label={t('chat.copy')}
        onClick={() => void navigator.clipboard.writeText(command).then(() => setCopied(true))}>
        <AppIcon icon={copied ? Check : Copy} size="body" aria-hidden />
      </button>
    </div>
  )
}

/** What to do when a message cannot be sent. */
function Setup({ availability, onRetry }: { availability: ChatAvailability; onRetry: () => void }) {
  const { t } = useTranslation()
  if (availability.state === 'ready') return null
  const windows = /win/i.test(navigator.platform)
  return (
    <div className="chat-setup" role="status">
      <strong>{t(`chat.setup.${availability.state}`)}</strong>
      {availability.state === 'missing' && (
        <ol>
          <li>{t(windows ? 'chat.setup.open_powershell' : 'chat.setup.open_terminal')}</li>
          <li>{t('chat.setup.install')}<CommandLine command={windows ? 'irm https://claude.ai/install.ps1 | iex' : 'curl -fsSL https://claude.ai/install.sh | bash'} /></li>
          <li>{t('chat.setup.login')}<CommandLine command={windows ? '& "$env:USERPROFILE\\.local\\bin\\claude.exe" auth login' : '~/.local/bin/claude auth login'} /></li>
          <li>{t('chat.setup.then_retry')}</li>
        </ol>
      )}
      {(availability.state === 'signed_out' || availability.state === 'api_billing') && (
        <ol>
          <li>{t(windows ? 'chat.setup.open_powershell' : 'chat.setup.open_terminal')}</li>
          <li>{t('chat.setup.login')}<CommandLine command="claude auth login" /></li>
          <li>{t('chat.setup.then_retry')}</li>
        </ol>
      )}
      {availability.state === 'error' && <p className="chat-detail" dir="ltr">{availability.detail}</p>}
      <button type="button" className="chat-retry" onClick={onRetry}>
        <AppIcon icon={RefreshCw} size="body" aria-hidden />
        {t('chat.setup.retry')}
      </button>
    </div>
  )
}

function Reply({ message }: { message: ChatMessage }) {
  const { t } = useTranslation()
  const { undo, redo, running } = useChatStore()
  const change = message.change
  return (
    <div className="chat-message chat-message--assistant">
      {message.steps.length > 0 && (
        <ul className="chat-steps">
          {message.steps.map((step) => (
            <li key={step.id} data-state={step.ok === null ? 'running' : step.ok ? 'ok' : 'failed'}>
              <AppIcon icon={step.ok === null ? LoaderCircle : step.ok ? Check : X} size="caption" aria-hidden />
              {t(`chat.step.${stepKind(step.name)}`)}
            </li>
          ))}
        </ul>
      )}
      {message.text && <div className="chat-text" dir="auto">{message.text.trim()}</div>}
      {message.running && !message.text && (
        <div className="chat-thinking"><span /><span /><span /><em>{t('chat.working')}</em></div>
      )}
      {message.stopped && <div className="chat-note">{t('chat.stopped')}</div>}
      {message.fault && (
        <div className="chat-fault" role="alert">
          {t(`chat.fault.${message.fault.kind}`)}
          {message.fault.detail && <small dir="ltr">{message.fault.detail}</small>}
        </div>
      )}
      {message.ran?.model && (
        <div className="chat-ran">
          {t('chat.ran', { model: modelName(message.ran.model), effort: t(`chat.effort.${message.ran.effort}`) })}
        </div>
      )}
      {change && !message.running && (
        <div className="chat-change">
          {change.stale ? (
            <span className="chat-note">{t('chat.undo_stale')}</span>
          ) : (
            <button type="button" disabled={running !== null}
              onClick={() => void (change.state === 'applied' ? undo(message.id) : redo(message.id))}>
              <AppIcon icon={change.state === 'applied' ? RotateCcw : RotateCw} size="caption" aria-hidden />
              {t(change.state === 'applied' ? 'chat.undo' : 'chat.redo')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function ChatPanel({ onScreen }: { onScreen: boolean }) {
  const { t } = useTranslation()
  const projectId = useProjectStore((s) => s.summary?.project_id ?? null)
  const { messages, running, model, effort, availability, send, stop, newChat, setModel, setEffort, checkStatus, openProject } = useChatStore()
  const [draft, setDraft] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  /** Whether new text should keep the list scrolled to its end. */
  const follow = useRef(true)
  const voiceMode = useVoiceStore((s) => s.mode)
  const voiceProblem = useVoiceStore((s) => s.problem)
  const { startDictation, startTalk, stop: stopVoice } = useVoiceStore.getState()
  const focusAsked = useChatFocusRequest((s) => s.count)
  const focusGiven = useRef(0)
  useEffect(() => {
    if (!onScreen || focusAsked === focusGiven.current) return
    // A frame later: a panel that has just opened first takes the keyboard itself.
    const frame = requestAnimationFrame(() => {
      if (!input.current) return
      focusGiven.current = focusAsked
      input.current.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [focusAsked, onScreen, availability])

  useEffect(() => openProject(projectId), [projectId, openProject])
  useEffect(() => {
    if (onScreen && availability === null) void checkStatus()
  }, [onScreen, availability, checkStatus])
  // The microphone never stays open behind a hidden panel or another project.
  useEffect(() => {
    if (!onScreen) stopVoice()
    return stopVoice
  }, [onScreen, projectId, stopVoice])
  useLayoutEffect(() => {
    if (follow.current && list.current) list.current.scrollTop = list.current.scrollHeight
  }, [messages, onScreen])

  const submit = (text: string) => {
    if (running || !projectId || !text.trim()) return
    follow.current = true
    setDraft('')
    void send(text)
    input.current?.focus()
  }

  return (
    <div className="chat-panel">
      <div className="chat-head">
        <AppSelect
          value={model}
          onValueChange={(value) => setModel(value as ChatModel)}
          options={CHAT_MODELS.map((value) => ({ value, label: t(`chat.model.${value}`) }))}
          ariaLabel={t('chat.model.label')}
        />
        <AppSelect
          value={effort}
          onValueChange={(value) => setEffort(value as ChatEffort)}
          options={CHAT_EFFORTS.map((value) => ({ value, label: t('chat.effort.option', { level: t(`chat.effort.${value}`) }) }))}
          ariaLabel={t('chat.effort.label')}
        />
        <button type="button" className="chat-new" disabled={messages.length === 0} onClick={newChat}>
          <AppIcon icon={MessageSquarePlus} size="body" aria-hidden />
          {t('chat.new')}
        </button>
      </div>

      <div className="chat-list" ref={list} onScroll={(event) => {
        const el = event.currentTarget
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
      }}>
        {availability && <Setup availability={availability} onRetry={() => void checkStatus()} />}
        {messages.length === 0 && (
          <div className="chat-empty">
            <AppIcon icon={Sparkles} size="heading" aria-hidden />
            <p>{t('chat.empty')}</p>
            {SUGGESTIONS.map((key) => (
              <button key={key} type="button" onClick={() => { setDraft(t(`chat.suggestion.${key}`)); input.current?.focus() }}>
                {t(`chat.suggestion.${key}`)}
              </button>
            ))}
          </div>
        )}
        {messages.map((message) => message.role === 'user'
          ? <div key={message.id} className="chat-message chat-message--user" dir="auto">{message.text}</div>
          : <Reply key={message.id} message={message} />)}
      </div>

      <p className="chat-effort-hint">{t('chat.effort.hint')}</p>

      {voiceProblem && <VoiceProblemNote problem={voiceProblem} />}

      {voiceMode === 'dictation' ? <Dictating /> : voiceMode === 'talk' ? <Talking /> : <div className="chat-compose">
        <textarea
          ref={input}
          value={draft}
          rows={2}
          dir="auto"
          placeholder={t('chat.placeholder')}
          aria-label={t('chat.placeholder')}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Editing shortcuts must not fire from what is typed here.
            event.stopPropagation()
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              submit(draft)
            }
          }}
        />
        <button type="button" className="chat-round" disabled={!projectId} title={t('chat.voice.dictate')} aria-label={t('chat.voice.dictate')}
          onClick={() => void startDictation((text) => {
            setDraft((current) => (current.trim() ? `${current.trimEnd()} ${text}` : text))
            requestAnimationFrame(() => input.current?.focus())
          })}>
          <AppIcon icon={Mic} size="body" aria-hidden />
        </button>
        {running ? (
          <button type="button" className="chat-send chat-send--stop" onClick={stop} title={t('chat.stop')} aria-label={t('chat.stop')}>
            <AppIcon icon={Square} size="body" aria-hidden />
          </button>
        ) : draft.trim() ? (
          <button type="button" className="chat-send" disabled={!projectId} onClick={() => submit(draft)}
            title={t('chat.send')} aria-label={t('chat.send')}>
            <AppIcon icon={ArrowUp} size="body" aria-hidden />
          </button>
        ) : (
          <button type="button" className="chat-send chat-send--talk" disabled={!projectId} onClick={() => void startTalk()}
            title={t('chat.voice.talk')} aria-label={t('chat.voice.talk')}>
            <AppIcon icon={AudioLines} size="body" aria-hidden />
          </button>
        )}
      </div>}
    </div>
  )
}
