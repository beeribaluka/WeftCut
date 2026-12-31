// `audio.tone` — bass, middle and treble, and where the sound is cut off at
// each end. The ready settings are only starting points for these numbers.

import type { AudioEffectDescriptor, StaticParams } from "./catalog";
import type { StageLabels } from "./graph";

/// The ends at which a cut does nothing.
const LOW_OPEN = 20;
const HIGH_OPEN = 20_000;

export const TONE_PRESETS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  flat: {},
  clear_speech: { low_cut: 90, bass: -2, middle: 3, treble: 4 },
  warm: { bass: 5, middle: 1, treble: -3 },
  bright: { bass: -1, treble: 6 },
  deep_bass: { bass: 9, middle: -1 },
  phone: { low_cut: 350, high_cut: 3200, middle: 6 },
  next_room: { high_cut: 1000, bass: 3 },
};

export const TONE: AudioEffectDescriptor = {
  kind: "audio.tone",
  version: 1,
  nameI18nKey: "effects.audio_tone.name",
  descI18nKey: "effects.audio_tone.desc",
  category: "audio",
  params: {
    bass: { default: 0, range: [-20, 20], step: 0.5, unit: "dB" },
    middle: { default: 0, range: [-20, 20], step: 0.5, unit: "dB" },
    treble: { default: 0, range: [-20, 20], step: 0.5, unit: "dB" },
    low_cut: { default: LOW_OPEN, range: [LOW_OPEN, 1000], step: 10 },
    high_cut: { default: HIGH_OPEN, range: [500, HIGH_OPEN], step: 100 },
  },
  isComplete: () => true,
  measurements: () => [],
  buildStage(params: StaticParams, labels: StageLabels): string {
    const n = (key: string) => params[key]!;
    const low = n("low_cut") > LOW_OPEN ? [`highpass=f=${n("low_cut").toFixed(1)}`, `highpass=f=${n("low_cut").toFixed(1)}`] : [];
    const high = n("high_cut") < HIGH_OPEN ? [`lowpass=f=${n("high_cut").toFixed(1)}`, `lowpass=f=${n("high_cut").toFixed(1)}`] : [];
    return `[${labels.in}]${[
      ...low, ...high,
      `bass=g=${n("bass").toFixed(2)}:f=120`,
      `equalizer=f=1400:t=o:w=2:g=${n("middle").toFixed(2)}`,
      `treble=g=${n("treble").toFixed(2)}:f=5000`,
    ].join(",")}[${labels.out}]`;
  },
};
