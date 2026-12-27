// Talking to the chat: dictation (speech into the message box) and a spoken
// conversation (speak, Claude edits and answers aloud, listen again).

import { create } from 'zustand'
import i18n from '../i18n'
import { createTurnDetector, startMic, type MicTake } from './audio'
import { useChatStore } from './chatStore'
import { hush, speak } from './speak'

export type VoicePhase = 'idle' | 'listening' | 'transcribing' | 'working' | 'speaking' | 'paused'

export interface VoiceProblem { kind: 'no_model' | 'mic' | 'failed' | 'nothing_heard'; detail?: string }

interface VoiceState {
  mode: 'off' | 'dictation' | 'talk'
  phase: VoicePhase
  /** Loudness of the microphone now, 0..1, for the meter. */
  level: number
  since: number
  problem: VoiceProblem | null
  /** The computer has no voice to read the reply with. */
  noVoice: boolean
  startDictation(onText: (text: string) => void): Promise<void>
  startTalk(): Promise<void>
  /** The person pressed "done talking". */
  finishTurn(): void
  skipSpeaking(): void
  resume(): void
  stop(): void
}

const METER_MS = 50
/** A conversation that keeps hearing noise it cannot read stops listening. */
const EMPTY_TURNS_BEFORE_PAUSE = 2

/** Bumped by every start and stop: work from an earlier one is dropped. */
let generation = 0
let take: MicTake | null = null
let timer: ReturnType<typeof setInterval> | null = null
let deliver: ((text: string) => void) | null = null
let emptyTurns = 0

function release() {
  if (timer) clearInterval(timer)
  timer = null
  take?.cancel()
  take = null
}

/** Resolves once the chat's turn is over. */
function turnEnd(turn: string): Promise<void> {
  return new Promise((resolve) => {
    if (useChatStore.getState().running !== turn) return resolve()
    const off = useChatStore.subscribe((state) => {
      if (state.running !== turn) { off(); resolve() }
    })
  })
}

export const useVoiceStore = create<VoiceState>((set, get) => {
  const off = () => set({ mode: 'off', phase: 'idle', level: 0 })

  const listen = async (run: number) => {
    release()
    let mic: MicTake
    try {
      mic = await startMic()
    } catch (error) {
      if (run !== generation) return
      off()
      set({ problem: { kind: 'mic', detail: String(error) } })
      return
    }
    if (run !== generation) return mic.cancel()
    take = mic
    const startedAt = Date.now()
    const detect = createTurnDetector(startedAt)
    set({ phase: 'listening', since: startedAt, level: 0 })
    timer = setInterval(() => {
      const level = mic.level()
      set({ level })
      // Dictation ends when the person says so: they may stop to think.
      if (get().mode !== 'talk') return
      const state = detect(level, Date.now())
      if (state === 'done') void endTurn(run)
      else if (state === 'silent') { release(); set({ phase: 'paused', level: 0 }) }
    }, METER_MS)
  }

  const endTurn = async (run: number) => {
    const mic = take
    if (!mic) return
    take = null
    release()
    set({ phase: 'transcribing', level: 0 })
    let text: string
    try {
      const result = await window.api.chat.transcribe(await mic.stop(), i18n.language)
      if (run !== generation) return
      if (!result.ok) {
        off()
        set({ problem: { kind: result.reason, detail: result.detail } })
        return
      }
      text = result.text.trim()
    } catch (error) {
      if (run !== generation) return
      off()
      set({ problem: { kind: 'failed', detail: String(error) } })
      return
    }

    if (get().mode === 'dictation') {
      off()
      if (text) deliver?.(text)
      else set({ problem: { kind: 'nothing_heard' } })
      return
    }

    if (!text) {
      emptyTurns += 1
      if (emptyTurns >= EMPTY_TURNS_BEFORE_PAUSE) return set({ phase: 'paused', problem: { kind: 'nothing_heard' } })
      return listen(run)
    }
    emptyTurns = 0
    set({ phase: 'working', problem: null })
    const turn = await useChatStore.getState().send(text, { spoken: true })
    if (run !== generation) return
    if (!turn) return set({ phase: 'paused' })
    await turnEnd(turn)
    if (run !== generation) return
    const reply = useChatStore.getState().messages.find((m) => m.id === turn)
    if (!reply || reply.fault || reply.stopped) return set({ phase: 'paused' })
    set({ phase: 'speaking' })
    const said = await speak(reply.text)
    if (run !== generation) return
    set({ noVoice: !said })
    return listen(run)
  }

  const start = async (mode: 'dictation' | 'talk') => {
    const run = ++generation
    release()
    hush()
    emptyTurns = 0
    set({ mode, phase: 'idle', problem: null, noVoice: false, since: Date.now() })
    // Asked before recording, so nobody talks to a computer that cannot listen.
    const ready = await window.api.chat.dictationReady().catch(() => false)
    if (run !== generation) return
    if (!ready) {
      off()
      set({ problem: { kind: 'no_model' } })
      return
    }
    await listen(run)
  }

  return {
    mode: 'off',
    phase: 'idle',
    level: 0,
    since: 0,
    problem: null,
    noVoice: false,

    startDictation(onText) {
      deliver = onText
      return start('dictation')
    },
    startTalk: () => start('talk'),
    finishTurn() {
      if (get().phase === 'listening') void endTurn(generation)
    },
    skipSpeaking() {
      hush()
    },
    resume() {
      if (get().mode !== 'talk' || get().phase !== 'paused') return
      emptyTurns = 0
      set({ problem: null })
      void listen(generation)
    },
    stop() {
      generation += 1
      release()
      hush()
      deliver = null
      set({ mode: 'off', phase: 'idle', level: 0, problem: null })
    },
  }
})
