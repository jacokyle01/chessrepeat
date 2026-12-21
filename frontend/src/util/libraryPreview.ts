import { Chess } from 'chessops/chess';
import { makeFen } from 'chessops/fen';
import { parsePgn, type Node, type PgnNodeData } from 'chessops/pgn';
import { makeSan, parseSan } from 'chessops/san';
import type { Position } from 'chessops/chess';
import { loadPremadePgn } from '../data/premadeRepertoires';

/** A board to show: the position, and the move that led to it (for the
    last-move highlight). */
export type PreviewPosition = { fen: string; lastMove?: [string, string]; san?: string };

const squareName = (sq: number) => 'abcdefgh'[sq & 7] + (Math.floor(sq / 8) + 1);

/** Plays SAN moves from the start and returns where they land. Stops at the
    first move that doesn't parse, so a typo shows the line up to it. */
export function positionAfter(sans: string): PreviewPosition {
  const pos = Chess.default();
  let last: PreviewPosition = { fen: makeFen(pos.toSetup()) };
  for (const san of sans.split(/\s+/).filter(Boolean)) {
    const move = parseSan(pos, san);
    if (!move || !('from' in move)) break;
    const played = makeSan(pos, move);
    pos.play(move);
    last = { fen: makeFen(pos.toSetup()), lastMove: [squareName(move.from), squareName(move.to)], san: played };
  }
  return last;
}

// one load per library chapter, shared by every card and hover
const cache = new Map<string, Promise<PreviewPosition[]>>();

/**
 * Every position in a library chapter's tree, past the first couple of
 * moves (those are the same across half the library). The PGN is fetched
 * and walked once; later calls get the same list.
 */
export function chapterPositions(id: string): Promise<PreviewPosition[]> {
  let positions = cache.get(id);
  if (!positions) {
    positions = loadPremadePgn(id).then((pgn) => {
      const game = parsePgn(pgn)[0];
      const out: PreviewPosition[] = [];
      if (!game) return out;
      const walk = (node: Node<PgnNodeData>, pos: Position, ply: number) => {
        for (const child of node.children) {
          const move = parseSan(pos, child.data.san);
          if (!move || !('from' in move)) continue;
          const next = pos.clone();
          next.play(move);
          if (ply + 1 >= 4) {
            out.push({
              fen: makeFen(next.toSetup()),
              lastMove: [squareName(move.from), squareName(move.to)],
              san: child.data.san,
            });
          }
          walk(child, next, ply + 1);
        }
      };
      walk(game.moves, Chess.default(), 0);
      return out;
    });
    // a failed load can be retried on the next hover
    positions.catch(() => cache.delete(id));
    cache.set(id, positions);
  }
  return positions;
}
