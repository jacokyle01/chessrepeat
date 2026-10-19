import React, { useEffect, useState } from 'react';
import { ArrowLeftIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import { pgnFromChapter, pgnFromRepertoire } from '../../util/training';
import { downloadTextFile, repertoireAsJson } from '../../util/io';
import ToggleGroup from '../common/ToggleGroup';
import './modals.css';
import './DownloadModal.css';

type DownloadScope = 'repertoire' | 'chapter';
type ExportFormat = 'json' | 'pgn';

const DownloadModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const repertoire = useTrainerStore((state) => state.repertoire);
  const selectedChapterId = useTrainerStore((state) => state.selectedChapterId);
  const chapter = repertoire.find((c) => c.uuid === selectedChapterId);

  const [scope, setScope] = useState<DownloadScope>('repertoire');
  const [format, setFormat] = useState<ExportFormat>('json');

  const canDownloadChapter = !!chapter;
  const canDownloadRepertoire = repertoire.length > 0;
  const canDownload = scope === 'repertoire' ? canDownloadRepertoire : canDownloadChapter;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filename = `${scope === 'chapter' && chapter ? chapter.name : 'repertoire'}.${format}`;

  const download = () => {
    if (!canDownload) return;

    if (scope === 'chapter' && chapter) {
      if (format === 'pgn') {
        downloadTextFile(pgnFromChapter(chapter), filename, 'application/x-chess-pgn');
      } else {
        downloadTextFile(repertoireAsJson([chapter]), filename, 'application/json');
      }
    } else if (scope === 'repertoire') {
      if (format === 'pgn') {
        downloadTextFile(pgnFromRepertoire(repertoire), filename, 'application/x-chess-pgn');
      } else {
        downloadTextFile(repertoireAsJson(repertoire), filename, 'application/json');
      }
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
          <button
            type="button"
            className="download-back-btn"
            aria-label="Back"
            title="Back"
            onClick={onClose}
          >
            <ArrowLeftIcon />
          </button>
          <span id="download-title" className="download-title">
            Download
          </span>
        </div>

        <div className="download-body">
          <div className="download-row">
            <span className="download-row-text">
              <span>Download</span>
              <span className="download-row-hint">
                {scope === 'chapter'
                  ? chapter?.name || 'No chapter selected'
                  : `${repertoire.length} chapter${repertoire.length !== 1 ? 's' : ''}`}
              </span>
            </span>
            <ToggleGroup
              className="download-row-toggle"
              labels={['Repertoire', 'Chapter']}
              selected={scope === 'chapter' ? 'Chapter' : 'Repertoire'}
              disabledLabels={[
                ...(canDownloadRepertoire ? [] : ['Repertoire']),
                ...(canDownloadChapter ? [] : ['Chapter']),
              ]}
              onChange={(val) => setScope(val === 'Chapter' ? 'chapter' : 'repertoire')}
            />
          </div>

          <div className="download-row">
            <span className="download-row-text">
              <span>Format</span>
              <span className="download-row-hint">
                {format === 'json' ? 'Keeps training progress' : 'Moves only'}
              </span>
            </span>
            <ToggleGroup
              className="download-row-toggle"
              labels={['JSON', 'PGN']}
              selected={format === 'pgn' ? 'PGN' : 'JSON'}
              onChange={(val) => setFormat(val === 'PGN' ? 'pgn' : 'json')}
            />
          </div>
        </div>

        <div className="download-footer">
          <button onClick={download} type="button" disabled={!canDownload} className="download-submit">
            Download {filename}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DownloadModal;
