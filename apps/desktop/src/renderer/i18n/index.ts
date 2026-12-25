import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";

import enUS from "./locales/en-US";
import zhCN from "./locales/zh-CN";
import heIL from "./locales/he-IL";

export const SUPPORTED_LOCALES = ["en-US", "he-IL", "zh-CN"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

/// Autonyms (each language's name in itself). Combined with a globe
/// icon in the locale toggle, this gives the universally-recognized
/// "language picker" affordance (Wikipedia / Google convention) and
/// keeps the label readable across switches — a Chinese-only user
/// sees "中文" on first launch, not the cryptic "中".
export const LOCALE_LABELS: Record<Locale, string> = {
  "en-US": "English",
  "he-IL": "עברית",
  "zh-CN": "中文",
};

// Register the same payload under the bare language code as well as the
// region-tagged code. `LanguageDetector` may surface `"en"` or `"zh"` from
// `navigator.language` depending on the OS / browser; without these aliases
// `t(...)` falls back to the literal key name. Cheap belt + suspenders.
const resources = {
  "en-US": { translation: enUS },
  en: { translation: enUS },
  "zh-CN": { translation: zhCN },
  zh: { translation: zhCN },
  "he-IL": { translation: heIL },
  he: { translation: heIL },
};

/** Which way the interface reads in `language`. */
export function directionOf(language: string): "rtl" | "ltr" {
  return language === "he" || language.startsWith("he-") ? "rtl" : "ltr";
}

// The document follows the language: screen readers pronounce it, and the
// layout (styles/rtl.css) mirrors for Hebrew. Registered before `init`, so the
// first language is covered too.
i18n.on("languageChanged", (language) => {
  if (typeof document === "undefined") return;
  document.documentElement.lang = language;
  document.documentElement.dir = directionOf(language);
});

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en-US",
    supportedLngs: ["en-US", "en", "he-IL", "he", "zh-CN", "zh"],
    nonExplicitSupportedLngs: true,
    load: "currentOnly",
    detection: {
      // The detector only DETECTS the OS default for a genuine first launch
      // (navigator → <html lang>); `caches: []` stops it writing anywhere, so it
      // cannot fight the persisted value (see settings/appSettingsStore.ts).
      order: ["navigator", "htmlTag"],
      caches: [],
    },
    interpolation: {
      escapeValue: false, // React already escapes
    },
    react: {
      // We bundle resources synchronously, so suspense isn't needed and only
      // causes flashes-of-blank-UI without an outer <Suspense> boundary.
      useSuspense: false,
    },
    returnNull: false,
    // Flip to true while debugging missing-key issues — i18next then logs each
    // lookup to the browser console, which makes it obvious when a locale or
    // namespace isn't loading.
    debug: false,
  });

export default i18n;
