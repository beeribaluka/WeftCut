// The top of the Caption Panel: the transcription model and button, and the
// gallery of ready styles, fonts by script, and entrances.

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Captions, Check } from 'lucide-react'
import { AppIcon } from '@/components/AppIcon'
import { listen, type UnlistenFn } from '@/bridge/events'
import { BUNDLED_FONT_CATALOG } from '../../shared/bundledFontCatalog'
import { CAPTION_STYLES, type CaptionStyle, type StyleColor } from '../../shared/captionStyles'
import { MODEL_EVENTS, type ModelsView } from '../../shared/inference-models'
import { TEXT_INTROS, WORD_MOTIONS } from '../../shared/textAnimation'
import { commandRegistryVersion, getCommand, subscribeCommandRegistry } from '../commands/registry'
import { tryMutate } from '../errors/tryMutate'
import { modelsList, modelsUse, restyleCaptions } from '../ipc'
import { requestSettings } from '../settings/settingsRequest'
import { useAutoCaptionState } from '../speech/autoCaptionEligibility'
import { useCaptionTargets } from './captionScope'
import { useCaptionChoice, type CaptionChoice } from './captionLookStore'

const HEBREW_MODEL = 'ivrit-turbo'

/** Which transcription model is in use, with Hebrew one press away. */
function SpeechModel() {
  const { t } = useTranslation()
  const [view, setView] = useState<ModelsView | null>(null)
  const [failure, setFailure] = useState('')
  useEffect(() => {
    let disposed = false
    let unlisten: UnlistenFn | undefined
    const refresh = () => modelsList().then((next) => { if (!disposed) setView(next) }).catch(() => {})
    void listen(MODEL_EVENTS.changed, () => void refresh()).then((stop) => {
      if (disposed) stop()
      else unlisten = stop
    }).catch(() => {})
    void refresh()
    return () => { disposed = true; unlisten?.() }
  }, [])
  // A download's progress moves without announcing itself.
  const downloading = view?.operations.some((o) => o.id === HEBREW_MODEL && o.phase === 'downloading') ?? false
  useEffect(() => {
    if (!downloading) return
    const timer = setInterval(() => void modelsList().then(setView).catch(() => {}), 1000)
    return () => clearInterval(timer)
  }, [downloading])

  const hebrew = view?.models.find((m) => m.id === HEBREW_MODEL)
  if (!view || !hebrew) return null
  const active = view.models.find((m) => m.id === view.active.speech)
  if (active?.id === HEBREW_MODEL) {
    return <p className="caption-model caption-model--ready"><AppIcon icon={Check} size="body" aria-hidden />{t('caption_looks.hebrew_on')}</p>
  }
  const operation = view.operations.find((o) => o.id === HEBREW_MODEL)
  const percent = operation?.progress === undefined ? null : Math.round(operation.progress * 100)
  const busy = !!operation && operation.phase !== 'error' && operation.phase !== 'needs_components'
  return (
    <div className="caption-model">
      <span>{t('caption_looks.current_model', { name: active?.name ?? t('models.none_selected') })}</span>
      {busy ? (
        <span role="status">{t(`models.${operation.phase}`)}{percent === null ? '' : ` ${percent}%`}</span>
      ) : operation?.phase === 'needs_components' ? (
        <button type="button" onClick={() => requestSettings('speech')}>{t('caption_looks.finish_setup')}</button>
      ) : (
        <button type="button" onClick={() => { setFailure(''); void modelsUse({ id: HEBREW_MODEL }).catch((e: unknown) => setFailure(String(e))) }}>
          {t(hebrew.installed ? 'caption_looks.use_hebrew' : 'caption_looks.download_hebrew')}
        </button>
      )}
      {(failure || operation?.error) && <small role="alert" dir="ltr">{failure || operation?.error}</small>}
    </div>
  )
}

const css = (c: StyleColor) => `rgba(${c.r},${c.g},${c.b},${c.a / 255})`
const family = (list: string) => list.split(',').map((name) => `"${name.trim()}"`).join(',')

/** A card's sample, drawn with CSS the way the style draws on the video. */
function sampleStyle(style: CaptionStyle): CSSProperties {
  const shadow = style.shadow
  return {
    fontFamily: family(style.font),
    fontWeight: style.weight,
    color: css(style.color),
    ...(style.outline ? { WebkitTextStroke: `${style.outline.em * 0.7}em ${css(style.outline.color)}`, paintOrder: 'stroke fill' } : {}),
    ...(shadow ? { textShadow: `${shadow.dx}em ${shadow.dy}em ${shadow.blur}em ${css(shadow.color)}` } : {}),
    ...(style.background ? { background: css(style.background), padding: '0 0.3em', borderRadius: '0.15em' } : {}),
  }
}

