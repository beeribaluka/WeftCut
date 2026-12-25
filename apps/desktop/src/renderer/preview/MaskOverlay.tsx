import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { updateLayerParamTracks, type AnimTrack, type CompositionSummary, type LayerSummary } from '../ipc';
import { logMutationFailure } from '../errors/tryMutate';
import { autoKeyTrack } from '../keyframe/autoKey';
import { snapFrameRound } from '../frames';
import { resolveAnimated } from '../render/animated';
import { clearTransientOverrides, setTransientOverrides } from '../render/effects/effectOverrides';
import { VISUAL_EFFECT_PARAMS } from '../../shared/effects/params';
import type { MaskShape } from '../../shared/effects/mask';
import { endMaskEdit, useMaskEditingStore } from '../state/maskEditingStore';
import { usePrimaryLayerId } from '../state/selectionStore';
import { useOpenComposition } from '../state/projectStore';
import { usePreviewRenderTargetId } from '../state/compositionAnchorStore';
import { useFocusedPlayheadReader } from '../state/playheadProjection';
import { getGizmoProbe } from './gizmoProbeRegistry';
import { layerFrameAt } from './centerInFrame';
import { compToClient, containFit, layerQuad, type Pt } from './gizmoGeometry';
import { cropDelta, cropPoint } from './cropGeometry';
import { observeClientRect } from './layoutRectCache';
import { dragMask, maskHandles, maskOutline, shapeOfKind, type MaskHandle, type MaskValues } from './maskGeometry';

const HANDLES: MaskHandle[] = ['move', 'width', 'height', 'size', 'rotate'];
const KEYS = ['x', 'y', 'width', 'height', 'rotation'] as const;

export function MaskOverlayHost() {
  const { layerId, effectId } = useMaskEditingStore();
  const selected = usePrimaryLayerId();
  const composition = useOpenComposition();
  const target = usePreviewRenderTargetId();
  const track = composition?.tracks.find(t => t.layers.some(l => l.id === layerId));
  const layer = track?.layers.find(l => l.id === layerId);
  const effect = layer?.effects?.find(e => e.id === effectId);
  const shape = effect ? shapeOfKind(effect.kind) : null;
  const valid = !!layer && !!shape && layerId === selected && target === composition?.id && layer.enabled && !layer.locked && !!track?.enabled && !track.locked;
  useEffect(() => { if (layerId && !valid) endMaskEdit(); }, [layerId, valid]);
  return valid && composition ? <MaskOverlay key={effectId!} layer={layer!} effectId={effectId!} shape={shape!} composition={composition} /> : null;
}

/** The mask's values at the playhead; unset params read as the catalog default. */
function valuesAt(layer: LayerSummary, effectId: string, kind: string, tLocalUs: number): MaskValues {
  const effect = layer.effects?.find(e => e.id === effectId);
  const read = (key: string) => resolveAnimated(effect?.params[key], tLocalUs, VISUAL_EFFECT_PARAMS[kind]?.[key]?.default ?? 0);
  return { x: read('x'), y: read('y'), width: read('width'), height: read('height'), rotation: read('rotation') };
}

