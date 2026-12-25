// Right-to-left text in Pixi's canvas text. A canvas reorders Hebrew and Arabic
// by itself, but lays the line out left to right unless told otherwise, which
// puts the final punctuation and embedded numbers on the wrong side. The
// direction is that of the whole text's first strong letter, so every wrapped
// line agrees, and it is set where Pixi draws each line: preview, export and
// the export worker share that one place.
import { CanvasTextGenerator, type TextStyle } from "pixi.js";

export type TextDirection = "rtl" | "ltr";

const STRONG_RTL = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u;
const STRONG = /\p{L}/u;

/** The direction of the first letter in `text`; left to right without one. */
export function paragraphDirection(text: string): TextDirection {
  for (const char of text) {
    if (STRONG.test(char)) return STRONG_RTL.test(char) ? "rtl" : "ltr";
  }
  return "ltr";
}

const DIRECTION = Symbol("textDirection");
type Directed = TextStyle & { [DIRECTION]?: TextDirection };

export function setStyleDirection(style: TextStyle, direction: TextDirection): TextStyle {
  (style as Directed)[DIRECTION] = direction;
  return style;
}

type DrawLine = (
  text: string, style: Directed, target: { context: CanvasRenderingContext2D },
  x: number, y: number, isStroke?: boolean, wordSpacing?: number,
) => void;

/** Draw one line right to left, whole: letter by letter would undo the reordering. */
export function drawRtlLine(
  context: CanvasRenderingContext2D, text: string, x: number, y: number,
  letterSpacing: number, wordSpacing: number, isStroke: boolean,
): void {
  context.save();
  context.direction = "rtl";
  // `x` is the line's left edge; "start" would read it as the right one.
  context.textAlign = "left";
  context.letterSpacing = `${letterSpacing}px`;
  context.wordSpacing = `${wordSpacing}px`;
  if (isStroke) context.strokeText(text, x, y);
  else context.fillText(text, x, y);
  context.restore();
}

let installed = false;

export function installBidiText(): void {
  if (installed) return;
  const generator = CanvasTextGenerator as unknown as { _drawLetterSpacing?: DrawLine } | undefined;
  const original = generator?._drawLetterSpacing;
  if (!generator || !original) return;
  installed = true;
  generator._drawLetterSpacing = function (this: unknown, text, style, target, x, y, isStroke = false, wordSpacing = 0) {
    if ((style[DIRECTION] ?? paragraphDirection(text)) !== "rtl") {
      original.call(this, text, style, target, x, y, isStroke, wordSpacing);
      return;
    }
    drawRtlLine(target.context, text, x, y, style.letterSpacing, wordSpacing, isStroke);
  };
}
