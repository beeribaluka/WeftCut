// The picture's fade in and out, dragged straight on the clip: a dot at each end
// of its top edge, the twin of a sound clip's fade dots.

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { tryMutate } from "../errors/tryMutate";
import { updateLayerParams, type LayerSummary } from "../ipc";
import { fadeFromDrag } from "./audioLevel";

/** Narrower or shorter than this, a clip has no room to grab anything. */
const MIN_WIDTH = 44;
const MIN_HEIGHT = 24;
/** Keeps the fade dots clear of the trim edges. */
const DOT_INSET = 18;

type Drag = { side: "in" | "out"; startX: number; startUs: number; us: number; moved: boolean };

export function VideoFadeControls({ layer, width, height, pxPerSec, locked, fpsNum, fpsDen, onSelect }: {
  layer: LayerSummary;
  width: number;
  height: number;
  pxPerSec: number;
  locked: boolean;
  fpsNum: number;
  fpsDen: number;
  onSelect: (event: React.PointerEvent) => void;
}) {
  const { t } = useTranslation();
  const [drag, setDrag] = useState<Drag | null>(null);
  const params = layer.params;
  if ((params.kind !== "VideoClip" && params.kind !== "ImageOverlay") || width < MIN_WIDTH || height < MIN_HEIGHT) return null;
  const clipUs = layer.t_end_us - layer.t_start_us;
  const fadeIn = drag?.side === "in" ? drag.us : params.fade_in_us;
  const fadeOut = drag?.side === "out" ? drag.us : params.fade_out_us;
  const xOfUs = (us: number) => Math.min(width, (us / 1_000_000) * pxPerSec);
  const seconds = (us: number) => `${(us / 1_000_000).toFixed(1)}s`;
  const inX = Math.max(DOT_INSET, xOfUs(fadeIn));
  const outX = Math.min(width - DOT_INSET, width - xOfUs(fadeOut));

  const move = (event: React.PointerEvent) => {
    if (!drag) return;
    event.stopPropagation();
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < 2) return;
    const towards = drag.side === "in" ? dx : -dx;
    const other = drag.side === "in" ? params.fade_out_us : params.fade_in_us;
    setDrag({ ...drag, us: fadeFromDrag(drag.startUs + (towards / pxPerSec) * 1_000_000, clipUs, other, fpsNum, fpsDen), moved: true });
  };
  const release = (event: React.PointerEvent) => {
    if (!drag) return;
    event.stopPropagation();
    setDrag(null);
    const key = drag.side === "in" ? "fade_in_us" : "fade_out_us";
    if (drag.moved && drag.us !== params[key]) {
      void tryMutate(() => updateLayerParams(layer.id, { kind: params.kind, [key]: drag.us }), "Change fade");
    }
  };
  const swallow = (event: React.SyntheticEvent) => event.stopPropagation();

  return (
    <div className="audio-controls" data-testid="video-fade-controls" data-dragging={drag ? "true" : undefined} dir="ltr">
      <svg width={width} height={height} aria-hidden="true">
        {fadeIn > 0 && <polygon className="audio-fade" points={`0,0 ${xOfUs(fadeIn)},0 0,${height}`} />}
        {fadeOut > 0 && <polygon className="audio-fade" points={`${width},0 ${width - xOfUs(fadeOut)},0 ${width},${height}`} />}
        {fadeIn > 0 && <line className="audio-fade-edge" x1={0} y1={height} x2={xOfUs(fadeIn)} y2={1} />}
        {fadeOut > 0 && <line className="audio-fade-edge" x1={width} y1={height} x2={width - xOfUs(fadeOut)} y2={1} />}
      </svg>
      {!locked && (["in", "out"] as const).map((side) => {
        const us = side === "in" ? fadeIn : fadeOut;
        const label = t(side === "in" ? "timeline.video_fade_in" : "timeline.video_fade_out");
        return (
          <span
            key={side}
            role="slider"
            className="audio-fade-dot"
            data-testid={`video-fade-${side}-handle`}
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={10}
            aria-valuenow={us / 1_000_000}
            title={`${label} ${seconds(us)}`}
            style={{ left: side === "in" ? inX : outX }}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.stopPropagation();
              onSelect(event);
              event.currentTarget.setPointerCapture?.(event.pointerId);
              setDrag({ side, startX: event.clientX, startUs: us, us, moved: false });
            }}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={() => setDrag(null)}
            onClick={swallow}
            onDoubleClick={swallow}
          />
        );
      })}
      {drag && <span className="audio-readout">{seconds(drag.us)}</span>}
    </div>
  );
}
