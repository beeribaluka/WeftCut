// A text cut into the smallest parts that may move or turn by themselves. A
// letter keeps its vowel points and accents, and a script whose letters join
// (Arabic) moves a word at a time, so no word is ever broken apart.
import { paragraphDirection } from "./bidi";
import { linePieces, type LinePiece } from "./words";

const JOINED = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Devanagari}]/u;

let segmenter: Intl.Segmenter | null = null;
export const graphemes = (text: string): string[] =>
  Array.from((segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })).segment(text), (s) => s.segment);

/** What moves as one within a word. */
export const lettersOf = (word: string): string[] => (JOINED.test(word) ? [word] : graphemes(word));

/** How many letters the text has, spaces aside. */
export const letterCount = (text: string): number =>
  text.split(/\s+/).filter(Boolean).reduce((n, word) => n + lettersOf(word).length, 0);

export interface LetterPiece extends LinePiece {
  /** Where the piece's left edge is from the line's, given `measure`. */
  left: number;
  right: number;
  /** Which letter of the line it is, in reading order; null for a space. */
  letter: number | null;
}

/** The line's pieces, each with its place; one per letter when `split`. */
export function placePieces(
  line: string, base: ReturnType<typeof paragraphDirection>, split: boolean, measure: (text: string, rtl: boolean) => number,
): LetterPiece[] {
  let at = 0;
  const words = linePieces(line, base).map((piece) => {
    const left = at;
    at += measure(piece.text, piece.rtl);
    return { ...piece, left, right: at, letter: null as number | null };
  });
  if (!split) return words;
  // Letters are counted as they are read, not as they are laid out.
  const before = new Map<number, number>();
  let count = 0;
  line.split(/\s+/).filter(Boolean).forEach((word, i) => { before.set(i, count); count += lettersOf(word).length; });
  const seen = new Map<number, number>();
  const inOrder = [...words].filter((p) => p.word !== null).sort((a, b) => a.from - b.from);
  const firstLetter = new Map<LinePiece, number>();
  for (const piece of inOrder) {
    const used = seen.get(piece.word!) ?? 0;
    firstLetter.set(piece, before.get(piece.word!)! + used);
    seen.set(piece.word!, used + lettersOf(piece.text).length);
  }
  return words.flatMap((piece) => {
    if (piece.word === null) return [piece];
    const parts = lettersOf(piece.text);
    let text = "", edge = 0;
    return parts.map((part, i) => {
      text += part;
      // Measured as a run, so the letters keep the font's own spacing.
      const next = i === parts.length - 1 ? piece.right - piece.left : measure(text, piece.rtl);
      const [a, b] = piece.rtl ? [piece.right - next, piece.right - edge] : [piece.left + edge, piece.left + next];
      edge = next;
      return { ...piece, text: part, left: a, right: b, letter: firstLetter.get(piece)! + i };
    });
  });
}
