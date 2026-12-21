import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckIcon, EyeIcon } from 'lucide-react';
import type { PremadeRepertoire } from '../../data/premadeRepertoires';
import { chapterPositions, positionAfter, type PreviewPosition } from '../../util/libraryPreview';
import { useThemeStore } from '../../store/theme';
import { kingFor } from '../common/sideKing';
import MiniBoard from '../common/MiniBoard';

// how long each random position stays up while the card is hovered
const SHUFFLE_MS = 1400;

/**
 * One library opening: a board in the top-left corner showing where it
 * starts, beside its side (the repertoire's king glyph), name and move
 * count, with who wrote it underneath. While the pointer is over the board
 * — the eye in its corner says so — it shuffles through random positions
 * from the opening's whole tree (loaded on first hover, then cached), and
 * settles back on the start when the pointer leaves.
 */
const LibraryCard: React.FC<{
  opening: PremadeRepertoire;
  isPicked: boolean;
  have: boolean;
  onToggle: () => void;
}> = ({ opening: r, isPicked, have, onToggle }) => {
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
      <span className="add-rep-premade-top">
        <span
          className={`add-rep-premade-board ${hovering ? 'is-previewing' : ''}`}
          onMouseEnter={() => setHovering(true)}
          onMouseLeave={() => setHovering(false)}
        >
          <MiniBoard fen={shown.fen} lastMove={shown.lastMove} orientation={r.trainAs} />
          <span className="add-rep-premade-peek" title="Hover to preview positions" aria-hidden="true">
            <EyeIcon />
          </span>
        </span>

        <span className="add-rep-premade-info">
          <span className="add-rep-premade-head">
            <span className="chapter-side" title={`Trained as ${r.trainAs}`}>
              <SideKing aria-label={r.trainAs === 'white' ? 'White' : 'Black'} />
            </span>
            <span className="add-rep-premade-name">{r.name}</span>
            <span className="add-rep-premade-check" aria-hidden="true">
              {isPicked && <CheckIcon />}
            </span>
          </span>

          {/* size, as the repertoire's chapter rows show it */}
          <span className="add-rep-premade-meta">
            <span className="chapter-move-count">
              {r.moves} move{r.moves === 1 ? '' : 's'}
            </span>
            {have && <span className="add-rep-premade-have">Added</span>}
          </span>
          {r.authors && (
            <span className="add-rep-premade-authors">
              {r.authors.map((a, i) => (
                <React.Fragment key={a.name}>
                  {i > 0 && <span className="add-rep-premade-amp">&amp;</span>}
                  <span className="add-rep-premade-author">
                    {a.title && <span className="add-rep-premade-title">{a.title}</span>}
                    {a.name}
                  </span>
                </React.Fragment>
              ))}
            </span>
          )}
        </span>
      </span>

    </button>
  );
};

export default LibraryCard;
