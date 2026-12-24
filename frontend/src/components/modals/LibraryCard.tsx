import React from 'react';
import { CheckIcon, PlusIcon } from 'lucide-react';
import { premadeBoardImage, type PremadeRepertoire } from '../../data/premadeRepertoires';
import { useThemeStore } from '../../store/theme';
import { kingFor } from '../common/sideKing';

/**
 * One library opening, top to bottom: its side (the repertoire's king
 * glyph), name and move count; an image of the position it starts from; then
 * who wrote it.
 */
const LibraryCard: React.FC<{
  opening: PremadeRepertoire;
  isPicked: boolean;
  onToggle: () => void;
}> = ({ opening: r, isPicked, onToggle }) => {
  const authors = r.authors ?? [];
  const isDark = useThemeStore((s) => s.theme === 'dark');
  const SideKing = kingFor(r.trainAs, isDark);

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

      {/* decorative: the name says which opening it is */}
      <img
        className="add-rep-premade-board"
        src={premadeBoardImage(r.id)}
        alt=""
        width={480}
        height={480}
        loading="lazy"
        decoding="async"
      />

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