function MaskOverlay({ layer, effectId, shape, composition }: { layer: LayerSummary; effectId: string; shape: MaskShape; composition: CompositionSummary }) {
  const { t } = useTranslation();
  const svg = useRef<SVGSVGElement>(null);
  const live = useRef(layer); live.current = layer;
  const readTime = useFocusedPlayheadReader();
  const reader = useRef(readTime); reader.current = readTime;
  const geometry = useRef<{ q: Pt[]; size: { w: number; h: number }; values: MaskValues; local: number } | null>(null);
  const drag = useRef<{ pointer: number; handle: MaskHandle; from: Pt; start: MaskValues; next: MaskValues; q: Pt[]; size: { w: number; h: number }; local: number } | null>(null);
  const busy = useRef(false);
  const kind = `mask_${shape}`;

  const cancel = () => { drag.current = null; clearTransientOverrides(effectId); };

  useEffect(() => {
    const el = svg.current!;
    const bounds = observeClientRect(el);
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const probe = getGizmoProbe(), canvas = probe?.canvasRect(), size = probe?.naturalSizeOf(layer.id);
      const now = reader.current(), current = live.current;
      const fit = canvas && containFit(canvas, composition.width, composition.height);
      if (!fit || !size || now < current.t_start_us || now >= current.t_end_us) {
        el.style.visibility = 'hidden'; geometry.current = null; return;
      }
      const local = now - current.t_start_us;
      const q = layerQuad({ ...layerFrameAt(current, now, size), visibleRect: null }).map(p => compToClient(p, fit));
      const values = drag.current?.next ?? valuesAt(current, effectId, kind, local);
      geometry.current = { q, size, values, local };
      const own = bounds.rect();
      const screen = (p: Pt) => { const c = cropPoint(q, p.x, p.y); return { x: c.x - own.left, y: c.y - own.top }; };
      el.style.visibility = 'visible';
      el.querySelector('[data-mask-outline]')?.setAttribute('points', maskOutline(shape, values, size).map(screen).map(p => `${p.x},${p.y}`).join(' '));
      const placed = new Map(maskHandles(shape, values, size).map(h => [h.handle, screen(h.at)]));
      for (const handle of HANDLES) {
        const node = el.querySelector(`[data-mask-handle="${handle}"]`);
        const at = placed.get(handle);
        if (node && at) node.setAttribute('transform', `translate(${at.x} ${at.y})`);
        node?.setAttribute('visibility', at ? 'visible' : 'hidden');
      }
    };
    draw();
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.key !== 'Enter') return;
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,[contenteditable="true"]')) return;
      e.preventDefault(); e.stopPropagation();
      if (drag.current) cancel(); else endMaskEdit();
    };
    window.addEventListener('keydown', key, true);
    return () => { cancelAnimationFrame(raf); bounds.dispose(); window.removeEventListener('keydown', key, true); cancel(); };
  }, [layer.id, effectId, shape, composition.width, composition.height]);

  const down = (e: React.PointerEvent<SVGElement>, handle: MaskHandle) => {
    const g = geometry.current;
    if (e.button !== 0 || !g || busy.current) return;
    const from = cropDelta(g.q, e.clientX - g.q[0]!.x, e.clientY - g.q[0]!.y);
    if (!from) return;
    e.preventDefault(); e.stopPropagation();
    drag.current = { pointer: e.pointerId, handle, from, start: g.values, next: g.values, q: g.q, size: g.size, local: g.local };
    svg.current!.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const to = cropDelta(d.q, e.clientX - d.q[0]!.x, e.clientY - d.q[0]!.y);
    if (!to) return;
    d.next = dragMask(d.start, d.size, d.handle, d.from, to);
    setTransientOverrides(effectId, { ...d.next });
  };
  const up = async (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    move(e);
    drag.current = null;
    svg.current?.releasePointerCapture(e.pointerId);
    const effect = live.current.effects?.find(x => x.id === effectId);
    const time = snapFrameRound(d.local, composition.fps_num, composition.fps_den);
    const entries: [string, AnimTrack<number>][] = [];
    for (const k of KEYS) {
      if (Math.abs(d.next[k] - d.start[k]) < 1e-6) continue;
      const track = (effect?.params[k] as AnimTrack<number> | undefined) ?? { mode: 'Static' as const, value: d.start[k] };
      entries.push([`effects[${effectId}].params[${k}]`, autoKeyTrack(track, time, Math.round(d.next[k] * 10_000) / 10_000)]);
    }
    if (!entries.length) { clearTransientOverrides(effectId); return; }
    busy.current = true;
    try { await updateLayerParamTracks(layer.id, entries); }
    catch (err) { logMutationFailure(err, 'Mask'); }
    finally { busy.current = false; clearTransientOverrides(effectId); }
  };

  return <svg ref={svg} data-testid="mask-overlay" aria-label={t(`effects.${kind}.name`)}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible', visibility: 'hidden', touchAction: 'none' }}
    onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={() => { if (drag.current) cancel(); }}>
    {shape === 'linear'
      ? <polyline data-mask-outline fill="none" stroke="#ffd84d" strokeWidth={1.5} />
      : <polygon data-mask-outline fill="none" stroke="#ffd84d" strokeWidth={1.5} />}
    {HANDLES.map(h => <g key={h} data-mask-handle={h} style={{ pointerEvents: 'all', cursor: h === 'rotate' ? 'grab' : h === 'move' ? 'move' : 'nwse-resize' }} onPointerDown={e => down(e, h)}>
      <circle r={10} fill="transparent" />
      <circle r={h === 'move' ? 6 : 4} fill={h === 'rotate' ? '#ffd84d' : 'white'} stroke="#222" />
    </g>)}
  </svg>;
}
