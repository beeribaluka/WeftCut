import { describe, expect, it, vi } from "vitest";
import { drawRtlLine, paragraphDirection } from "./bidi";

describe("text direction", () => {
  it("follows the first letter, past numbers and punctuation", () => {
    for (const hebrew of ["מבצע 50% הנחה!", "חדש: iPhone 17 Pro, רק היום", "(עד 3 יחידות) ב-₪199.90", "קפה טרי. מאפה חם. בוקר טוב!", "50% הנחה", "שָׁלוֹם"]) {
      expect(paragraphDirection(hebrew), hebrew).toBe("rtl");
    }
    for (const other of ["Sale today", "iPhone עכשיו", "中文", "123 !", ""]) expect(paragraphDirection(other), other).toBe("ltr");
  });

  it("draws the whole line at its left edge, right to left", () => {
    const seen: unknown[] = [];
    const context = {
      save: vi.fn(), restore: vi.fn(),
      fillText: (text: string, x: number, y: number) => seen.push([text, x, y, (context as any).direction, (context as any).textAlign, (context as any).letterSpacing]),
      strokeText: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    drawRtlLine(context, "שלום!", 4, 20, 2, 0, false);
    expect(seen).toEqual([["שלום!", 4, 20, "rtl", "left", "2px"]]);
    expect(context.restore).toHaveBeenCalled();
  });
});
