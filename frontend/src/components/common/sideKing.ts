import { FaChessKing, FaRegChessKing } from 'react-icons/fa6';

// Which side a chapter is trained as, the way a chess diagram tells the two
// apart: outline king for white, filled for black. In dark mode the ink goes
// light, so the same two glyphs say the opposite thing — hence the swap
// rather than a second icon set.
export const kingFor = (side: 'white' | 'black', isDark: boolean) =>
  (side === 'black') !== isDark ? FaChessKing : FaRegChessKing;
