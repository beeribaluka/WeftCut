// A curve drawn by its five heights: drag a point up to brighten that part of
// the range, down to darken it. Double-click puts a point back.

import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { CURVE_CHANNELS, CURVE_POINTS, type CurveChannel } from "../../shared/effects/grading";
import type { AdjustProps } from "./AdjustPanel";
import { useEffectEdit } from "./useEffectEdit";

/** The shader's own reading of the five points (`pictureTools.ts`). */
export function curveAt(x: number, a: readonly number[]): number {
  const at = Math.min(Math.max(x, 0), 1) * 4;
  const i = Math.min(Math.floor(at), 3);
  const p = (k: number) => (k < 0 ? 2 * a[0]! - a[1]! : k > 4 ? 2 * a[4]! - a[3]! : a[k]!);
  const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  const t = at - i;
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}

const SIZE = 160;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const line = (a: readonly number[]) =>
  Array.from({ length: 65 }, (_, i) => `${((i / 64) * SIZE).toFixed(1)},${((1 - clamp(curveAt(i / 64, a))) * SIZE).toFixed(1)}`).join(" ");

export function CurvesEditor({ layer, tInLayerUs, playheadInSpan, onMutated }: AdjustProps) {
  const { t } = useTranslation();
  const [channel, setChannel] = useState<CurveChannel>("all");
  const edit = useEffectEdit(layer, "curves", tInLayerUs, playheadInSpan, onMutated);
  const board = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const param = (i: number, of = channel) => `${of}_${i}`;
  const heights = (of: CurveChannel) => CURVE_POINTS.map((i) => edit.value(param(i, of)));
  const heightOf = (event: React.PointerEvent) => {
    const box = board.current!.getBoundingClientRect();
    return Math.round(clamp(1 - (event.clientY - box.top) / box.height) * 100) / 100;
  };
  const points = heights(channel);
  return (
    <div className="curves-editor" dir="ltr">
      <div className="curves-channels" role="radiogroup" aria-label={t("effects.curves.name")}>
        {CURVE_CHANNELS.map((name) => (
          <button key={name} type="button" role="radio" className="curves-channel" data-channel={name} aria-checked={name === channel} onClick={() => setChannel(name)}>
            {t(`adjust.channel_${name}`)}
          </button>
        ))}
      </div>
      <svg ref={board} className="curves-board" data-testid="curves-board" viewBox={`0 0 ${SIZE} ${SIZE}`}>
        {[1, 2, 3].map((i) => (
          <g key={i} className="curves-grid">
            <line x1={(i * SIZE) / 4} x2={(i * SIZE) / 4} y1={0} y2={SIZE} />
            <line y1={(i * SIZE) / 4} y2={(i * SIZE) / 4} x1={0} x2={SIZE} />
          </g>
        ))}
        <line className="curves-rest" x1={0} y1={SIZE} x2={SIZE} y2={0} />
        {CURVE_CHANNELS.filter((name) => name !== channel && edit.changed).map((name) => (
          <polyline key={name} className="curves-line curves-line--other" data-channel={name} points={line(heights(name))} />
        ))}
        <polyline className="curves-line" data-channel={channel} points={line(points)} />
        {CURVE_POINTS.map((i) => {
          const name = param(i);
          const value = points[i]!;
          const writable = edit.writable(name);
          return (
            <circle
              key={name}
              className="curves-point"
              data-channel={channel}
              cx={(i / 4) * SIZE}
              cy={(1 - value) * SIZE}
              r={6}
              role="slider"
              tabIndex={writable ? 0 : -1}
              aria-label={t(`effects.curves.params.${name}`)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(value * 100)}
              onPointerDown={(event) => {
                if (!writable || event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                dragging.current = i;
              }}
              onPointerMove={(event) => { if (dragging.current === i) edit.preview({ [name]: heightOf(event) }); }}
              onPointerUp={(event) => {
                if (dragging.current !== i) return;
                dragging.current = null;
                const next = heightOf(event);
                if (next !== value || next !== i / 4) void edit.commit({ [name]: next });
              }}
              onDoubleClick={() => { if (writable) void edit.commit({ [name]: i / 4 }); }}
              onKeyDown={(event) => {
                const by = event.key === "ArrowUp" ? 0.02 : event.key === "ArrowDown" ? -0.02 : 0;
                if (!by || !writable) return;
                event.preventDefault();
                edit.nudge({ [name]: clamp(Math.round((value + by) * 100) / 100) });
              }}
            />
          );
        })}
      </svg>
      <Button size="xs" variant="ghost" disabled={points.every((v, i) => v === i / 4)} onClick={() => void edit.commit(Object.fromEntries(CURVE_POINTS.map((i) => [param(i), i / 4])))}>
        {t("adjust.reset_curve")}
      </Button>
    </div>
  );
}
