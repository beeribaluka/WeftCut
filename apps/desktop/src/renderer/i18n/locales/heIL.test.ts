// The Hebrew catalog against the English one: the same placeholders in every
// string, Hebrew for a count of two, and a right-to-left document.
import i18next from "i18next";
import { expect, it } from "vitest";
import en from "./en-US";
import he from "./he-IL";
import i18n, { directionOf } from "..";

function strings(value: unknown, at: string, out: Map<string, string>): Map<string, string> {
  if (typeof value === "string") out.set(at, value);
  else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) strings(child, at ? `${at}.${key}` : key, out);
  }
  return out;
}

const marks = (text: string) => (text.match(/\{\{[^}]*\}\}|\$t\([^)]*\)|<\/?\w+>/g) ?? []).sort();

it("every he-IL string keeps the placeholders of its source", () => {
  const source = strings(en, "", new Map());
  const offenders = [...strings(he, "", new Map())]
    .filter(([key]) => source.has(key) && marks(source.get(key)!).join() !== marks(strings(he, "", new Map()).get(key)!).join())
    .map(([key]) => key);
  expect(offenders).toEqual([]);
});

it("a count of two reads in Hebrew, not in the English fallback", async () => {
  const instance = i18next.createInstance();
  await instance.init({ resources: { "en-US": { translation: en }, "he-IL": { translation: he } }, lng: "he-IL", fallbackLng: "en-US" });
  expect(instance.t("startup.time_minutes_ago", { count: 2 })).not.toMatch(/[a-z]{3}/i);
});

it("Hebrew turns the document right to left", async () => {
  expect([directionOf("he-IL"), directionOf("he"), directionOf("en-US"), directionOf("zh-CN")]).toEqual(["rtl", "rtl", "ltr", "ltr"]);
  await i18n.changeLanguage("he-IL");
  expect(i18n.t("clip_tools.reverse")).toBe("ניגון לאחור");
  await i18n.changeLanguage("en-US");
});
