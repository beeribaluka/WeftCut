// Places the parts of a text that wears a look or comes on in parts, and
// paints what goes under all of its letters: its background and its glow.
import type { TextAnimationFrame } from "../../../shared/textAnimation";
import type { TextDirection, TextEffects } from "./bidi";
import { lettersOf } from "./letters";
import { drawPieces, type Place, type WordPaint } from "./paintLine";

export interface Bent { x: number; y: number; angle: number }

/** Bends a straight line of text of this width around a circle. `rise` is how
 *  far above the block's middle baseline the point is; a full bend closes the
 *  circle. The arch stays centered on the height the straight text had. */
export function bendPoint(bend: number, width: number, fromMiddle: number, rise: number): Bent {
  const turn = Math.abs(bend) * 2 * Math.PI;
  if (turn < 0.01 || width <= 0) return { x: fromMiddle, y: -rise, angle: 0 };
  const radius = width / turn;
  const angle = fromMiddle / radius;
  const lift = bendHeight(bend, width) / 2;
  if (bend > 0) {
    const r = Math.max(0, radius + rise);
    return { x: r * Math.sin(angle), y: radius - r * Math.cos(angle) - lift, angle };
  }
  const r = Math.max(0, radius - rise);
  return { x: r * Math.sin(angle), y: r * Math.cos(angle) - radius + lift, angle: -angle };
}

/** From the top of the bent baseline to its bottom. */
export function bendHeight(bend: number, width: number): number {
  const turn = Math.abs(bend) * 2 * Math.PI;
  return turn < 0.01 ? 0 : (width / turn) * (1 - Math.cos(Math.min(Math.PI, turn / 2)));
}

export interface LineStage {
  split: boolean;
  /** Which line is being drawn and where its baseline is on the canvas. */
  at(line: number, baseline: number): void;
  place: NonNullable<WordPaint["place"]>;
  /** A line's left edge and baseline, by its number. */
  lineAt(line: number): { x: number; y: number };
  base: TextDirection;
  mid: number;
  origin: Origin;
}

interface Origin {
  /** The left edge and baseline of `line`. */
  x: number; y: number; line: number;
  align: string; fontSize: number; letterSpacing: number;
  /** A line's box against its baseline. */
  boxTop: number; boxHeight: number;
}

const words = (line: string) => line.split(/\s+/).filter(Boolean);

export function makeStage(effects: TextEffects, block: NonNullable<TextEffects["block"]>, base: TextDirection, origin: Origin): LineStage {
  const { lines, look, parts } = effects;
  const share = origin.align === "right" ? 1 : origin.align === "center" ? 0.5 : 0;
  const offset = (line: number) => (block.width - (block.widths[line] ?? 0)) * share;
  const blockLeft = origin.x - offset(origin.line);
  const mid = blockLeft + block.width / 2;
  const wordsBefore: number[] = [], lettersBefore: number[] = [];
  let w = 0, l = 0;
  for (const line of lines) {
    wordsBefore.push(w);
    lettersBefore.push(l);
    for (const word of words(line)) { w++; l += lettersOf(word).length; }
  }
  const bend = look?.bend;
  let line = 0, baseline = 0;
  const middleLine = (lines.length - 1) / 2;
  return {
    split: bend !== undefined || parts?.unit === "letter",
    base, mid, origin,
    at(next, y) { line = next; baseline = y; },
    lineAt: (i) => ({ x: blockLeft + offset(i), y: origin.y + (i - origin.line) * block.lineHeight }),
    place(piece, x, y) {
      let place: Place = { x, y, angle: 0, scale: 1, alpha: 1, blur: 0 };
      if (bend !== undefined) {
        const rise = (middleLine - line) * block.lineHeight;
        const bent = bendPoint(bend, block.width, x - mid, rise);
        place = { ...place, x: mid + bent.x, y: baseline + rise + bent.y, angle: bent.angle };
      }
      const frame = parts && frameOf(parts, line, piece.word === null ? null : wordsBefore[line]! + piece.word, piece.letter === null ? null : lettersBefore[line]! + piece.letter);
      if (!frame) return bend === undefined ? null : place;
      // A part turns and grows about its own middle, not its baseline.
      const rise = 0.35 * origin.fontSize * (1 - frame.scale);
      return {
        x: place.x + frame.dx, y: place.y + frame.dy - rise, angle: place.angle + frame.rotation * Math.PI / 180,
        scale: frame.scale, alpha: frame.opacity, blur: frame.blur,
      };
    },
  };
}

function frameOf(parts: NonNullable<TextEffects["parts"]>, line: number, word: number | null, letter: number | null): TextAnimationFrame | undefined {
  const i = parts.unit === "line" ? line : parts.unit === "word" ? word : letter ?? word;
  return i === null ? undefined : parts.frames[Math.min(i, parts.frames.length - 1)];
}

/** Share of a background's side room that goes above and below a line. */
const BOX_RISE = 0.4;

