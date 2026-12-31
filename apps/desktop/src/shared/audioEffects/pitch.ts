// `audio.pitch` — higher or lower without changing speed: the sound is played
// at another rate and then stretched back to its length.

import type { AudioEffectDescriptor, StaticParams } from "./catalog";
import { CONFORM_SAMPLE_RATE } from "./conform";
import { sameLength, type StageLabels } from "./graph";

export const PITCH: AudioEffectDescriptor = {
  kind: "audio.pitch",
  version: 1,
  nameI18nKey: "effects.audio_pitch.name",
  descI18nKey: "effects.audio_pitch.desc",
  category: "audio",
  params: { semitones: { default: 0, range: [-12, 12], step: 0.5 } },
  isComplete: () => true,
  measurements: () => [],
  buildStage(params: StaticParams, labels: StageLabels): string {
    const semitones = params.semitones!;
    if (semitones === 0) return `[${labels.in}]anull[${labels.out}]`;
    const rate = 2 ** (semitones / 12);
    return sameLength(labels, [
      `asetrate=${Math.round(CONFORM_SAMPLE_RATE * rate)}`,
      `aresample=${CONFORM_SAMPLE_RATE}`,
      `atempo=${(1 / rate).toFixed(6)}`,
    ].join(","));
  },
};
