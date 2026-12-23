import React from 'react';
import {
  FaChessBishop,
  FaChessKing,
  FaChessKnight,
  FaChessQueen,
  FaChessRook,
} from 'react-icons/fa6';
import type { IconType } from 'react-icons';
import { useDisplayStore } from '../../store/display';
import './San.css';

const PIECES: Record<string, { Icon: IconType; name: string }> = {
  K: { Icon: FaChessKing, name: 'King' },
  Q: { Icon: FaChessQueen, name: 'Queen' },
  R: { Icon: FaChessRook, name: 'Rook' },
  B: { Icon: FaChessBishop, name: 'Bishop' },
  N: { Icon: FaChessKnight, name: 'Knight' },
};

/**
 * Moves in algebraic notation, one or a whole line of them: "Ba2" as typed, or
 * with the piece letters (promotions' too) drawn as icons when that's turned on
 * in Settings → Display. Files are lowercase and castling is O's, so a capital
 * K, Q, R, B or N is always a piece.
 */
const San: React.FC<{ san?: string | null }> = ({ san }) => {
  const pieceIcons = useDisplayStore((s) => s.display.showPieceIcons);
  if (!san || !pieceIcons) return <>{san}</>;
  // one inline box, so the icon and text share a baseline even in a flex parent
  return (
    <span>
      {san.split(/([KQRBN])/).map((part, i) => {
        const piece = PIECES[part];
        return piece ? (
          <piece.Icon key={i} className="san-piece" role="img" aria-label={piece.name} />
        ) : (
          part
        );
      })}
    </span>
  );
};

export default San;
