import { describe, expect, it } from "vitest";
import { graphemes, letterCount, lettersOf, placePieces } from "./letters";

// Every code point one wide, marks none.
const measure = (text: string) => graphemes(text).length;

describe("letters", () => {
  it("keeps vowel points with their letter", () => {
    expect(lettersOf("בּוֹקֶר")).toEqual(["בּ", "וֹ", "קֶ", "ר"]);
  });

  it("does not cut a script whose letters join", () => {
    expect(lettersOf("مرحبا")).toEqual(["مرحبا"]);
    expect(letterCount("שלום مرحبا hi")).toBe(4 + 1 + 2);
  });

  it("puts Hebrew letters from the right, counted as they are read", () => {
    const pieces = placePieces("אב גד", "rtl", true, measure).filter((p) => p.letter !== null);
    expect(pieces.sort((a, b) => a.letter! - b.letter!).map((p) => [p.text, p.left, p.letter])).toEqual([
      ["א", 4, 0], ["ב", 3, 1], ["ג", 1, 2], ["ד", 0, 3],
    ]);
  });

  it("puts a Latin word inside Hebrew from the left", () => {
    const pieces = placePieces("אב ok", "rtl", true, measure).filter((p) => p.letter !== null);
    expect(pieces.sort((a, b) => a.letter! - b.letter!).map((p) => [p.text, p.left])).toEqual([["א", 4], ["ב", 3], ["o", 0], ["k", 1]]);
  });

  it("covers the line exactly, split or not", () => {
    for (const split of [false, true]) {
      const pieces = placePieces("מבצע 50% (עד 3) Pro!", "rtl", split, measure).sort((a, b) => a.left - b.left);
      expect(pieces[0]!.left).toBe(0);
      pieces.slice(1).forEach((p, i) => expect(p.left).toBe(pieces[i]!.right));
      expect(pieces.at(-1)!.right).toBe(20);
    }
  });
});
