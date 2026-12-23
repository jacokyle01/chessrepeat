import { parseComment } from 'chessops/pgn';
import { makeSquare } from 'chessops/util';
import type { DrawShape } from 'chessground/draw';

// Comments are stored as written in the PGN, annotations and all — e.g.
// "Prevents e5. [%cal Gd6e5]" — so that exports keep them and the editor can
// change them. These split one into what's read and what's drawn.

/** The words of a comment, without its [%cal …] / [%csl …] style annotations. */
export function commentText(comment?: string): string {
  if (!comment?.includes('[%')) return comment ?? '';
  return (
    comment
      // a move's separate comments are joined with | on import; taken one at a
      // time, one that was only annotations drops out along with its divider
      .split('|')
      .map((part) => parseComment(part).text.replace(/ {2,}/g, ' '))
      .filter(Boolean)
      .join('|')
  );
}

/** Its arrows ([%cal]) and square highlights ([%csl]), as board shapes. */
export function commentShapes(comment?: string): DrawShape[] {
  if (!comment?.includes('[%')) return [];
  return parseComment(comment).shapes.map(({ color, from, to }) => ({
    orig: makeSquare(from),
    // chessground circles the square when there's no destination
    dest: from === to ? undefined : makeSquare(to),
    brush: color,
  }));
}
