// One line of text cut into words that can be drawn one at a time, so a word
// can be hidden or coloured by itself while every word keeps the place it has
// in the whole line. A canvas orders a right-to-left line correctly only when
// it draws the line in one piece, so the order of the pieces comes from the
// Unicode Bidirectional Algorithm (bidi-js).
import bidiFactory from "bidi-js";

import type { TextDirection } from "./bidi";

export interface LinePiece {
  /** A logical slice of the line, drawn on its own. */
  text: string;
  /** The direction to draw it in; a bracket is mirrored by it. */
  rtl: boolean;
  /** Which word of the line it belongs to; null for the space between words. */
  word: number | null;
  /** Where in the line it starts, in reading order. */
  from: number;
}

let bidi: ReturnType<typeof bidiFactory> | null = null;

/** The line's pieces in the order they appear from left to right. */
export function linePieces(line: string, base: TextDirection): LinePiece[] {
  if (line === "") return [];
  bidi ??= bidiFactory();
  const embedding = bidi.getEmbeddingLevels(line, base);
  // Which word each UTF-16 unit is in.
  const wordOf: (number | null)[] = [];
  let words = 0;
  for (let i = 0; i < line.length; i++) {
    if (/\s/.test(line[i]!)) wordOf.push(null);
    else {
      if (i === 0 || wordOf[i - 1] === null) words++;
      wordOf.push(words - 1);
    }
  }
  const pieces: LinePiece[] = [];
  let from = 0, to = 0, level = -1, word: number | null = null;
  const flush = () => {
    if (level >= 0) pieces.push({ text: line.slice(from, to + 1), rtl: level % 2 === 1, word, from });
  };
  for (const i of bidi.getReorderedIndices(line, embedding)) {
    const l = embedding.levels[i]!, w = wordOf[i]!;
    if (l === level && w === word && (i === to + 1 || i === from - 1)) {
      from = Math.min(from, i);
      to = Math.max(to, i);
      continue;
    }
    flush();
    from = to = i;
    level = l;
    word = w;
  }
  flush();
  return pieces;
}
