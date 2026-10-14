import React, { useRef, useState } from 'react';
import { ArrowLeftIcon, CheckCircle2, CloudAlertIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import { useThemeStore } from '../../store/theme';
import { chapterFromImport, chapterFromPgn } from '../../util/io';
import { useAuthStore } from '../../store/auth';
import { PREMADE_REPERTOIRES } from '../../data/premadeRepertoires';
import SegmentedControl from '../common/SegmentedControl';
import ToggleGroup from '../common/ToggleGroup';
import { kingFor } from '../repertoire/Repertoire';
import './modals.css';
import './AddToRepertoireModal.css';

type ImportTab = 'pgn' | 'premade' | 'json';
type Side = 'white' | 'black';

const AddToRepertoireModal: React.FC = () => {
  const setShowModal = useTrainerStore((s) => s.setShowingAddToRepertoireMenu);
  const addNewChapter = useTrainerStore((s) => s.addNewChapter);
  const isDark = useThemeStore((s) => s.theme === 'dark');

  const [tab, setTab] = useState<ImportTab>('pgn');

  // PGN refs/state
  const [selectedColor, setSelectedColor] = useState<Side | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const pgnRef = useRef<HTMLTextAreaElement>(null);

  // Premade state
  const [premadeId, setPremadeId] = useState<string | null>(null);
  const premade = PREMADE_REPERTOIRES.find((r) => r.id === premadeId);

  // JSON refs/state
  const jsonFileRef = useRef<HTMLInputElement>(null);
  const [jsonText, setJsonText] = useState<string>(''); // stored but never displayed
  const [jsonFilename, setJsonFilename] = useState<string>('');
  const [jsonLoaded, setJsonLoaded] = useState(false);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [isImportingJson, setIsImportingJson] = useState(false);

  // Whether this chapter will be saved locally or to the server
  const isLoggedIn = useAuthStore().isAuthenticated();
  const openLogin = useAuthStore((s) => s.openLogin);

  const SignedOutNotice = () => (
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
  );

  const resetJsonState = () => {
    setJsonText('');
    setJsonFilename('');
    setJsonLoaded(false);
    setJsonError(null);
    if (jsonFileRef.current) jsonFileRef.current.value = '';
  };

  const close = () => {
    resetJsonState();
    setShowModal(false);
  };

  const handleSubmitPgn = (e: React.FormEvent) => {
    e.preventDefault();

    const name = nameRef.current?.value || '';
    const pgn = pgnRef.current?.value || '';
    const color = selectedColor || 'white';

    const chapter = chapterFromPgn(pgn, color, name);
    // chapterFromPgn alerts and returns null on a parse error; keep the
    // modal open so the user can fix the PGN rather than silently closing.
    if (!chapter) return;
    addNewChapter(chapter);
    setShowModal(false);
  };

  const handleSubmitPremade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!premade) return;
    const chapter = chapterFromPgn(premade.pgn, premade.trainAs, premade.name);
    if (!chapter) return;
    addNewChapter(chapter);
    setShowModal(false);
  };

  const handlePgnFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (pgnRef.current) pgnRef.current.value = String(reader.result ?? '');
    };
    reader.readAsText(file);
  };

  //TODO dont need all this
  const handleJsonFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // basic UX: ensure it "looks like" json
    const isJson = file.type === 'application/json' || file.name.toLowerCase().endsWith('.json');
    if (!isJson) {
      setJsonError('Please choose a .json file.');
      setJsonLoaded(false);
      setJsonText('');
      setJsonFilename('');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '').trim();
      setJsonError(null);
      setJsonFilename(file.name);

      // validate parse now so user gets immediate feedback
      try {
        JSON.parse(text);
        setJsonText(text);
        setJsonLoaded(true);
      } catch {
        setJsonText('');
        setJsonLoaded(false);
        setJsonError('That file is not valid JSON.');
      }
    };
    reader.onerror = () => {
      setJsonText('');
      setJsonLoaded(false);
      setJsonFilename('');
      setJsonError('Failed to read file.');
    };
    reader.readAsText(file);
  };

  const handleImportJson = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmed = jsonText.trim();
    if (!trimmed) {
      setJsonError('Choose a .json file first.');
      return;
    }

    setJsonError(null);
    setIsImportingJson(true);

    try {
      const parsed = JSON.parse(trimmed);
      for (const chapter of parsed.chapters) {
        // Assign a fresh uuid so imported chapters never collide with
        // existing ones (exports strip the uuid).
        await addNewChapter(chapterFromImport(chapter));
      }
      resetJsonState();
      setShowModal(false);
    } catch (err: any) {
      setJsonError(err?.message ?? 'Failed to import JSON backup.');
    } finally {
      setIsImportingJson(false);
    }
  };

  return (
    <dialog open className="modal-dialog modal-dialog-lg add-rep-dialog">
      {/* Top bar, the same as the settings dialog: back out, then the source
          picker drawn like the Edit / Learn / Recall picker. */}
      <div className="add-rep-topbar">
        <button type="button" className="add-rep-back-btn" aria-label="Back" title="Back" onClick={close}>
          <ArrowLeftIcon />
        </button>
        <SegmentedControl<ImportTab>
          className="add-rep-tabs"
          ariaLabel="Import from"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'pgn', label: 'PGN' },
            { value: 'premade', label: 'Premade' },
            { value: 'json', label: 'Backup' },
          ]}
        />
      </div>

      {/* Body — scrolls under the top bar, with the submit pinned below it so
          the primary action stays reachable on short viewports. */}
      {tab === 'pgn' && (
        <form onSubmit={handleSubmitPgn} className="add-rep-form">
          <div className="add-rep-body">
            <div className="add-rep-field">
              <label htmlFor="add-rep-name">Name</label>
              <input id="add-rep-name" ref={nameRef} className="add-rep-input" placeholder="e.g. Sicilian Najdorf" />
            </div>

            <div className="add-rep-field">
              <label htmlFor="add-rep-pgn">PGN</label>
              <textarea
                id="add-rep-pgn"
                ref={pgnRef}
                rows={4}
                placeholder={'Paste PGN…\ne.g. 1. d4 d5 2. c4 c6'}
                className="add-rep-input add-rep-pgn-input"
              />
              <input
                type="file"
                accept=".txt,.pgn"
                onChange={handlePgnFileChange}
                className="add-rep-file-input"
                aria-label="Upload a PGN file"
              />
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
            {!isLoggedIn && <SignedOutNotice />}
          </div>

          <div className="add-rep-footer">
            <button type="submit" disabled={!selectedColor} className="add-rep-primary-btn">
              Add to repertoire
            </button>
          </div>
        </form>
      )}

      {tab === 'premade' && (
        <form onSubmit={handleSubmitPremade} className="add-rep-form">
          <div className="add-rep-body">
            <p className="add-rep-intro">Start from a ready-made opening. You can edit it once it's added.</p>

            <div className="add-rep-premade-list" role="radiogroup" aria-label="Premade repertoires">
              {PREMADE_REPERTOIRES.map((r) => {
                const King = kingFor(r.trainAs, isDark);
                const isSelected = r.id === premadeId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setPremadeId(r.id)}
                    className={`add-rep-premade ${isSelected ? 'is-selected' : ''}`}
                  >
                    <span className="add-rep-premade-king" title={`Trained as ${r.trainAs}`}>
                      <King />
                    </span>
                    <span className="add-rep-premade-text">
                      <span className="add-rep-premade-name">{r.name}</span>
                      <span className="add-rep-premade-desc">{r.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {!isLoggedIn && <SignedOutNotice />}
          </div>

          <div className="add-rep-footer">
            <button type="submit" disabled={!premade} className="add-rep-primary-btn">
              {premade ? `Add ${premade.name}` : 'Pick a repertoire'}
            </button>
          </div>
        </form>
      )}

      {tab === 'json' && (
        <form onSubmit={handleImportJson} className="add-rep-form">
          <div className="add-rep-body">
            <p className="add-rep-intro">
              Restore a repertoire or chapter you've previously downloaded as JSON.
            </p>

            <div className="add-rep-field">
              <label htmlFor="add-rep-json">File (.json)</label>
              <input
                id="add-rep-json"
                ref={jsonFileRef}
                type="file"
                accept="application/json,.json"
                onChange={handleJsonFileChange}
                className="add-rep-file-input"
              />

              {/* Loaded indicator (no content preview) */}
              <div className="add-rep-json-status">
                {jsonLoaded ? (
                  <div className="add-rep-json-loaded">
                    <CheckCircle2 />
                    <strong>Loaded</strong>
                    {jsonFilename ? <span className="add-rep-json-filename">— {jsonFilename}</span> : null}
                  </div>
                ) : (
                  <div className="add-rep-json-idle">No file loaded yet.</div>
                )}
              </div>
            </div>

            {jsonError ? <div className="add-rep-json-error">{jsonError}</div> : null}
            {!isLoggedIn && <SignedOutNotice />}
          </div>

          <div className="add-rep-footer add-rep-json-actions">
            <button type="button" onClick={resetJsonState} className="add-rep-secondary-btn">
              Clear
            </button>
            <button type="submit" disabled={isImportingJson || !jsonLoaded} className="add-rep-primary-btn">
              {isImportingJson ? 'Importing…' : 'Import'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
};
export default AddToRepertoireModal;
