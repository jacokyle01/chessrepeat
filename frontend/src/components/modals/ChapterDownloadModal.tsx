import React, { useEffect, useState } from 'react';
import { ArrowLeftIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import { pgnFromChapter } from '../../util/training';
import { downloadTextFile, repertoireAsJson } from '../../util/io';
import ToggleGroup from '../common/ToggleGroup';
import { fileStem } from './DownloadModal';
import './modals.css';
import './DownloadModal.css';

type ExportFormat = 'json' | 'pgn';

/**
 * Downloads one chapter (a chapter row's download button), as JSON (with
 * training progress) or PGN. Laid out like the whole-repertoire
 * DownloadModal, with the file named after the chapter to start with.
 */
const ChapterDownloadModal: React.FC<{ chapterId: string; onClose: () => void }> = ({ chapterId, onClose }) => {
  const chapter = useTrainerStore((s) => s.repertoire.find((c) => c.uuid === chapterId));
  const [format, setFormat] = useState<ExportFormat>('json');
  const [name, setName] = useState(chapter?.name ?? 'chapter');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!chapter) return null;

  const filename = `${fileStem(name, chapter.name || 'chapter')}.${format}`;
  const moves = chapter.enabledCount;

  const download = () => {
    if (format === 'pgn') {
      downloadTextFile(pgnFromChapter(chapter), filename, 'application/x-chess-pgn');
    } else {
      downloadTextFile(repertoireAsJson([chapter]), filename, 'application/json');
    }
    onClose();
  };

  return (
    <div className="modal-scrim" onClick={onClose}>
      <div
        className="modal-card modal-card-md download-card"
        role="dialog"
        aria-labelledby="chapter-download-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="download-topbar">
          <button type="button" className="download-back-btn" aria-label="Back" title="Back" onClick={onClose}>
            <ArrowLeftIcon />
          </button>
          <div className="modal-heading">
            <h2 id="chapter-download-title" className="modal-heading-title">
              Download chapter
            </h2>
            <p className="modal-heading-subtitle">
              {chapter.name} · {chapter.trainAs === 'white' ? 'White' : 'Black'} · {moves} move
              {moves === 1 ? '' : 's'}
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
            <span className="download-name-field">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onFocus={(e) => e.target.select()}
                placeholder={chapter.name}
                spellCheck={false}
                autoComplete="off"
              />
              <span className="download-name-ext">.{format}</span>
            </span>
          </label>

          <div className="download-footer">
            <button type="submit" className="download-submit">
              Download {filename}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChapterDownloadModal;
