// Right-to-left text in Pixi's canvas text. A canvas reorders Hebrew and Arabic
// by itself, but lays the line out left to right unless told otherwise, which
// puts the final punctuation and embedded numbers on the wrong side. The
// direction is that of the whole text's first strong letter, so every wrapped
// line agrees, and it is set where Pixi draws each line: preview, export and
// the export worker share that one place.
import { CanvasTextGenerator, CanvasTextMetrics, type TextStyle } from "pixi.js";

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
  /** The text's wrapped lines, as Pixi will draw them. */
  lines: string[];
  /** Blur radius, local px. */
  blur?: number;
  /** CSS colour of a box behind every line. */
  background?: string;
  /** Draw word by word, each in its own place. */
  words?: {
    /** How many words show; absent = all. */
    shown?: number;
    /** The word being spoken, counted across the lines. */
    active?: number;
    /** CSS colours of the spoken word and of the box behind it. */
    color?: string;
    box?: string;
    /** How much the spoken word grows. */
    scale?: number;
  };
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

/** Where in the drawing Pixi is. It draws the lines in order, each as a stroke
 *  and then a fill, once for the shadow and once more for the text. */
function drawStep(style: Directed, effects: Effects, text: string, isStroke: boolean): { line: number; first: boolean; shadow: boolean } {
  const { lines } = effects;
  const perLine = (style._stroke?.width ? 1 : 0) + (style._fill !== undefined ? 1 : 0) || 1;
  const perPass = perLine * lines.length;
  let line = Math.floor(effects.calls / perLine) % lines.length;
  if (lines[line] !== text) {
    line = Math.max(0, lines.indexOf(text));
    effects.calls = line * perLine + (isStroke ? 0 : perLine - 1);
  }
  const step = {
    line,
    first: effects.calls % perLine === 0,
    shadow: !!style.dropShadow && effects.calls % (2 * perPass) < perPass,
  };
  effects.calls++;
  return step;
}

/** The top and height of the line whose baseline is `y`; lines meet exactly. */
function lineBox(context: CanvasRenderingContext2D, style: Directed, y: number): { top: number; height: number } {
  const font = CanvasTextMetrics.measureFont(context.font);
  const height = style.lineHeight || font.fontSize;
  return { top: y - font.ascent - Math.max(0, (height - font.fontSize) / 2), height };
}

/** Room a box needs beside the glyphs, as a share of the font size. */
export const BOX_PAD_EM = 0.25;

function fillBox(context: CanvasRenderingContext2D, colour: string, x: number, top: number, width: number, height: number): void {
  context.save();
  context.fillStyle = colour;
  context.fillRect(x, top, width, height);
  context.restore();
}

export interface WordPaint {
  shows(word: number): boolean;
  /** A fill colour for this word alone. */
  colour?(word: number): string | undefined;
  /** A box behind this word, painted before any glyph of the line. */
  box?: { word: number; colour: string; top: number; height: number; pad: number };
  /** A word drawn larger about its own middle; `rise` is from the baseline to
   *  that middle. */
  pop?: { word: number; scale: number; rise: number };
}

/** Draw the words of one line each in its own place. */
export function drawWordLine(
  context: CanvasRenderingContext2D, line: string, base: TextDirection, x: number, y: number,
  letterSpacing: number, isStroke: boolean, paint: WordPaint,
): void {
  context.save();
  context.textAlign = "left";
  context.letterSpacing = `${letterSpacing}px`;
  context.wordSpacing = "0px";
  let at = x;
  const placed = linePieces(line, base).map((piece) => {
    context.direction = piece.rtl ? "rtl" : "ltr";
    const left = at;
    at += context.measureText(piece.text).width;
    return { ...piece, left, right: at };
  });
  const box = paint.box;
  if (box) {
    // A word's punctuation can sit apart from it in a mixed line; box the
    // longest piece, the word itself.
    const own = placed.filter((p) => p.word === box.word).sort((a, b) => b.right - b.left - (a.right - a.left))[0];
    if (own) fillBox(context, box.colour, own.left - box.pad, box.top, own.right - own.left + 2 * box.pad, box.height);
  }
  // A grown word is drawn last, over its neighbours.
  const order = paint.pop ? [...placed].sort((a, b) => Number(a.word === paint.pop!.word) - Number(b.word === paint.pop!.word)) : placed;
  for (const piece of order) {
    if (piece.word === null || !paint.shows(piece.word)) continue;
    context.direction = piece.rtl ? "rtl" : "ltr";
    const pop = paint.pop?.word === piece.word ? paint.pop : null;
    if (pop) {
      const cx = (piece.left + piece.right) / 2, cy = y - pop.rise;
      context.save();
      context.translate(cx, cy);
      context.scale(pop.scale, pop.scale);
      context.translate(-cx, -cy);
    }
    if (isStroke) {
      context.strokeText(piece.text, piece.left, y);
    } else {
      const colour = paint.colour?.(piece.word);
      const usual = context.fillStyle;
      if (colour) context.fillStyle = colour;
      context.fillText(piece.text, piece.left, y);
      if (colour) context.fillStyle = usual;
    }
    if (pop) context.restore();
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
    const step = effects && (effects.words || effects.background) ? drawStep(style, effects, text, isStroke) : null;
    if (step && effects?.background && step.first && !step.shadow && text.trim()) {
      context.letterSpacing = `${style.letterSpacing}px`;
      const pad = BOX_PAD_EM * style.fontSize;
      const { top, height } = lineBox(context, style, y);
      fillBox(context, effects.background, x - pad, top, context.measureText(text).width + 2 * pad, height);
    }
    if (step && effects?.words) {
      const { shown = Infinity, active, color, box, scale } = effects.words;
      let before = 0;
      for (let i = 0; i < step.line; i++) before += wordCount(effects.lines[i]!);
      const paint: WordPaint = { shows: (word) => before + word < shown };
      if (color && !step.shadow) paint.colour = (word) => (before + word === active ? color : undefined);
      const local = active === undefined ? -1 : active - before;
      if (box && step.first && !step.shadow && local >= 0 && local < wordCount(text) && local + before < shown) {
        paint.box = { word: local, colour: box, pad: 0.12 * style.fontSize, ...lineBox(context, style, y) };
      }
      if (scale && local >= 0 && local < wordCount(text) && local + before < shown) {
        paint.pop = { word: local, scale, rise: 0.35 * style.fontSize };
      }
      drawWordLine(context, text, base, x, y, style.letterSpacing, isStroke, paint);
    } else if (base === "rtl") {
      drawRtlLine(context, text, x, y, style.letterSpacing, wordSpacing, isStroke);
    } else {
      original.call(this, text, style, target, x, y, isStroke, wordSpacing);
    }
    if (effects?.blur) context.restore();
  };
}