/** Room the look needs around the straight block, px. */
export function lookRoom(effects: Pick<TextEffects, "look" | "parts">, width: number, height: number, fontSize: number): number {
  const { look, parts } = effects;
  return Math.ceil(
    (look?.bend !== undefined ? bendHeight(look.bend, width) / 2 + height / 2 : 0)
    + (look?.background ? look.background.pad * fontSize : 0)
    + (look?.glow ? look.glow.size * fontSize * 1.5 : 0)
    // The farthest a part starts from: beside its place, or grown.
    + (parts ? 1.6 * fontSize : 0));
}

export function paintUnderText(context: CanvasRenderingContext2D, stage: LineStage, effects: TextEffects, stroked: boolean): void {
  const { look, parts, lines, block } = effects;
  if (!look || !block) return;
  const { fontSize, boxTop, boxHeight, letterSpacing } = stage.origin;
  context.save();
  context.shadowColor = "rgba(0,0,0,0)";
  const bg = look.background;
  if (bg) {
    const pad = bg.pad * fontSize;
    const boxes = (bg.whole ? [null] : lines.map((_, i) => i)).flatMap((i) => {
      if (i !== null && !lines[i]!.trim()) return [];
      const { x, y } = stage.lineAt(i ?? 0);
      const rise = pad * (i === null ? 1 : BOX_RISE);
      const width = i === null ? block.width : block.widths[i]!;
      const height = i === null ? boxHeight + (lines.length - 1) * block.lineHeight : boxHeight;
      return [{ i, x: (i === null ? stage.mid - width / 2 : x) - pad, y: y + boxTop - rise, w: width + 2 * pad, h: height + 2 * rise }];
    });
    context.fillStyle = context.strokeStyle = bg.color;
    if (look.bend !== undefined) {
      const middle = (stage.lineAt(0).y + stage.lineAt(lines.length - 1).y) / 2;
      context.beginPath();
      for (const b of boxes) bentBox(context, stage, middle, block.width, look.bend, b, bg.radius);
      context.fill();
    }
    else if (parts?.unit === "line" && !bg.whole) {
      for (const b of boxes) {
        const frame = parts.frames[b.i!];
        context.save();
        if (frame) {
          const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
          context.globalAlpha *= frame.opacity;
          context.translate(cx + frame.dx, cy + frame.dy);
          context.rotate(frame.rotation * Math.PI / 180);
          context.scale(frame.scale, frame.scale);
          context.translate(-cx, -cy);
        }
        context.beginPath();
        context.roundRect(b.x, b.y, b.w, b.h, bg.radius * Math.min(b.w, b.h) / 2);
        context.fill();
        context.restore();
      }
    } else {
      // One path, so boxes that meet do not darken each other.
      if (parts) context.globalAlpha *= Math.max(...parts.frames.map((f) => f.opacity));
      context.beginPath();
      for (const b of boxes) context.roundRect(b.x, b.y, b.w, b.h, bg.radius * Math.min(b.w, b.h) / 2);
      context.fill();
    }
  }
  const glow = look.glow;
  if (glow) {
    context.fillStyle = context.strokeStyle = context.shadowColor = glow.color;
    context.shadowOffsetX = context.shadowOffsetY = 0;
    // A wide halo and a close one, brighter with strength.
    const passes = [glow.size, glow.size, glow.size * 0.4].slice(0, glow.strength > 0.66 ? 3 : 2);
    context.globalAlpha *= Math.min(1, 0.35 + glow.strength * 0.65);
    for (const size of passes) {
      context.shadowBlur = size * fontSize * 1.5;
      lines.forEach((text, i) => {
        const { x, y } = stage.lineAt(i);
        stage.at(i, y);
        const paint: WordPaint = { shows: () => true, split: stage.split, place: stage.place };
        const { shown } = effects.words ?? {};
        if (shown !== undefined) {
          const before = lines.slice(0, i).reduce((n, line) => n + words(line).length, 0);
          paint.shows = (word) => before + word < shown;
        }
        if (stroked) drawPieces(context, text, stage.base, x, y, letterSpacing, true, paint);
        drawPieces(context, text, stage.base, x, y, letterSpacing, false, paint);
      });
    }
  }
  context.restore();
}

/** Adds a rounded box bent with the text to the path: its outline is walked and
 *  each point bent. */
function bentBox(context: CanvasRenderingContext2D, stage: LineStage, middle: number, width: number, bend: number, b: { x: number; y: number; w: number; h: number }, radius: number): void {
  const r = radius * Math.min(b.w, b.h) / 2;
  let pen: "moveTo" | "lineTo" = "moveTo";
  const point = (x: number, y: number) => {
    const at = bendPoint(bend, width, x - stage.mid, middle - y);
    context[pen](stage.mid + at.x, middle + at.y);
    pen = "lineTo";
  };
  const corners = [[b.x + b.w - r, b.y + r, -90], [b.x + b.w - r, b.y + b.h - r, 0], [b.x + r, b.y + b.h - r, 90], [b.x + r, b.y + r, 180]] as const;
  let from: [number, number] = [b.x + r, b.y];
  for (const [cx, cy, start] of corners) {
    for (let k = 0; k <= 8; k++) {
      const a = (start + k * 90 / 8) * Math.PI / 180;
      const to: [number, number] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      const steps = k === 0 ? 48 : 1;
      for (let i = 1; i <= steps; i++) point(from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps);
      from = to;
    }
  }
  context.closePath();
}
