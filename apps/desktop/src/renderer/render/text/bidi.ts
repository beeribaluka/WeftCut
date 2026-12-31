// Right-to-left text in Pixi's canvas text. A canvas reorders Hebrew and Arabic
// by itself, but lays the line out left to right unless told otherwise, which
// puts the final punctuation and embedded numbers on the wrong side. The
// direction is that of the whole text's first strong letter, so every wrapped
// line agrees, and it is set where Pixi draws each line: preview, export and
// the export worker share that one place.
import { CanvasTextGenerator, CanvasTextMetrics, type TextStyle } from "pixi.js";

import { drawPieces, fillBox, type WordPaint } from "./paintLine";
import { makeStage, paintUnderText, type LineStage } from "./paintLook";
import type { TextLook } from "./textLook";
import type { TextUnit } from "../../../shared/effects/textLook";
import type { TextAnimationFrame } from "../../../shared/textAnimation";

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
    /** The word a second colour is filling and how much of it is; the ones
     *  before it are full. */
    fill?: { word: number; share: number; color: string };
  };
  look?: TextLook;
  /** How each line, word or letter stands at this moment, in reading order. */
  parts?: { unit: TextUnit; frames: TextAnimationFrame[] };
  /** The laid-out block, which a look or parts are placed against. */
  block?: { widths: number[]; width: number; lineHeight: number };
}

const DIRECTION = Symbol("textDirection");
const EFFECTS = Symbol("textEffects");
type Effects = TextEffects & { calls: number; stage?: LineStage };
type Directed = TextStyle & { [DIRECTION]?: TextDirection; [EFFECTS]?: Effects };

export function setStyleEffects(style: TextStyle, effects: TextEffects): TextStyle {
  (style as Directed)[EFFECTS] = { ...effects, calls: 0 };
  return style;
}

const wordCount = (line: string) => line.split(/\s+/).filter(Boolean).length;

/** Where in the drawing Pixi is. It draws the lines in order, each as a stroke
 *  and then a fill, once for the shadow and once more for the text. */
function drawStep(style: Directed, effects: Effects, text: string, isStroke: boolean): { line: number; first: boolean; shadow: boolean; opening: boolean } {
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
    opening: effects.calls % (style.dropShadow ? 2 * perPass : perPass) === 0,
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
    const step = effects && (effects.words || effects.background || effects.look || effects.parts) ? drawStep(style, effects, text, isStroke) : null;
    if (step && effects?.background && step.first && !step.shadow && text.trim()) {
      context.letterSpacing = `${style.letterSpacing}px`;
      const pad = BOX_PAD_EM * style.fontSize;
      const { top, height } = lineBox(context, style, y);
      fillBox(context, effects.background, x - pad, top, context.measureText(text).width + 2 * pad, height);
    }
    if (step && effects?.block && step.opening) {
      const own = context.canvas.height;
      // Pixi draws the shadow's letters this far above the canvas.
      const lifted = step.shadow ? Math.ceil(Math.max(1, own) + style.padding * 2) : 0;
      const { top, height } = lineBox(context, style, 0);
      effects.stage = makeStage(effects, effects.block, base, {
        x, y: y + lifted, line: step.line, align: style.align, fontSize: style.fontSize, letterSpacing: style.letterSpacing, boxTop: top, boxHeight: height,
      });
      paintUnderText(context, effects.stage, effects, !!style._stroke?.width);
    }
    if (step && effects?.stage) effects.stage.at(step.line, y);
    if (step && (effects?.words || effects?.stage)) {
      const { shown = Infinity, active, color, box, scale, fill } = effects.words ?? {};
      let before = 0;
      for (let i = 0; i < step.line; i++) before += wordCount(effects.lines[i]!);
      const paint: WordPaint = { shows: (word) => before + word < shown };
      if (color && !step.shadow) paint.colour = (word) => (before + word === active ? color : undefined);
      if (fill && !step.shadow) paint.fill = { colour: fill.color, share: (word) => (before + word < fill.word ? 1 : before + word === fill.word ? fill.share : 0) };
      const local = active === undefined ? -1 : active - before;
      if (box && step.first && !step.shadow && local >= 0 && local < wordCount(text) && local + before < shown) {
        paint.box = { word: local, colour: box, pad: 0.12 * style.fontSize, ...lineBox(context, style, y) };
      }
      if (scale && local >= 0 && local < wordCount(text) && local + before < shown) {
        paint.pop = { word: local, scale, rise: 0.35 * style.fontSize };
      }
      if (effects.stage) {
        paint.split = effects.stage.split;
        paint.place = effects.stage.place;
      }
      drawPieces(context, text, base, x, y, style.letterSpacing, isStroke, paint);
    } else if (base === "rtl") {
      drawRtlLine(context, text, x, y, style.letterSpacing, wordSpacing, isStroke);
    } else {
      original.call(this, text, style, target, x, y, isStroke, wordSpacing);
    }
    if (effects?.blur) context.restore();
  };
}
