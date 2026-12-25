// Right-to-left text in Pixi's canvas text. A canvas reorders Hebrew and Arabic
// by itself, but lays the line out left to right unless told otherwise, which
// puts the final punctuation and embedded numbers on the wrong side. The
// direction is that of the whole text's first strong letter, so every wrapped
// line agrees, and it is set where Pixi draws each line: preview, export and
// the export worker share that one place.
import { CanvasTextGenerator, type TextStyle } from "pixi.js";

import { linePieces } from "./words";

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

/** What a text animation or a caption asks of the lines as they are drawn. */
export interface TextEffects {
  /** Blur radius, local px. */
  blur?: number;
  /** Draw word by word: the text's wrapped lines, and how many words show. */
  words?: { lines: string[]; shown: number };
}

const DIRECTION = Symbol("textDirection");
const EFFECTS = Symbol("textEffects");
type Effects = TextEffects & { calls: number };
type Directed = TextStyle & { [DIRECTION]?: TextDirection; [EFFECTS]?: Effects };

export function setStyleEffects(style: TextStyle, effects: TextEffects): TextStyle {
  (style as Directed)[EFFECTS] = { ...effects, calls: 0 };
  return style;
}

const wordCount = (line: string) => line.split(/\s+/).filter(Boolean).length;

/** Which wrapped line Pixi is drawing. It draws them in order, each as a stroke
 *  and then a fill, once for the shadow and once more for the text. */
function lineIndex(style: Directed, effects: Effects, lines: string[], text: string, isStroke: boolean): number {
  const perLine = (style._stroke?.width ? 1 : 0) + (style._fill !== undefined ? 1 : 0) || 1;
  let index = Math.floor(effects.calls / perLine) % lines.length;
  if (lines[index] !== text) {
    index = Math.max(0, lines.indexOf(text));
    effects.calls = index * perLine + (isStroke ? 0 : perLine - 1);
  }
  effects.calls++;
  return index;
}

/** Draw the words of one line each in its own place; `shows` picks them. */
export function drawWordLine(
  context: CanvasRenderingContext2D, line: string, base: TextDirection, x: number, y: number,
  letterSpacing: number, isStroke: boolean, shows: (word: number) => boolean,
): void {
  context.save();
  context.textAlign = "left";
  context.letterSpacing = `${letterSpacing}px`;
  context.wordSpacing = "0px";
  let at = x;
  for (const piece of linePieces(line, base)) {
    context.direction = piece.rtl ? "rtl" : "ltr";
    if (piece.word !== null && shows(piece.word)) {
      if (isStroke) context.strokeText(piece.text, at, y);
      else context.fillText(piece.text, at, y);
    }
    at += context.measureText(piece.text).width;
  }
  context.restore();
}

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
    const context = target.context;
    const base = style[DIRECTION] ?? paragraphDirection(text);
    const effects = style[EFFECTS];
    if (effects?.blur) {
      context.save();
      context.filter = `blur(${effects.blur}px)`;
    }
    if (effects?.words) {
      const { lines, shown } = effects.words;
      const line = lineIndex(style, effects, lines, text, isStroke);
      let before = 0;
      for (let i = 0; i < line; i++) before += wordCount(lines[i]!);
      drawWordLine(context, text, base, x, y, style.letterSpacing, isStroke, (word) => before + word < shown);
    } else if (base === "rtl") {
      drawRtlLine(context, text, x, y, style.letterSpacing, wordSpacing, isStroke);
    } else {
      original.call(this, text, style, target, x, y, isStroke, wordSpacing);
    }
    if (effects?.blur) context.restore();
  };
}
