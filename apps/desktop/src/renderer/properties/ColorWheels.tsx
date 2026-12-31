// Three wheels, for the dark, middle and bright parts. The dot's direction is
// the tint and its distance how much; the line under it is that part's level.

import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { WHEELS, type Wheel } from "../../shared/effects/grading";
import { AppSlider } from "../components/AppSlider";
import type { AdjustProps } from "./AdjustPanel";
import { useEffectEdit, type EffectEdit } from "./useEffectEdit";

const round = (v: number) => Math.round(v * 100) / 100;

function WheelDisc({ edit, wheel }: { edit: EffectEdit; wheel: Wheel }) {
  const { t } = useTranslation();
  const disc = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const [px, py, level] = [`${wheel}_x`, `${wheel}_y`, `${wheel}_level`];
  const x = edit.value(px);
  const y = edit.value(py);
  const name = t(`adjust.wheel_${wheel}`);
  const writable = edit.writable(px) && edit.writable(py);
  const at = (event: React.PointerEvent) => {
    const box = disc.current!.getBoundingClientRect();
    let dx = ((event.clientX - box.left) / box.width) * 2 - 1;
    let dy = 1 - ((event.clientY - box.top) / box.height) * 2;
    const far = Math.hypot(dx, dy);
    if (far > 1) { dx /= far; dy /= far; }
    return { [px]: round(dx), [py]: round(dy) };
  };
  return (
    <div className="color-wheel">
      <span className="color-wheel-name">{name}</span>
      <div
        ref={disc}
        className="color-wheel-disc"
        data-testid={`color-wheel-${wheel}`}
        role="slider"
        tabIndex={writable ? 0 : -1}
        aria-label={name}
        aria-valuenow={Math.round(Math.hypot(x, y) * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        title={t("adjust.wheel_hint")}
        onPointerDown={(event) => {
          if (!writable || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          held.current = true;
          edit.preview(at(event));
        }}
        onPointerMove={(event) => { if (held.current) edit.preview(at(event)); }}
        onPointerUp={(event) => { if (held.current) { held.current = false; void edit.commit(at(event)); } }}
        onPointerCancel={() => { held.current = false; }}
        onDoubleClick={() => { if (writable) void edit.commit({ [px]: 0, [py]: 0 }); }}
        onKeyDown={(event) => {
          const by = ({ ArrowRight: [0.05, 0], ArrowLeft: [-0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] } as Record<string, [number, number]>)[event.key];
          if (!by || !writable) return;
          event.preventDefault();
          edit.nudge({ [px]: round(Math.min(1, Math.max(-1, x + by[0]))), [py]: round(Math.min(1, Math.max(-1, y + by[1]))) });
        }}
      >
        <span className="color-wheel-dot" style={{ left: `${50 + x * 50}%`, top: `${50 - y * 50}%` }} />
      </div>
      <AppSlider
        ariaLabel={`${name}, ${t("adjust.level")}`}
        min={-100}
        max={100}
        value={edit.value(level)}
        disabled={!edit.writable(level)}
        onValueChange={(v) => edit.preview({ [level]: v })}
        onValueCommitted={(v) => void edit.commit({ [level]: v })}
      />
    </div>
  );
}

export function ColorWheels({ layer, tInLayerUs, playheadInSpan, onMutated }: AdjustProps) {
  const edit = useEffectEdit(layer, "color_wheels", tInLayerUs, playheadInSpan, onMutated);
  return <div className="color-wheels" dir="ltr">{WHEELS.map((wheel) => <WheelDisc key={wheel} edit={edit} wheel={wheel} />)}</div>;
}
