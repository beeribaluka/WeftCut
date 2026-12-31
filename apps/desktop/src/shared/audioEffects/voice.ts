// `audio.voice` — makes speech easier to follow: rumble out, a little of the
// steady noise down, the parts that carry consonants up, loud and quiet words
// brought closer together.

import type { AudioEffectDescriptor, StaticParams } from "./catalog";
import type { StageLabels } from "./graph";

export const VOICE: AudioEffectDescriptor = {
  kind: "audio.voice",
  version: 1,
  nameI18nKey: "effects.audio_voice.name",
  descI18nKey: "effects.audio_voice.desc",
  category: "audio",
  params: { strength: { default: 50, range: [0, 100], step: 1 } },
  isComplete: () => true,
  measurements: () => [],
  buildStage(params: StaticParams, labels: StageLabels): string {
    const k = params.strength! / 100;
    if (k <= 0) return `[${labels.in}]anull[${labels.out}]`;
    const ratio = 1 + 3 * k;
    return `[${labels.in}]${[
      "highpass=f=80",
      `afftdn=nr=${(1 + 11 * k).toFixed(2)}:nf=-45`,
      `equalizer=f=220:t=o:w=1.2:g=${(-3 * k).toFixed(2)}`,
      `equalizer=f=3200:t=o:w=1.6:g=${(5 * k).toFixed(2)}`,
      // The threshold and the make-up meet, so speech at a usual level keeps
      // its loudness and only the spread shrinks.
      `acompressor=threshold=0.08:ratio=${ratio.toFixed(2)}:attack=8:release=160:makeup=${(1 + 0.9 * k).toFixed(3)}:knee=4`,
    ].join(",")}[${labels.out}]`;
  },
};
