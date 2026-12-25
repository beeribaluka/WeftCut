import { describe, expect, it } from "vitest";
import { captionWordTimes, readCaptionTiming, retimeCaption, type CaptionTiming } from "./captionTiming";

const timing: CaptionTiming = {
  version: 1, text: "קפה טרי, מאפה חם", duration_us: 4_000_000, provenance: "exact",
  words: [
    { text: "קפה", start_us: 0, end_us: 800_000 },
    { text: "טרי,", start_us: 800_000, end_us: 1_800_000 },
    { text: "מאפה", start_us: 2_000_000, end_us: 3_000_000 },
    { text: "חם", start_us: 3_000_000, end_us: 4_000_000 },
  ],
};
const spans = (t: CaptionTiming | null) => captionWordTimes(t!, t!.text)!.map((w) => [w.word, w.start_us, w.end_us]);

describe("captionWordTimes", () => {
  it("places each word by its position in the caption", () => {
    expect(spans(timing)).toEqual([[0, 0, 800_000], [1, 800_000, 1_800_000], [2, 2_000_000, 3_000_000], [3, 3_000_000, 4_000_000]]);
  });

  it("shares one instant between words the engine gave together", () => {
    const bunched = { ...timing, words: timing.words.map((w, i) => (i < 2 ? { ...w, start_us: 660_000, end_us: 660_000 } : w)) };
    const out = spans(bunched);
    expect(out[0]![1]).toBe(660_000);
    expect(out[1]![1]).toBeGreaterThan(660_000 + 100_000);
    expect(out[1]![2]).toBe(2_000_000);
  });

  it("follows a moved head", () => {
    expect(spans({ ...timing, shift_us: 800_000 })[1]).toEqual([1, 0, 1_000_000]);
  });
});

describe("retimeCaption", () => {
  it("keeps every time when a word is only respelled", () => {
    const next = retimeCaption(timing, "קפה טרי, מאפה קר")!;
    expect(next.words.map((w) => w.start_us)).toEqual([0, 800_000, 2_000_000, 3_000_000]);
    expect(next.words.at(-1)).toMatchObject({ text: "קר", end_us: 4_000_000 });
    expect(next.provenance).toBe("interpolated_from_cue");
    expect(readCaptionTiming(next)).not.toBeNull();
  });

  it("splits a replaced word's time between the words that replace it", () => {
    const next = retimeCaption(timing, "קפה טרי, עוגה ומאפה חם")!;
    expect(next.words.map((w) => w.text)).toEqual(["קפה", "טרי,", "עוגה", "ומאפה", "חם"]);
    expect(next.words[2]!.start_us).toBe(2_000_000);
    expect(next.words[3]!.end_us).toBe(3_000_000);
    expect(readCaptionTiming(next)).not.toBeNull();
  });

  it("keeps punctuation edits exact", () => {
    expect(retimeCaption(timing, "קפה טרי! מאפה חם.")!.provenance).toBe("exact");
  });
});
