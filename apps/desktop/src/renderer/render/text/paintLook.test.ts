import { describe, expect, it } from "vitest";
import { bendHeight, bendPoint, makeStage } from "./paintLook";

describe("a bent text", () => {
  it("arches with its ends below its middle, or smiles the other way", () => {
    const [left, middle, right] = [-200, 0, 200].map((x) => bendPoint(0.25, 400, x, 0));
    expect(left!.y).toBeCloseTo(right!.y);
    expect(left!.y).toBeGreaterThan(middle!.y);
    expect([left!.angle, right!.angle].map((a) => Math.round(a * 180 / Math.PI))).toEqual([-45, 45]);
    const smile = bendPoint(-0.25, 400, 200, 0);
    expect(smile.y).toBeLessThan(bendPoint(-0.25, 400, 0, 0).y);
    expect(smile.angle).toBeCloseTo(-right!.angle);
  });

  it("stays centered on the height it had", () => {
    for (const bend of [0.2, 0.5, -0.4]) {
      const ys = [bendPoint(bend, 400, 0, 0).y, bendPoint(bend, 400, 200, 0).y];
      expect(ys[0]! + ys[1]!).toBeCloseTo(0);
      expect(Math.abs(ys[0]! - ys[1]!)).toBeCloseTo(bendHeight(bend, 400));
    }
  });

  it("closes the circle at its end", () => {
    const a = bendPoint(1, 400, -200, 0), b = bendPoint(1, 400, 200, 0);
    expect(a.x).toBeCloseTo(b.x);
    expect(a.y).toBeCloseTo(b.y);
  });
});

describe("the parts of a text", () => {
  const frame = (dx: number) => ({ opacity: 1, dx, dy: 0, rotation: 0, scale: 1, blur: 0, visibleChars: null, visibleWords: null });
  const stage = (unit: "line" | "word" | "letter", count: number) => makeStage(
    { lines: ["אב גד", "הו"], parts: { unit, frames: Array.from({ length: count }, (_, i) => frame(i * 100)) } },
    { widths: [50, 20], width: 50, lineHeight: 60 }, "rtl",
    { x: 10, y: 40, line: 0, align: "center", fontSize: 50, letterSpacing: 0, boxTop: -40, boxHeight: 60 },
  );
  const piece = (word: number, letter: number) => ({ text: "", rtl: true, word, from: 0, left: 0, right: 0, letter });

  it("counts lines, words and letters over the whole text", () => {
    const moved = (unit: "line" | "word" | "letter", count: number) => {
      const s = stage(unit, count);
      s.at(1, 100);
      return s.place(piece(0, 1), 0, 100)!.x;
    };
    expect([moved("line", 2), moved("word", 3), moved("letter", 6)]).toEqual([100, 200, 500]);
  });

  it("knows where every line is from any one of them", () => {
    expect(stage("line", 2).lineAt(1)).toEqual({ x: 25, y: 100 });
  });
});
