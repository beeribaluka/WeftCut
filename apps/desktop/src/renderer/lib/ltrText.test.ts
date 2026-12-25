// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { ltrText } from "./ltrText";

afterEach(() => { document.documentElement.dir = ""; });

describe("ltrText", () => {
  it("isolates only in a right-to-left interface", () => {
    expect(ltrText("1920×1080")).toBe("1920×1080");
    document.documentElement.dir = "rtl";
    expect(ltrText("1920×1080")).toBe("\u2066" + "1920×1080" + "\u2069");
  });
});
