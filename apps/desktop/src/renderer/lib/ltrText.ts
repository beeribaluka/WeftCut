/** Keeps a left-to-right run such as "1920×1080" or "60 fps" in its order
 *  inside a right-to-left label, where the bidi algorithm would swap the two
 *  numbers. A no-op in a left-to-right interface. */
export function ltrText(text: string): string {
  return typeof document !== "undefined" && document.documentElement.dir === "rtl" ? `\u2066${text}\u2069` : text;
}
