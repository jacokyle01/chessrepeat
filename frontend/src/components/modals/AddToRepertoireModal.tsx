import React, { useState } from 'react';
import { ArrowLeftIcon, CloudAlertIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import { chapterFromImport, chapterFromPgn } from '../../util/io';
import { pgnFromChapter } from '../../util/training';
import { useAuthStore } from '../../store/auth';
import { Chapter } from '../../types/training';
import ToggleGroup from '../common/ToggleGroup';
import './modals.css';
import './AddToRepertoireModal.css';

type Side = 'white' | 'black';

// A JSON backup that filled in the form: its chapters as exported, and the PGN
// the first one was written out as. As long as the PGN and side are left as
// filled in, the chapters are added as-is so their training progress survives.
type LoadedBackup = { chapters: any[]; pgn: string };

const AddToRepertoireModal: React.FC = () => {
  const setShowModal = useTrainerStore((s) => s.setShowingAddToRepertoireMenu);
  const addNewChapter = useTrainerStore((s) => s.addNewChapter);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  return (
    <dialog open className="modal-dialog modal-dialog-lg add-rep-dialog">
      <div className="add-rep-topbar">
        <button type="button" className="add-rep-back-btn" aria-label="Back" title="Back" onClick={close}>
          <ArrowLeftIcon />
        </button>
        <span className="add-rep-title">Add to repertoire</span>
      </div>

      {/* Body — scrolls under the top bar, with the submit pinned below it so
          the primary action stays reachable on short viewports. */}
      <form onSubmit={handleSubmit} className="add-rep-form">
        <div className="add-rep-body">
          <div className="add-rep-field">
            <label htmlFor="add-rep-name">Name</label>
            <input
              id="add-rep-name"
              className="add-rep-input"
              placeholder="e.g. Sicilian Najdorf"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="add-rep-field">
            <label htmlFor="add-rep-pgn">PGN</label>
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
                This backup has {extraChapters} more chapter{extraChapters === 1 ? '' : 's'}, which will be
                added too.
              </p>
            )}
          </div>

          <div className="add-rep-row">
            <span>Train as</span>
            <ToggleGroup
              className="add-rep-row-toggle"
              labels={['White', 'Black']}
              selected={selectedColor === 'white' ? 'White' : selectedColor === 'black' ? 'Black' : ''}
              onChange={(val) => setSelectedColor(val === 'White' ? 'white' : 'black')}
            />
          </div>

          {!isLoggedIn && (
            <div className="add-rep-signed-out">
              <CloudAlertIcon />
              <p>
                You're using chessrepeat signed out.{' '}
                <button type="button" onClick={openLogin}>
                  Log in
                </button>{' '}
                to save your repertoire to the cloud and train anywhere.
              </p>
            </div>
          )}
        </div>

        <div className="add-rep-footer">
          <button type="submit" disabled={!selectedColor || isSubmitting} className="add-rep-primary-btn">
            {isSubmitting ? 'Adding…' : 'Add to repertoire'}
          </button>
        </div>
      </form>
    </dialog>
  );
};
export default AddToRepertoireModal;
