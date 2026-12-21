import React, { useEffect, useState } from 'react';
import { ArrowLeftIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import { pgnFromRepertoire } from '../../util/training';
import { downloadTextFile, repertoireAsJson } from '../../util/io';
import ToggleGroup from '../common/ToggleGroup';
import './modals.css';
import './DownloadModal.css';

type ExportFormat = 'json' | 'pgn';

const DEFAULT_NAME = 'repertoire';

/** The typed name as a safe file stem: no path separators or characters
    filesystems reject, no extension of its own (the format adds that). */
export const fileStem = (name: string, fallback = DEFAULT_NAME) =>
  name
    .trim()
    .replace(/\.(json|pgn)$/i, '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
    .trim() || fallback;

/** Downloads the whole repertoire, as JSON (with training progress) or PGN. */
const DownloadModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const repertoire = useTrainerStore((state) => state.repertoire);
  const [format, setFormat] = useState<ExportFormat>('json');
  const [name, setName] = useState(DEFAULT_NAME);

  const canDownload = repertoire.length > 0;
  const filename = `${fileStem(name)}.${format}`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const download = () => {
    if (!canDownload) return;
    if (format === 'pgn') {
      downloadTextFile(pgnFromRepertoire(repertoire), filename, 'application/x-chess-pgn');
    } else {
      downloadTextFile(repertoireAsJson(repertoire), filename, 'application/json');
    }
    onClose();
  };

  return (
    <div className="modal-scrim" onClick={onClose}>
      <div
        className="modal-card modal-card-md download-card"
        role="dialog"
        aria-labelledby="download-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar, the same as the settings and add dialogs. */}
        <div className="download-topbar">
          <button type="button" className="download-back-btn" aria-label="Back" title="Back" onClick={onClose}>
            <ArrowLeftIcon />
          </button>
          <div className="modal-heading">
            <h2 id="download-title" className="modal-heading-title">
              Download repertoire
            </h2>
            <p className="modal-heading-subtitle">
              All {repertoire.length} chapter{repertoire.length === 1 ? '' : 's'}, saved to one file.
            </p>
          </div>
        </div>

        <form
          className="download-body"
          onSubmit={(e) => {
            e.preventDefault();
            download();
          }}
        >
          <div className="download-row">
            <span className="download-row-text">
              <span>Format</span>
              <span className="download-row-hint">
                {format === 'json' ? 'Keeps training progress' : 'Moves and comments only'}
              </span>
            </span>
            <ToggleGroup
              className="download-row-toggle"
              labels={['JSON', 'PGN']}
              selected={format === 'pgn' ? 'PGN' : 'JSON'}
              onChange={(val) => setFormat(val === 'PGN' ? 'pgn' : 'json')}
            />
          </div>

          <label className="download-name">
            <span className="download-name-label">File name</span>
            {/* the extension follows the format, so it sits outside the field */}
            <span className="download-name-field">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onFocus={(e) => e.target.select()}
                placeholder={DEFAULT_NAME}
                spellCheck={false}
                autoComplete="off"
              />
              <span className="download-name-ext">.{format}</span>
            </span>
          </label>

          <div className="download-footer">
            <button type="submit" disabled={!canDownload} className="download-submit">
              {canDownload ? `Download ${filename}` : 'Nothing to download yet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DownloadModal;
