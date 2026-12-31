// `audio.channels` — which side of a stereo recording is heard: a microphone
// recorded on one side only is the usual reason.

import type { AudioEffectDescriptor, StaticParams } from "./catalog";
import type { BakeCtx, StageLabels } from "./graph";

/// `mode` by number, in the order the picker lists them.
export const CHANNEL_MODES = ["both", "left", "right", "mixed", "swapped"] as const;
const MATRIX = ["", "c0=c0|c1=c0", "c0=c1|c1=c1", "c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1", "c0=c1|c1=c0"];

export const CHANNELS: AudioEffectDescriptor = {
  kind: "audio.channels",
  version: 1,
  nameI18nKey: "effects.audio_channels.name",
  descI18nKey: "effects.audio_channels.desc",
  category: "audio",
  params: { mode: { default: 0, range: [0, CHANNEL_MODES.length - 1], step: 1 } },
  isComplete: () => true,
  measurements: () => [],
  buildStage(params: StaticParams, labels: StageLabels, ctx: BakeCtx): string {
    const matrix = MATRIX[Math.round(params.mode!)];
    // One channel has no sides to choose between.
    return `[${labels.in}]${matrix && ctx.channels === 2 ? `pan=stereo|${matrix}` : "anull"}[${labels.out}]`;
  },
};
