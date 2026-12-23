import React from 'react';
import { parseUci } from 'chessops';
import { makeSan } from 'chessops/san';
import { positionFromFen } from '../../util/chess';
import { EngineLine, useEngineStore } from '../../store/engine';
import San from '../common/San';
import './EngineAnalysis.css';

const SHOWN_MOVES = 12;

/** "+0.3", "−1.2", "#4", "−#2" — always from White's side. */
export const formatScore = (line: Pick<EngineLine, 'cp' | 'mate'>) => {
  if (line.mate !== null) return `${line.mate < 0 ? '−' : ''}#${Math.abs(line.mate)}`;
  const pawns = (line.cp ?? 0) / 100;
  return `${pawns > 0 ? '+' : pawns < 0 ? '−' : ''}${Math.abs(pawns).toFixed(1)}`;
};

// which side the score favours, for its chip color
const favours = (line: EngineLine) => {
  const v = line.mate ?? line.cp ?? 0;
  return v > 0 ? 'white' : v < 0 ? 'black' : 'even';
};

/** The line in SAN with move numbers: "12. Nf3 Nc6 13. Bb5", or "12... Nc6". */
function lineToSan(fen: string, uci: string[]): string {
  const [pos] = positionFromFen(fen);
  if (!pos) return '';
  const out: string[] = [];
  for (const [i, u] of uci.slice(0, SHOWN_MOVES).entries()) {
    const move = parseUci(u);
    if (!move || !pos.isLegal(move)) break;
    if (pos.turn === 'white') out.push(`${pos.fullmoves}.`);
    else if (i === 0) out.push(`${pos.fullmoves}...`);
    out.push(makeSan(pos, move));
    pos.play(move);
  }
  return out.join(' ');
}

/** What the position is when there's nothing to search. */
function gameOverLabel(fen: string | null): string | null {
  if (!fen) return null;
  const [pos] = positionFromFen(fen);
  if (!pos || !pos.isEnd()) return null;
  if (pos.isCheckmate()) return 'Checkmate';
  if (pos.isStalemate()) return 'Stalemate';
  return 'Draw';
}

/**
 * The engine's read on the board's position: its evaluation, the depth it's
 * reached, and its top lines. Fed by useEngine through the engine store.
 */
const EngineAnalysis: React.FC<{ fen: string | null }> = ({ fen }) => {
  const status = useEngineStore((s) => s.status);
  const lines = useEngineStore((s) => s.lines);
  const depth = useEngineStore((s) => s.depth);
  const linesFen = useEngineStore((s) => s.fen);
  const over = gameOverLabel(fen);
  const best = lines[0];

  let meta: string;
  if (status === 'error') meta = 'Engine failed to load';
  else if (status === 'loading') meta = 'Loading engine…';
  else if (over) meta = 'Game over';
  else meta = depth ? `Stockfish 18 · depth ${depth}` : 'Stockfish 18 · thinking…';

  return (
    <div className="engine-analysis">
      <div className="engine-summary">
        <span className={`engine-eval ${best && !over ? `favours-${favours(best)}` : ''}`}>
          {over ?? (best ? formatScore(best) : '—')}
        </span>
        <span className="engine-meta">{meta}</span>
      </div>
      {!over && linesFen && lines.length > 0 && (
        <ol className="engine-lines">
          {lines.map((line, i) => (
            <li key={i} className="engine-line">
              <span className={`engine-line-score favours-${favours(line)}`}>{formatScore(line)}</span>
              <span className="engine-line-moves">
                <San san={lineToSan(linesFen, line.uci)} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

export default EngineAnalysis;