function StyleSample({ style, words }: { style: CaptionStyle; words: [string, string] }) {
  const spoken: CSSProperties = {
    ...(style.highlight ? { color: css(style.highlight) } : {}),
    ...(style.highlightBox ? { background: css(style.highlightBox), borderRadius: '0.15em', padding: '0 0.15em' } : {}),
    // A card is small: a larger font, not a transform, so the word takes its
    // own room beside its neighbour.
    ...(style.highlightScale ? { fontSize: `${style.highlightScale}em`, marginInlineStart: '0.12em' } : {}),
  }
  return (
    <span className="caption-sample" style={sampleStyle(style)} dir="auto">
      <span>{words[0]}</span> <span style={spoken}>{words[1]}</span>
    </span>
  )
}

type Tab = 'styles' | 'fonts' | 'motion'

export function CaptionLooks({ hasCaptions, onMutated }: { hasCaptions: boolean; onMutated: () => Promise<void> }) {
  const { t, i18n } = useTranslation()
  const [tab, setTab] = useState<Tab>('styles')
  const [script, setScript] = useState<'hebrew' | 'latin'>('hebrew')
  const { choice, pick } = useCaptionChoice()
  useSyncExternalStore(subscribeCommandRegistry, commandRegistryVersion)
  const eligibility = useAutoCaptionState()
  const transcribe = getCommand('autoCaptionSelected')
  const hebrewUi = i18n.language.startsWith('he')

  const targets = useCaptionTargets()
  const apply = (change: CaptionChoice) => {
    pick(change)
    if (hasCaptions) void tryMutate(() => restyleCaptions(change, targets).then(onMutated), 'Restyle captions')
  }

  return (
    <div className="caption-looks">
      <SpeechModel />
      <button type="button" className="caption-transcribe" disabled={eligibility !== 'auto_caption' || !transcribe}
        onClick={() => void transcribe?.run()}>
        <AppIcon icon={Captions} size="body" aria-hidden />
        {t('caption_looks.transcribe')}
      </button>
      {eligibility !== 'auto_caption' && <p className="caption-hint">{t('caption_looks.pick_clip')}</p>}

      <div className="caption-tabs" role="tablist">
        {(['styles', 'fonts', 'motion'] as const).map((key) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
            {t(`caption_looks.tab_${key}`)}
          </button>
        ))}
      </div>
      {!hasCaptions && <p className="caption-hint">{t('caption_looks.for_next')}</p>}

      {tab === 'styles' && (
        <div className="caption-grid">
          {CAPTION_STYLES.map((style) => (
            <button key={style.id} type="button" data-style={style.id} aria-pressed={choice.style === style.id} onClick={() => apply({ style: style.id })}>
              <span className="caption-stage">
                <StyleSample style={style} words={style.font.startsWith('Montserrat') || style.font.startsWith('Bebas') || style.font.startsWith('Anton') ? ['HELLO', 'WORLD'] : ['שלום', 'עולם']} />
              </span>
              <span className="caption-name">{hebrewUi ? style.he : style.en}</span>
            </button>
          ))}
        </div>
      )}

      {tab === 'fonts' && (
        <>
          <div className="caption-scripts">
            {(['hebrew', 'latin'] as const).map((key) => (
              <button key={key} type="button" aria-pressed={script === key} onClick={() => setScript(key)}>
                {t(`caption_looks.fonts_${key}`)}
              </button>
            ))}
          </div>
          <div className="caption-grid">
            {BUNDLED_FONT_CATALOG.filter((font) => font.script === script).map((font) => {
              // Hebrew typed into an English family falls back to a bundled one.
              const value = font.script === 'latin' ? `${font.family}, Heebo` : font.family
              return (
                <button key={font.family} type="button" data-font={font.family} aria-pressed={choice.font_family === value} onClick={() => apply({ font_family: value })}>
                  <span className="caption-stage">
                    <span className="caption-sample" style={{ fontFamily: `"${font.family}"`, fontWeight: 700 }} dir="auto">
                      {font.script === 'hebrew' ? 'שלום עולם' : 'Hello World'}
                    </span>
                  </span>
                  <span className="caption-name" dir="ltr">{font.family}</span>
                </button>
              )
            })}
          </div>
        </>
      )}

      {tab === 'motion' && (
        <>
        <h3 className="library-heading">{t('caption_looks.words')}</h3>
        <div className="caption-grid caption-grid--motion">
          {[null, ...WORD_MOTIONS].map((motion) => (
            <button key={motion ?? 'none'} type="button" data-word-motion={motion ?? 'none'} aria-pressed={(choice.word_motion ?? null) === motion} onClick={() => apply({ word_motion: motion })}>
              <span className="caption-name">{motion ? t(`caption_looks.word_${motion}`) : t('caption_looks.words_none')}</span>
            </button>
          ))}
        </div>
        <h3 className="library-heading">{t('caption_looks.whole')}</h3>
        <div className="caption-grid caption-grid--motion">
          {[null, ...TEXT_INTROS].map((intro) => (
            <button key={intro ?? 'none'} type="button" data-intro={intro ?? 'none'} aria-pressed={choice.intro === intro} onClick={() => apply({ intro })}>
              <span className="caption-name">{intro ? t(`property_panel.text_anim_${intro}`) : t('caption_looks.no_motion')}</span>
            </button>
          ))}
        </div>
        </>
      )}
    </div>
  )
}
