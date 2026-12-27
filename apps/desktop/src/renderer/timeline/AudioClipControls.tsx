// What a sound clip offers right on the timeline: a level line to drag up and
// down, and a dot at each end to drag into a fade.

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { tryMutate } from "../errors/tryMutate";
import { updateLayerParams, updateParamTracksMulti, type LayerSummary } from "../ipc";
import { resolveAnimated } from "../render/animated";
import { keyTimeUs } from "../../shared/keyframe";
import { clampGain, fadeFromDrag, fractionOfGain, gainAtFraction } from "./audioLevel";

/** Narrower or shorter than this, a clip has no room to grab anything. */
const MIN_WIDTH = 28;
const MIN_HEIGHT = 16;
const PAD = 3;
/** Keeps the fade dots clear of the trim edges. */
const DOT_INSET = 10;

type Drag =
  | { kind: "gain"; startY: number; startDb: number; db: number; moved: boolean }
  | { kind: "in" | "out"; startX: number; startUs: number; us: number; moved: boolean };

export function AudioClipControls({ layer, width, height, pxPerSec, locked, fpsNum, fpsDen, onSelect }: {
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
  if (layer.params.kind !== "Audio" || width < MIN_WIDTH || height < MIN_HEIGHT) return null;
  const params = layer.params;
  const clipUs = layer.t_end_us - layer.t_start_us;
  const fadeIn = drag?.kind === "in" ? drag.us : params.fade_in_us;
  const fadeOut = drag?.kind === "out" ? drag.us : params.fade_out_us;
  const xOfUs = (us: number) => Math.min(width, (us / 1_000_000) * pxPerSec);
  const travel = height - PAD * 2;
  const yOf = (db: number) => PAD + (1 - fractionOfGain(db)) * travel;

  const track = params.gain_db;
  const keyed = track.mode === "Keyframed";
  const firstDb = resolveAnimated(track, 0, 0);
  const shift = drag?.kind === "gain" ? drag.db - drag.startDb : 0;
  /** The line's corners: flat for a set volume, through the keys otherwise. */
  const points = !keyed
    ? [[0, firstDb + shift], [width, firstDb + shift]]
    : [
        [0, firstDb + shift],
        ...track.value
          .map((k) => keyTimeUs(k))
          .filter((us) => us > 0 && us < clipUs)
          .map((us) => [xOfUs(us), resolveAnimated(track, us, 0) + shift]),
        [width, resolveAnimated(track, clipUs, 0) + shift],
      ];
  const line = points.map(([x, db]) => `${x},${yOf(db!)}`).join(" ");
  const shown = drag?.kind === "gain" ? drag.db : firstDb;
  const gainText = shown <= -59.9 ? t("timeline.volume_silent") : `${shown > 0 ? "+" : ""}${shown.toFixed(1)} dB`;

  const press = (next: Drag) => (event: React.PointerEvent<Element>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    onSelect(event);
    if (locked) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDrag(next);
  };
  const move = (event: React.PointerEvent) => {
    if (!drag) return;
    event.stopPropagation();
    if (drag.kind === "gain") {
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.abs(dy) < 2) return;
      const db = gainAtFraction(fractionOfGain(drag.startDb) - dy / travel);
      setDrag({ ...drag, db, moved: true });
      return;
    }
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < 2) return;
    const towards = drag.kind === "in" ? dx : -dx;
    const other = drag.kind === "in" ? params.fade_out_us : params.fade_in_us;
    setDrag({ ...drag, us: fadeFromDrag(drag.startUs + (towards / pxPerSec) * 1_000_000, clipUs, other, fpsNum, fpsDen), moved: true });
  };
  const commit = (what: string, work: () => Promise<unknown>) => void tryMutate(work, what);
  const release = (event: React.PointerEvent) => {
    if (!drag) return;
    event.stopPropagation();
    setDrag(null);
    if (!drag.moved) return;
    if (drag.kind === "gain") {
      const delta = drag.db - drag.startDb;
      if (delta === 0) return;
      // A keyed volume keeps its shape: every key moves by the same amount.
      if (track.mode === "Keyframed") {
        const moved = { ...track, value: track.value.map((k) => ({ ...k, value: clampGain(Math.round((k.value + delta) * 10) / 10) })) };
        commit("Change volume", () => updateParamTracksMulti([[layer.id, "gain_db", moved]]));
      } else {
        commit("Change volume", () => updateLayerParams(layer.id, { kind: "Audio", gain_db: drag.db }));
      }
      return;
    }
    const key = drag.kind === "in" ? "fade_in_us" : "fade_out_us";
    if (drag.us !== params[key]) commit("Change fade", () => updateLayerParams(layer.id, { kind: "Audio", [key]: drag.us }));
  };
  const handlers = { onPointerMove: move, onPointerUp: release, onPointerCancel: () => setDrag(null) };
  const swallow = (event: React.SyntheticEvent) => event.stopPropagation();
  const inX = Math.max(DOT_INSET, xOfUs(fadeIn));
  const outX = Math.min(width - DOT_INSET, width - xOfUs(fadeOut));
  const seconds = (us: number) => `${(us / 1_000_000).toFixed(1)}s`;

  return (
    <div className="audio-controls" data-testid="audio-controls" data-dragging={drag ? "true" : undefined} dir="ltr">
      <svg width={width} height={height} aria-hidden="true">
        {fadeIn > 0 && <polygon className="audio-fade" points={`0,0 ${xOfUs(fadeIn)},0 0,${height}`} />}
        {fadeOut > 0 && <polygon className="audio-fade" points={`${width},0 ${width - xOfUs(fadeOut)},0 ${width},${height}`} />}
        {fadeIn > 0 && <line className="audio-fade-edge" x1={0} y1={height} x2={xOfUs(fadeIn)} y2={1} />}
        {fadeOut > 0 && <line className="audio-fade-edge" x1={width} y1={height} x2={width - xOfUs(fadeOut)} y2={1} />}
        <polyline className="audio-level" points={line} />
        <polyline
          className="audio-level-grab"
          data-testid="volume-line"
          points={line}
          data-locked={locked || undefined}
          onPointerDown={(event) => press({ kind: "gain", startY: event.clientY, startDb: firstDb, db: firstDb, moved: false })(event)}
          {...handlers}
          onDoubleClick={(event) => {
            event.stopPropagation();
            if (!locked && !keyed) commit("Reset volume", () => updateLayerParams(layer.id, { kind: "Audio", gain_db: 0 }));
          }}
          onClick={swallow}
        >
          <title>{t("timeline.volume_line", { volume: gainText })}</title>
        </polyline>
      </svg>
      {!locked && (["in", "out"] as const).map((side) => (
        <span
          key={side}
          role="slider"
          className="audio-fade-dot"
          data-testid={`fade-${side}-handle`}
          aria-label={t(side === "in" ? "property_panel.fade_in_duration" : "property_panel.fade_out_duration")}
          aria-valuemin={0}
          aria-valuemax={10}
          aria-valuenow={(side === "in" ? fadeIn : fadeOut) / 1_000_000}
          title={`${t(side === "in" ? "property_panel.fade_in_duration" : "property_panel.fade_out_duration")} ${seconds(side === "in" ? fadeIn : fadeOut)}`}
          style={{ left: side === "in" ? inX : outX }}
          onPointerDown={(event) => press({ kind: side, startX: event.clientX, startUs: side === "in" ? fadeIn : fadeOut, us: side === "in" ? fadeIn : fadeOut, moved: false })(event)}
          {...handlers}
          onClick={swallow}
          onDoubleClick={swallow}
        />
      ))}
      {drag && (
        <span className="audio-readout">
          {drag.kind === "gain" ? gainText : seconds(drag.us)}
        </span>
      )}
    </div>
  );
}
