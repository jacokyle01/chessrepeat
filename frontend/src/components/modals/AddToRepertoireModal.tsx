import React, { useState } from 'react';
import { ArrowLeftIcon, CheckIcon, CloudAlertIcon, SearchIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import { chapterFromImport, chapterFromPgn } from '../../util/io';
import { pgnFromChapter } from '../../util/training';
import { useAuthStore } from '../../store/auth';
import { Chapter } from '../../types/training';
import ToggleGroup from '../common/ToggleGroup';
import SegmentedControl from '../common/SegmentedControl';
import LibraryCard from './LibraryCard';
import { loadPremadePgn, PREMADE_REPERTOIRES } from '../../data/premadeRepertoires';
import './modals.css';
import './AddToRepertoireModal.css';

type Side = 'white' | 'black';


// Where the new chapter comes from: the user's own PGN / backup, or one of
// the starter chapters bundled with the app (data/premadeRepertoires.ts).
const SOURCES = ['From Library', 'Custom'] as const;
type Source = (typeof SOURCES)[number];

// A JSON backup that filled in the form: its chapters as exported, and the PGN
// the first one was written out as. As long as the PGN and side are left as
// filled in, the chapters are added as-is so their training progress survives.
type LoadedBackup = { chapters: any[]; pgn: string };

const AddToRepertoireModal: React.FC = () => {
  const setShowModal = useTrainerStore((s) => s.setShowingAddToRepertoireMenu);
  const addNewChapter = useTrainerStore((s) => s.addNewChapter);
  const repertoire = useTrainerStore((s) => s.repertoire);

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
  // which sides' openings to list; both to start with
  const [showSides, setShowSides] = useState<Record<Side, boolean>>({ white: true, black: true });
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const libraryMatches = PREMADE_REPERTOIRES.filter((r) => {
    if (!showSides[r.trainAs]) return false;
    const haystack = [r.name, ...(r.authors ?? []).flatMap((a) => [a.title, a.name])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });

  const togglePicked = (id: string) =>
    setPicked((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  // a prepackaged chapter counts as added once a chapter of its name exists
  const haveNames = new Set(repertoire.map((c) => c.name));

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
                    placeholder="Search openings or authors"
                    aria-label="Search the library"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
                <div className="add-rep-side-filter" role="group" aria-label="Show openings for">
                  {(['white', 'black'] as const).map((side) => (
                    <label key={side} className="add-rep-side-option">
                      <input
                        type="checkbox"
                        checked={showSides[side]}
                        onChange={(e) => setShowSides((s) => ({ ...s, [side]: e.target.checked }))}
                      />
                      <span className="add-rep-side-dot" aria-hidden="true">
                        <CheckIcon />
                      </span>
                      {side === 'white' ? 'White' : 'Black'}
                    </label>
                  ))}
                </div>
              </div>
              {libraryMatches.length === 0 ? (
                <p className="add-rep-library-empty">
                  {!showSides.white && !showSides.black
                    ? 'Tick White or Black to see openings.'
                    : query.trim()
                      ? `No openings match “${query.trim()}”.`
                      : 'No openings here yet.'}
                </p>
              ) : (
                <ul className="add-rep-premade-grid">
                  {libraryMatches.map((r) => (
                    <li key={r.id}>
                      <LibraryCard
                        opening={r}
                        isPicked={picked.includes(r.id)}
                        have={haveNames.has(r.name)}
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
                  <label htmlFor="add-rep-pgn">PGN</label>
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
                  <p className="add-rep-hint">A .pgn file fills in the PGN; a .json backup fills in everything.</p>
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
                      selected={selectedColor === 'white' ? 'White' : selectedColor === 'black' ? 'Black' : ''}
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
              : source === 'From Library' && picked.length > 1
                ? `Add ${picked.length} chapters`
                : 'Add to repertoire'}
          </button>
        </div>
      </form>
    </dialog>
  );
};
export default AddToRepertoireModal;
