import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckIcon, EyeIcon, PlusIcon } from 'lucide-react';
import type { PremadeRepertoire } from '../../data/premadeRepertoires';
import { chapterPositions, positionAfter, type PreviewPosition } from '../../util/libraryPreview';
import { useThemeStore } from '../../store/theme';
import { kingFor } from '../common/sideKing';
import MiniBoard from '../common/MiniBoard';

// how long each random position stays up while the card is hovered
const SHUFFLE_MS = 1400;

/**
 * One library opening, top to bottom: its side (the repertoire's king
 * glyph), name and move count; a board showing where it starts; then who
 * wrote it. While the pointer is over the board
 * — an eye appears on its corner — it shuffles through random positions
 * from the opening's whole tree (loaded on first hover, then cached), and
 * settles back on the start when the pointer leaves.
 */
const LibraryCard: React.FC<{
  opening: PremadeRepertoire;
  isPicked: boolean;
  onToggle: () => void;
}> = ({ opening: r, isPicked, onToggle }) => {
  const authors = r.authors ?? [];
  const isDark = useThemeStore((s) => s.theme === 'dark');
  const SideKing = kingFor(r.trainAs, isDark);
  const start = useMemo(() => positionAfter(r.preview), [r.preview]);
  const [shown, setShown] = useState<PreviewPosition>(start);
  const [hovering, setHovering] = useState(false);
  const lastIndex = useRef(-1);

  useEffect(() => {
    if (!hovering) {
      setShown(start);
      return;
    }
    let timer: number | undefined;
    let cancelled = false;
    chapterPositions(r.id)
      .then((positions) => {
        if (cancelled || positions.length === 0) return;
        const pick = () => {
          // never the same position twice running
          let i = Math.floor(Math.random() * positions.length);
          if (positions.length > 1 && i === lastIndex.current) i = (i + 1) % positions.length;
          lastIndex.current = i;
          setShown(positions[i]);
        };
        pick();
        timer = window.setInterval(pick, SHUFFLE_MS);
      })
      .catch(() => {}); // the start position stays up
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [hovering, r.id, start]);

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isPicked}
      className={`add-rep-premade ${isPicked ? 'is-picked' : ''}`}
      onClick={onToggle}
    >
      {/* hung on the corner: a plus to add it, a tick once it's picked */}
      <span className="add-rep-premade-add" aria-hidden="true">
        {isPicked ? <CheckIcon /> : <PlusIcon />}
      </span>

      {/* side, name and size, as the repertoire's chapter rows show them */}
      <span className="add-rep-premade-head">
        <span className="chapter-side" title={`Trained as ${r.trainAs}`}>
          <SideKing aria-label={r.trainAs === 'white' ? 'White' : 'Black'} />
        </span>
        <span className="add-rep-premade-name">{r.name}</span>
        <span className="chapter-move-count">
          {r.moves} move{r.moves === 1 ? '' : 's'}
        </span>
      </span>

      {/* the opening's start; hovering the board shuffles through its tree */}
      <span
        className={`add-rep-premade-board ${hovering ? 'is-previewing' : ''}`}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        <MiniBoard fen={shown.fen} lastMove={shown.lastMove} orientation={r.trainAs} />
        <span className="add-rep-premade-peek" aria-hidden="true">
          <EyeIcon />
        </span>
      </span>

      {/* One line, kept even when empty so the boards align across a row.
          Co-authors go by surname to fit; the tooltip has the full names. */}
      <span
        className="add-rep-premade-authors"
        title={authors.map((a) => [a.title, a.name].filter(Boolean).join(' ')).join(' & ') || undefined}
      >
        {authors.map((a, i) => (
          <React.Fragment key={a.name}>
            {i > 0 && <span className="add-rep-premade-amp">&amp;</span>}
            <span className="add-rep-premade-author">
              {a.title && <span className="add-rep-premade-title">{a.title}</span>}
              <span className="add-rep-premade-author-name">
                {authors.length > 1 ? a.name.split(' ').pop() : a.name}
              </span>
            </span>
          </React.Fragment>
        ))}
      </span>
    </button>
  );
};

export default LibraryCard;
