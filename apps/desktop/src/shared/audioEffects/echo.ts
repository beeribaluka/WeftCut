// `audio.echo` — the sound again after a moment, fading each time.

import type { AudioEffectDescriptor, StaticParams } from "./catalog";
import { sameLength, type StageLabels } from "./graph";

export const ECHO: AudioEffectDescriptor = {
  kind: "audio.echo",
  version: 1,
  nameI18nKey: "effects.audio_echo.name",
  descI18nKey: "effects.audio_echo.desc",
  category: "audio",
  params: {
    amount: { default: 40, range: [0, 90], step: 1 },
    delay_ms: { default: 180, range: [20, 1500], step: 10 },
  },
  isComplete: () => true,
  measurements: () => [],
  buildStage(params: StaticParams, labels: StageLabels): string {
    const k = params.amount! / 100;
    if (k <= 0) return `[${labels.in}]anull[${labels.out}]`;
    const delays = [1, 2, 3].map((n) => (params.delay_ms! * n).toFixed(1)).join("|");
    const levels = [1, 2, 3].map((n) => (k ** n).toFixed(4)).join("|");
    return sameLength(labels, `aecho=1:1:${delays}:${levels}`);
  },
};
