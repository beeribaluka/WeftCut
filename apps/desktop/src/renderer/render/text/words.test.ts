import { describe, expect, it } from "vitest";
import { linePieces } from "./words";

const visual = (line: string, base: "rtl" | "ltr") =>
  linePieces(line, base).filter((p) => p.word !== null).map((p) => `${p.text}:${p.word}`);

describe("linePieces", () => {
  it("lays Hebrew words out from the right", () => {
    expect(visual("קפה טרי חם", "rtl")).toEqual(["חם:2", "טרי:1", "קפה:0"]);
  });

  it("keeps an English phrase left to right and its comma on the Hebrew side", () => {
    expect(visual("חדש: iPhone 17 Pro, רק", "rtl")).toEqual(["רק:4", ",:3", "iPhone:1", "17:2", "Pro:3", "חדש::0"]);
  });

  it("keeps numbers and signs attached to their Hebrew word", () => {
    expect(visual("מבצע 50% הנחה!", "rtl")).toEqual(["הנחה!:2", "50%:1", "מבצע:0"]);
  });

  it("keeps nikud with its letter and every character in some piece", () => {
    const line = "בּוֹקֶר (עד 3) ב-₪199.90";
    const pieces = linePieces(line, "rtl");
    expect(pieces.map((p) => p.text.length).reduce((a, b) => a + b, 0)).toBe(line.length);
    expect(pieces.at(-1)!.text).toBe("בּוֹקֶר");
  });

  it("reads an English line left to right", () => {
    expect(visual("fresh hot coffee", "ltr")).toEqual(["fresh:0", "hot:1", "coffee:2"]);
  });
});
