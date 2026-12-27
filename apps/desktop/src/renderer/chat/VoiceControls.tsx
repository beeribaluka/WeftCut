// What the composer shows while the person is talking.

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, LoaderCircle, Mic, Play, SkipForward, Volume2, X } from 'lucide-react'
import { AppIcon } from '@/components/AppIcon'
import { requestSettings } from '../settings/settingsRequest'
import { useVoiceStore, type VoiceProblem } from './voiceStore'

const BARS = [0.45, 0.7, 1, 0.8, 0.55]

/** Loudness as moving bars; speech sits around 0.05–0.3 RMS. */
function Meter({ level }: { level: number }) {
  const loud = Math.min(1, level * 5)
  return (
    <span className="chat-meter" aria-hidden>
      {BARS.map((weight, i) => <i key={i} style={{ transform: `scaleY(${0.15 + 0.85 * loud * weight})` }} />)}
    </span>
  )
}

function Clock({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [])
  const seconds = Math.max(0, Math.floor((now - since) / 1000))
  return <span className="chat-clock" dir="ltr">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>
}

export function Dictating() {
  const { t } = useTranslation()
  const { phase, level, since, stop, finishTurn } = useVoiceStore()
  const busy = phase === 'transcribing'
  return (
    <div className="chat-compose chat-dictation" role="status">
      <button type="button" className="chat-round" onClick={stop} title={t('chat.voice.cancel')} aria-label={t('chat.voice.cancel')}>
        <AppIcon icon={X} size="body" aria-hidden />
      </button>
      <div className="chat-dictation-middle">
        {busy
          ? <><AppIcon icon={LoaderCircle} size="body" className="chat-spin" aria-hidden />{t('chat.voice.transcribing')}</>
          : <><Meter level={level} />{t('chat.voice.recording')}<Clock since={since} /></>}
      </div>
      <button type="button" className="chat-send" disabled={phase !== 'listening'} onClick={finishTurn}
        title={t('chat.voice.done')} aria-label={t('chat.voice.done')}>
        <AppIcon icon={Check} size="body" aria-hidden />
      </button>
    </div>
  )
}

export function Talking() {
  const { t } = useTranslation()
  const { phase, level, noVoice, stop, finishTurn, skipSpeaking, resume } = useVoiceStore()
  const icon = phase === 'speaking' ? Volume2 : phase === 'transcribing' || phase === 'working' || phase === 'idle' ? LoaderCircle : Mic
  return (
    <div className="chat-talk" role="status" data-phase={phase}>
      <div className="chat-orb" style={{ '--level': Math.min(1, level * 5) } as React.CSSProperties}>
        <AppIcon icon={icon} size="heading" className={icon === LoaderCircle ? 'chat-spin' : undefined} aria-hidden />
      </div>
      <strong>{t(`chat.voice.phase.${phase}`)}</strong>
      {noVoice && <p className="chat-note">{t('chat.voice.no_voice')}</p>}
      <div className="chat-talk-actions">
        {phase === 'listening' && (
          <button type="button" onClick={finishTurn}><AppIcon icon={Check} size="caption" aria-hidden />{t('chat.voice.done_talking')}</button>
        )}
        {phase === 'speaking' && (
          <button type="button" onClick={skipSpeaking}><AppIcon icon={SkipForward} size="caption" aria-hidden />{t('chat.voice.skip')}</button>
        )}
        {phase === 'paused' && (
          <button type="button" onClick={resume}><AppIcon icon={Play} size="caption" aria-hidden />{t('chat.voice.resume')}</button>
        )}
        <button type="button" className="chat-talk-end" onClick={stop}><AppIcon icon={X} size="caption" aria-hidden />{t('chat.voice.end')}</button>
      </div>
    </div>
  )
}

export function VoiceProblemNote({ problem }: { problem: VoiceProblem }) {
  const { t } = useTranslation()
  return (
    <div className="chat-voice-problem" role="alert">
      <span>{t(`chat.voice.problem.${problem.kind}`)}</span>
      {problem.kind === 'no_model' && (
        <button type="button" onClick={() => requestSettings('speech')}>{t('chat.voice.open_settings')}</button>
      )}
      {problem.kind === 'failed' && problem.detail && <small dir="ltr">{problem.detail}</small>}
    </div>
  )
}
