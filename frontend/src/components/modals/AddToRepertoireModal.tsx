import React, { useState } from 'react';
import { ArrowLeftIcon, CloudAlertIcon, SearchIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import { chapterFromImport, chapterFromPgn } from '../../util/io';
import { pgnFromChapter } from '../../util/training';
import { useAuthStore } from '../../store/auth';
import { useThemeStore } from '../../store/theme';
import { Chapter } from '../../types/training';
import ToggleGroup from '../common/ToggleGroup';
import SegmentedControl from '../common/SegmentedControl';
import { kingFor } from '../common/sideKing';
import LibraryCard from './LibraryCard';
import { loadPremadePgn, PREMADE_REPERTOIRES } from '../../data/premadeRepertoires';
import './modals.css';
import './AddToRepertoireModal.css';

type Side = 'white' | 'black';
type SideFilter = 'both' | Side;

// Where the new chapter comes from: the user's own PGN / backup, or one of
// the starter chapters bundled with the app (data/premadeRepertoires.ts).
const SOURCES = ['From Library', 'Custom'] as const;
type Source = (typeof SOURCES)[number];

// A JSON backup that filled in the form: its chapters as exported, and the PGN
// the first one was written out as. As long as the PGN and side are left as
// filled in, the chapters are added as-is so their training progress survives.
type LoadedBackup = { chapters: any[]; pgn: string };

// Evens out what a keyboard types and what the library is typeset with, so
// "king's" and "kings" both find “King’s” and "reti" finds “Réti”. NFKD splits
// accents off their letters and turns … into three dots.
const foldForSearch = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'‘’ʼ`´]/g, '')
    .toLowerCase();

const AddToRepertoireModal: React.FC = () => {
  const setShowModal = useTrainerStore((s) => s.setShowingAddToRepertoireMenu);
  const addNewChapter = useTrainerStore((s) => s.addNewChapter);

  const [source, setSource] = useState<Source>('From Library');
  // ids of the prepackaged chapters ticked; several can go in at once
  const [picked, setPicked] = useState<string[]>([]);

  const [name, setName] = useState('');
  const [pgn, setPgn] = useState('');
  const [selectedColor, setSelectedColor] = useState<Side | null>(null);
  const [backup, setBackup] = useState<LoadedBackup | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Whether this chapter will be saved locally or to the server
  const isLoggedIn = useAuthStore().isAuthenticated();
  const openLogin = useAuthStore((s) => s.openLogin);

  const close = () => setShowModal(false);

  const fillFromBackup = (text: string) => {
    let parsed: any;
    try {
      parsed = JSON.parse(text);
    } catch {
      setFileError('That file is not valid JSON.');
      return;
    }
    // a whole-repertoire export ({ chapters: [...] }) or a bare chapter
    const chapters: any[] = Array.isArray(parsed?.chapters) ? parsed.chapters : parsed?.root ? [parsed] : [];
    const first = chapters[0];
    if (!first) {
      setFileError('No chapters found in that file.');
      return;
    }
    let firstPgn: string;
    try {
      firstPgn = pgnFromChapter(first as Chapter);
    } catch {
      setFileError("Couldn't read the chapter in that file.");
      return;
    }
    setName(first.name ?? '');
    setPgn(firstPgn);
    setSelectedColor(first.trainAs === 'black' ? 'black' : 'white');
    setBackup({ chapters, pgn: firstPgn });
  };

  // One file input for both kinds: a .json backup fills in every field, a
  // .pgn/.txt file just the PGN.
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isJson = file.type === 'application/json' || file.name.toLowerCase().endsWith('.json');

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setFileError(null);
      setBackup(null);
      if (isJson) fillFromBackup(text.trim());
      else setPgn(text);
    };
    reader.onerror = () => setFileError('Failed to read file.');
    reader.readAsText(file);
  };

  // the library search: chapter name, author name and title, any order
  const [query, setQuery] = useState('');
  const isDark = useThemeStore((s) => s.theme === 'dark');
  const WhiteKing = kingFor('white', isDark);
  const BlackKing = kingFor('black', isDark);
  // which sides' openings to list
  const [sideFilter, setSideFilter] = useState<SideFilter>('both');
  const terms = foldForSearch(query).split(/\s+/).filter(Boolean);
  const libraryMatches = PREMADE_REPERTOIRES.filter((r) => {
    if (sideFilter !== 'both' && r.trainAs !== sideFilter) return false;
    const haystack = foldForSearch(
      [r.name, ...(r.authors ?? []).flatMap((a) => [a.title, a.name])].filter(Boolean).join(' '),
    );
    return terms.every((t) => haystack.includes(t));
  });

  const togglePicked = (id: string) =>
    setPicked((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const addPrepackaged = async () => {
    setIsSubmitting(true);
    try {
      // fetch every picked PGN up front, then add them in the list's order
      const chosen = PREMADE_REPERTOIRES.filter((r) => picked.includes(r.id));
      const pgns = await Promise.all(chosen.map((r) => loadPremadePgn(r.id)));
      for (const [i, premade] of chosen.entries()) {
        const chapter = chapterFromPgn(pgns[i], premade.trainAs, premade.name);
        if (chapter) await addNewChapter(chapter);
      }
      setShowModal(false);
    } catch (err: any) {
      setFileError(err?.message ?? 'Failed to load that opening.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (source === 'From Library') return addPrepackaged();
    const color = selectedColor || 'white';
    const [first, ...rest] = backup?.chapters ?? [];
    const keepsBackup =
      backup && pgn === backup.pgn && color === (first.trainAs === 'black' ? 'black' : 'white');

    if (keepsBackup) {
      setIsSubmitting(true);
      try {
        // Fresh uuids so imported chapters never collide with existing ones
        // (exports strip the uuid).
        await addNewChapter(chapterFromImport({ ...first, name }));
        for (const chapter of rest) await addNewChapter(chapterFromImport(chapter));
        setShowModal(false);
      } catch (err: any) {
        setFileError(err?.message ?? 'Failed to import backup.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const chapter = chapterFromPgn(pgn, color, name);
    // chapterFromPgn alerts and returns null on a parse error; keep the
    // modal open so the user can fix the PGN rather than silently closing.
    if (!chapter) return;
    addNewChapter(chapter);
    setShowModal(false);
  };

  const extraChapters = backup ? backup.chapters.length - 1 : 0;

  // ready to add: something ticked in the library, or a side picked for a custom chapter
  const canAdd = source === 'From Library' ? picked.length > 0 : !!selectedColor;

  return (
    <dialog open className="modal-dialog modal-dialog-lg add-rep-dialog">
      {/* Top bar, as in Settings: back out, then the dialog's title and what
          it's for, with the source picker on its own row below. */}
      <div className="add-rep-topbar">
        <button type="button" className="add-rep-back-btn" aria-label="Back" title="Back" onClick={close}>
          <ArrowLeftIcon />
        </button>
        <div className="modal-heading">
          <h2 className="modal-heading-title">Add to repertoire</h2>
          <p className="modal-heading-subtitle">Start from a library opening, or bring your own PGN.</p>
        </div>
      </div>
      <SegmentedControl<Source>
        className="modal-heading-tabs"
        ariaLabel="Chapter source"
        value={source}
        onChange={setSource}
        options={SOURCES.map((src) => ({ value: src, label: src }))}
      />

      {/* Body — scrolls under the top bar, with the submit pinned below it so
          the primary action stays reachable on short viewports. */}
      <form onSubmit={handleSubmit} className="add-rep-form">
        <div className="add-rep-body">
          {!isLoggedIn && (
            <div className="add-rep-signed-out">
              <CloudAlertIcon />
              <p>
                You're using chessrepeat signed out.{' '}
                <button type="button" onClick={() => openLogin()}>
                  Log in
                </button>{' '}
                to save your repertoire to the cloud and train anywhere.
              </p>
            </div>
          )}

          {source === 'From Library' && (
            <section className="add-rep-section" aria-labelledby="add-rep-library-title">
              <h3 id="add-rep-library-title" className="visually-hidden">
                Openings
              </h3>
              <div className="add-rep-library-tools">
                {/* matches the chapter name and the author, title included */}
                <label className="add-rep-search">
                  <SearchIcon aria-hidden="true" />
                  <input
                    type="search"
                    placeholder="Search by opening or author"
                    aria-label="Search the library"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
                <SegmentedControl<SideFilter>
                  className="add-rep-side-filter"
                  ariaLabel="Show openings for"
                  value={sideFilter}
                  onChange={setSideFilter}
                  options={[
                    {
                      value: 'both',
                      label: 'White and Black',
                      iconOnly: true,
                      icon: (
                        <>
                          <WhiteKing aria-hidden="true" />
                          <BlackKing aria-hidden="true" />
                        </>
                      ),
                    },
                    {
                      value: 'white',
                      label: 'White',
                      iconOnly: true,
                      icon: <WhiteKing aria-hidden="true" />,
                    },
                    {
                      value: 'black',
                      label: 'Black',
                      iconOnly: true,
                      icon: <BlackKing aria-hidden="true" />,
                    },
                  ]}
                />
              </div>
              {libraryMatches.length === 0 ? (
                <p className="add-rep-library-empty">
                  {query.trim() ? `No openings match “${query.trim()}”.` : 'No openings here yet.'}
                </p>
              ) : (
                <ul className="add-rep-premade-grid">
                  {libraryMatches.map((r) => (
                    <li key={r.id}>
                      <LibraryCard
                        opening={r}
                        isPicked={picked.includes(r.id)}
                        onToggle={() => togglePicked(r.id)}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {fileError && <p className="add-rep-file-error">{fileError}</p>}
            </section>
          )}

          {source === 'Custom' && (
            <>
              <section className="add-rep-section">
                <h3 className="add-rep-group-title">
                  <label htmlFor="add-rep-name">Name</label>
                </h3>
                <div className="add-rep-group">
                  <input
                    id="add-rep-name"
                    className="add-rep-input"
                    placeholder="e.g. Sicilian Najdorf"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </section>

              <section className="add-rep-section">
                <h3 className="add-rep-group-title">
                  <label htmlFor="add-rep-pgn">File</label>
                  <span className="add-rep-group-note">.pgn or .json</span>
                </h3>
                <div className="add-rep-group">
                  <textarea
                    id="add-rep-pgn"
                    rows={4}
                    placeholder={'Paste PGN…\ne.g. 1. d4 d5 2. c4 c6'}
                    className="add-rep-input add-rep-pgn-input"
                    value={pgn}
                    onChange={(e) => setPgn(e.target.value)}
                  />
                  <input
                    type="file"
                    accept=".txt,.pgn,.json,application/json"
                    onChange={handleFileChange}
                    className="add-rep-file-input"
                    aria-label="Upload a PGN file or JSON backup"
                  />
                  {fileError && <p className="add-rep-file-error">{fileError}</p>}
                  {extraChapters > 0 && (
                    <p className="add-rep-hint">
                      This backup has {extraChapters} more chapter{extraChapters === 1 ? '' : 's'}, which will
                      be added too.
                    </p>
                  )}
                </div>
              </section>

              <section className="add-rep-section" aria-labelledby="add-rep-training-title">
                <h3 id="add-rep-training-title" className="add-rep-group-title">
                  Training
                </h3>
                <div className="add-rep-group">
                  <div className="add-rep-row">
                    <span>Train as</span>
                    <ToggleGroup
                      className="add-rep-row-toggle"
                      labels={['White', 'Black']}
                      selected={
                        selectedColor === 'white' ? 'White' : selectedColor === 'black' ? 'Black' : ''
                      }
                      onChange={(val) => setSelectedColor(val === 'White' ? 'white' : 'black')}
                    />
                  </div>
                </div>
              </section>
            </>
          )}
        </div>

        {/* Gray until there's something to add, then the app's blue — the
            same as Settings' Save. */}
        <div className="add-rep-footer">
          <button
            type="submit"
            disabled={!canAdd || isSubmitting}
            className={`add-rep-primary-btn ${canAdd ? 'is-ready' : ''}`}
          >
            {isSubmitting
              ? 'Adding…'
              : source === 'Custom'
                ? 'Add to repertoire'
                : picked.length === 0
                  ? 'None selected'
                  : `Add ${picked.length} chapter${picked.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </form>
    </dialog>
  );
};
export default AddToRepertoireModal;
