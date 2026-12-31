// Draws one line of text in parts, each in the place it has in the whole line:
// word by word, or letter by letter where letters move or turn by themselves.
import type { TextDirection } from "./bidi";
import { placePieces, type LetterPiece } from "./letters";

/** Where a part goes instead of its own place, about its middle. */
export interface Place { x: number; y: number; angle: number; scale: number; alpha: number; blur: number }

export interface WordPaint {
  shows(word: number): boolean;
  /** A fill colour for this word alone. */
  colour?(word: number): string | undefined;
  /** How much of this word a second colour has filled, 0 to 1, from where the
   *  word starts reading. */
  fill?: { colour: string; share(word: number): number };
  /** A box behind this word, painted before any glyph of the line. */
  box?: { word: number; colour: string; top: number; height: number; pad: number };
  /** A word drawn larger about its own middle; `rise` is from the baseline to
   *  that middle. */
  pop?: { word: number; scale: number; rise: number };
  /** Draw letter by letter. */
  split?: boolean;
  /** Where a part goes: `x` its middle, `y` the baseline. Null is its own place. */
  place?(piece: LetterPiece, x: number, y: number): Place | null;
}

export function fillBox(context: CanvasRenderingContext2D, colour: string, x: number, top: number, width: number, height: number): void {
  context.save();
  context.fillStyle = colour;
  context.fillRect(x, top, width, height);
  context.restore();
}

function about(context: CanvasRenderingContext2D, x: number, y: number, place: { x: number; y: number; angle: number; scale: number }): void {
  context.translate(place.x, place.y);
  if (place.angle) context.rotate(place.angle);
  if (place.scale !== 1) context.scale(place.scale, place.scale);
  context.translate(-x, -y);
}

export function drawPieces(
  context: CanvasRenderingContext2D, line: string, base: TextDirection, x: number, y: number,
  letterSpacing: number, isStroke: boolean, paint: WordPaint,
): void {
  context.save();
  context.textAlign = "left";
  context.letterSpacing = `${letterSpacing}px`;
  context.wordSpacing = "0px";
  const placed = placePieces(line, base, paint.split === true, (text, rtl) => {
    context.direction = rtl ? "rtl" : "ltr";
    return context.measureText(text).width;
  }).map((piece) => ({ ...piece, left: x + piece.left, right: x + piece.right }));
  const box = paint.box;
  if (box) {
    // A word's punctuation can sit apart from it in a mixed line; box the
    // longest piece, the word itself. Split, the word runs over its letters.
    const own = placed.filter((p) => p.word === box.word);
    const widest = [...own].sort((a, b) => b.right - b.left - (a.right - a.left))[0];
    if (widest) {
      const left = paint.split ? Math.min(...own.map((p) => p.left)) : widest.left;
      const right = paint.split ? Math.max(...own.map((p) => p.right)) : widest.right;
      fillBox(context, box.colour, left - box.pad, box.top, right - left + 2 * box.pad, box.height);
    }
  }
  // A grown word is drawn last, over its neighbours.
  const order = paint.pop ? [...placed].sort((a, b) => Number(a.word === paint.pop!.word) - Number(b.word === paint.pop!.word)) : placed;
  for (const piece of order) {
    if (piece.word === null || !paint.shows(piece.word)) continue;
    const middle = (piece.left + piece.right) / 2;
    const place = paint.place?.(piece, middle, y) ?? null;
    if (place && place.alpha <= 0) continue;
    context.direction = piece.rtl ? "rtl" : "ltr";
    const pop = paint.pop?.word === piece.word ? paint.pop : null;
    if (pop || place) context.save();
    if (place) {
      context.globalAlpha *= place.alpha;
      if (place.blur > 0.25) context.filter = `blur(${place.blur}px)`;
      about(context, middle, y, place);
    }
    if (pop) about(context, middle, y - pop.rise, { x: middle, y: y - pop.rise, angle: 0, scale: pop.scale });
    if (isStroke) {
      context.strokeText(piece.text, piece.left, y);
    } else {
      const colour = paint.colour?.(piece.word);
      const usual = context.fillStyle;
      if (colour) context.fillStyle = colour;
      context.fillText(piece.text, piece.left, y);
      if (colour) context.fillStyle = usual;
      const share = paint.fill?.share(piece.word) ?? 0;
      if (share > 0) {
        const width = piece.right - piece.left, filled = width * Math.min(1, share);
        context.save();
        if (share < 1) {
          // Well above and below any letter; only the sides matter.
          context.beginPath();
          context.rect(piece.rtl ? piece.right - filled : piece.left, y - width - 1000, filled, 2 * width + 2000);
          context.clip();
        }
        context.fillStyle = paint.fill!.colour;
        context.fillText(piece.text, piece.left, y);
        context.restore();
      }
    }
    if (pop || place) context.restore();
  }
  context.restore();
}
