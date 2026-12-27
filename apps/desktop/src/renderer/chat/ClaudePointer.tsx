// While Claude works: a second, orange pointer that goes where it is editing,
// and a bar saying what it is doing. The user's own mouse is left alone.

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Square } from 'lucide-react'
import { AppIcon } from '@/components/AppIcon'
import { useProjectStore } from '../state/projectStore'
import { changedLayers, layerSignatures } from './changedLayers'
import { useChatStore } from './chatStore'
import { stepKind, type StepKind } from './stepLabel'

interface Box { left: number; top: number; width: number; height: number }

const layerSelector = (id: string) => `[data-layer-id="${CSS.escape(id)}"]`
const panelSelector = (kind: string) => `.weft-dock-tab[data-panel-kind="${kind}"]`

/** The box of a panel's whole group, found through its tab. */
function panelBox(kind: string): Box | null {
  const group = document.querySelector(panelSelector(kind))?.closest('.dv-groupview')
  return group ? group.getBoundingClientRect() : null
}

/** A clip's box, held inside the timeline when it is scrolled out of view. */
function layerBox(id: string): Box | null {
  const element = document.querySelector(layerSelector(id))
  if (!element) return null
  const rect = element.getBoundingClientRect()
  const frame = panelBox('timeline')
  if (!frame) return rect
  const left = Math.min(Math.max(rect.left, frame.left + 8), frame.left + frame.width - 40)
  const right = Math.max(left, Math.min(rect.left + rect.width, frame.left + frame.width - 8))
  const top = Math.min(Math.max(rect.top, frame.top + 8), frame.top + frame.height - 40)
  return { left, top, width: right - left, height: rect.height }
}

/** Where a step that names no clip happens. */
function areaBox(kind: StepKind | null): Box | null {
  if (kind === 'check') return panelBox('preview')
  if (kind === 'export') return document.querySelector('.header-export')?.getBoundingClientRect() ?? null
  return panelBox('timeline')
}

const tipOf = (box: Box) => ({ x: box.left + Math.min(box.width / 2, 120), y: box.top + box.height / 2 })

export function ClaudePointer() {
  const { t } = useTranslation()
  const running = useChatStore((s) => s.running)
  return running ? <Pointer key={running} t={t} /> : null
}

function Pointer({ t }: { t: ReturnType<typeof useTranslation>['t'] }) {
  const activity = useChatStore((s) => s.activity)
  const stop = useChatStore((s) => s.stop)
  const summary = useProjectStore((s) => s.summary)
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const [mark, setMark] = useState<Box | null>(null)
  const seen = useRef<Map<string, string> | null>(null)
  const kind = activity ? stepKind(activity.name) : null
  const label = kind ? t(`chat.step.${kind}`) : t('chat.working')

  // A new step: go to what it names, or to the part of the editor it works in.
  useEffect(() => {
    const target = activity?.target?.layerId ? layerBox(activity.target.layerId) : null
    const box = target ?? areaBox(kind)
    if (box) setAt(tipOf(box))
    setMark(target)
  }, [activity, kind])

  // The project changed: go to the first clip that did, once it is drawn.
  useEffect(() => {
    const next = layerSignatures(summary)
    const before = seen.current
    seen.current = next
    if (!before) return
    const changed = changedLayers(before, next)
    if (changed.length === 0) return
    const frame = requestAnimationFrame(() => {
      for (const id of changed) {
        const box = layerBox(id)
        if (!box) continue
        setAt(tipOf(box))
        setMark(box)
        return
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [summary])

  return (
    <div className="claude-live">
      {mark && <div className="claude-mark" style={{ left: mark.left, top: mark.top, width: mark.width, height: mark.height }} />}
      {at && (
        <div className="claude-pointer" data-testid="claude-pointer" style={{ transform: `translate(${at.x}px, ${at.y}px)` }} dir="ltr">
          {/* A plain arrow, a little larger than the system's. */}
          <svg width="22" height="30" viewBox="0 0 22 30" aria-hidden="true">
            <path d="M2 2 L2 23 L7.5 18.2 L11.2 27 L15.6 25.1 L11.9 16.6 L19.5 16.2 Z" fill="#ff7a1a" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <span className="claude-pointer-label" dir="auto">Claude · {label}</span>
        </div>
      )}
      <div className="claude-status" role="status" data-testid="claude-status">
        <span className="claude-status-dot" aria-hidden="true" />
        <span>{t('chat.live', { step: label })}</span>
        {activity && <span className="claude-status-count">{t('chat.live_count', { number: activity.count })}</span>}
        <button type="button" onClick={stop}>
          <AppIcon icon={Square} size="caption" aria-hidden />
          {t('chat.stop')}
        </button>
      </div>
    </div>
  )
}
