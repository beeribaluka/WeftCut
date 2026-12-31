// What a clip carries that its picture does not show: a changed speed, playing
// backward, effects, keyframes, being turned off. Small marks beside its name.

import { useMemo, type ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { EyeOff, type LucideProps } from "lucide-react";
import { AppIcon } from "@/components/AppIcon";
import { EffectsIcon, KeyframeIcon, ReverseIcon } from "../icons/editor";
import { keyframedParams } from "../keyframe/channels";
import { layerRateNumber } from "../layerTiming";
import type { LayerSummary } from "../ipc";

export function clipLength(us: number): string {
  const seconds = us / 1_000_000;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function ClipBadges({ layer }: { layer: LayerSummary }) {
  const { t } = useTranslation();
  const animated = useMemo(() => keyframedParams([layer]).length > 0, [layer]);
  const rate = layerRateNumber(layer.params);
  const effects = layer.effects.filter((effect) => effect.enabled).length;
  const marks: [string, ComponentType<LucideProps>, string][] = [];
  if (!layer.enabled) marks.push(["disabled", EyeOff, t("timeline.badge_disabled")]);
  if (layer.reversed) marks.push(["reversed", ReverseIcon, t("timeline.badge_reversed")]);
  if (effects > 0) marks.push(["effects", EffectsIcon, t("timeline.badge_effects", { count: effects })]);
  if (animated) marks.push(["keyframes", KeyframeIcon, t("timeline.badge_keyframes")]);
  return (
    <>
      {Math.abs(rate - 1) > 0.0005 && (
        <span className="clip-badge clip-badge--speed" data-badge="speed" dir="ltr" title={t("timeline.badge_speed", { rate: Number(rate.toFixed(2)) })}>
          {Number(rate.toFixed(2))}×
        </span>
      )}
      {marks.map(([id, icon, title]) => (
        <span key={id} className="clip-badge" data-badge={id} title={title} role="img" aria-label={title}>
          <AppIcon icon={icon} size="micro" aria-hidden />
        </span>
      ))}
    </>
  );
}
