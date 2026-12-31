// One line of a picture tool: its name, the slider, the number, and a diamond
// that keys it at the playhead. Double-clicking the name sets it back.

import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { effectParamDefault, effectParamSpecs } from "../../shared/effects/params";
import { AppIcon } from "@/components/AppIcon";
import { AppNumberField } from "../components/AppNumberField";
import { AppSlider } from "../components/AppSlider";
import { KeyframeIcon } from "../icons/editor";
import { setKeyframeFocus } from "../keyframe/focusStore";
import type { EffectEdit } from "./useEffectEdit";

export function AdjustRow({ edit, kind, param = "amount", label, layerId, canKey }: {
  edit: EffectEdit;
  kind: string;
  param?: string;
  label: string;
  layerId: string;
  /** The playhead is on the clip. */
  canKey: boolean;
}) {
  const { t } = useTranslation();
  const spec = effectParamSpecs(kind)![param]!;
  const [min, max] = spec.range;
  const step = spec.step ?? 1;
  const value = edit.value(param);
  const shown = Math.round(value / step) * step;
  const start = effectParamDefault(kind, param) ?? 0;
  const place = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  const key = edit.keyState(param);
  const writable = edit.writable(param);
  const keyName = t(key === "here" ? "adjust.key_remove" : "adjust.key_add");
  return (
    <div
      className="adjust-row"
      data-param={`${kind}.${param}`}
      onFocusCapture={() => { if (edit.effect) setKeyframeFocus(layerId, `effects[${edit.effect.id}].params[${param}]`); }}
    >
      <span
        className="adjust-row-label"
        title={t("adjust.double_click_reset", { label })}
        onDoubleClick={() => { if (writable && value !== start) void edit.commit({ [param]: start }); }}
      >
        {label}
      </span>
      {/* The filled part runs from rest, so what was changed shows at a glance. */}
      <div dir="ltr" className="adjust-row-slider" style={{ "--rest": place(start), "--at": place(shown) } as CSSProperties}>
        <AppSlider
          ariaLabel={label}
          min={min}
          max={max}
          step={step}
          value={shown}
          disabled={!writable}
          onValueChange={(v) => edit.preview({ [param]: v })}
          onValueCommitted={(v) => void edit.commit({ [param]: v })}
        />
      </div>
      <AppNumberField
        value={Number(shown.toFixed(2))}
        min={min}
        max={max}
        step={step}
        ariaLabel={label}
        disabled={!writable}
        onValueChange={(v) => { if (v !== shown) void edit.commit({ [param]: v }); }}
      />
      <button
        type="button"
        className="adjust-row-key"
        data-key={key}
        aria-pressed={key === "here"}
        aria-label={`${keyName}: ${label}`}
        title={keyName}
        disabled={!canKey}
        onClick={() => void edit.toggleKey(param)}
      >
        <AppIcon icon={KeyframeIcon} size="body" aria-hidden />
      </button>
    </div>
  );
}
