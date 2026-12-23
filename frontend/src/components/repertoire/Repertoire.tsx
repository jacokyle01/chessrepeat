//TODO repertoire and repertoire section in same file

import { kingFor } from '../common/sideKing';
import {
  ArrowLeftIcon,
  BookOpenIcon,
  ChartColumn,
  BookPlus,
  DownloadIcon,
  FilePlus2Icon,
  Globe,
  LucideCloudOff,
  LucideCloudUpload,
  LucideRepeat,
  LucideRepeat2,
  LucideUpload,
  PlusIcon,
  SquareArrowOutUpRightIcon,
  Settings,
} from 'lucide-react';
import { useStore } from 'zustand';
import { isExampleChapterName, useTrainerStore } from '../../store/state';
import DownloadModal from '../modals/DownloadModal';
import ChapterDownloadModal from '../modals/ChapterDownloadModal';
import EditChapterModal from '../modals/EditChapterModal';
import ChapterStatsModal from './ChapterStatsModal';
import ProgressBreakdown from '../common/ProgressBreakdown';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Chapter } from '../../types/training';
import { useAuthStore } from '../../store/auth';
import { useThemeStore } from '../../store/theme';
import { dueCount } from '../../util/userCard';
import { viewUserRepertoire } from '../../services/collaborators';
import { useMediaQuery, PHONE_QUERY } from '../../hooks/useMediaQuery';
import BeckonLine from '../common/BeckonLine';
import './Repertoire.css';


/**
 * Once the example chapter has been studied dry, the next step is bringing in
 * your own openings: the line around Study moves over to the add button.
 */
const usePromptAdd = () =>
  useTrainerStore((s) => {
    const chapter = s.repertoire.find((c) => c.uuid === s.selectedChapterId);
    return s.trainingMethod === 'study' && s.userTip === 'empty' && isExampleChapterName(chapter?.name);
  });

const pct = (count: number, total: number) => (total ? Math.min(count / total, 1) * 100 : 0);

const MoveCount = ({ entry }: { entry: Chapter }) => (
  <span className="chapter-move-count">
    {entry.enabledCount} move{entry.enabledCount === 1 ? '' : 's'}
  </span>
);

/**
 * The chapter's progress as a small blue rectangular bar: the share of moves
 * that aren't due (new moves count as due), so a full bar means nothing to
 * study.
 */
// Roughly the hover line's width, to decide whether it fits to the left.
const BREAKDOWN_WIDTH = 240;

const ChapterProgress = ({ entry }: { entry: Chapter }) => {
  const due = dueCount(entry);
  const share = entry.enabledCount ? 100 - pct(due, entry.enabledCount) : 0;
  // Hovering opens the same line the board's progress bar shows. The
  // card is portalled to <body> and placed from the chart's rect — inside the
  // list it would be clipped by the scroll container. It opens to the left
  // (the chart sits at the row's right end) unless there's no room.
  const [anchor, setAnchor] = useState<DOMRect | null>(null);

  // the rect goes stale as soon as the list scrolls, so drop the card then
  useEffect(() => {
    if (!anchor) return;
    const hide = () => setAnchor(null);
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [anchor]);

  const left = anchor && anchor.left - BREAKDOWN_WIDTH - 8 > 0;

  return (
    <>
      <span
        className="chapter-progress"
        role="img"
        aria-label={`${due} due of ${entry.enabledCount} moves`}
        onMouseEnter={(e) => setAnchor(e.currentTarget.getBoundingClientRect())}
        onMouseLeave={() => setAnchor(null)}
      >
        <span className="chapter-bar" aria-hidden="true">
          <span className="chapter-bar-fill" style={{ width: `${share}%` }} />
        </span>
      </span>
      {anchor &&
        createPortal(
          <div
            className={`chapter-progress-tooltip progress-card ${left ? 'is-left' : 'is-right'}`}
            style={
              {
                '--anchor-x': `${left ? anchor.left : anchor.right}px`,
                '--anchor-y': `${anchor.top + anchor.height / 2}px`,
              } as React.CSSProperties
            }
          >
            <ProgressBreakdown counts={entry} />
          </div>,
          document.body,
        )}
    </>
  );
};

export const ChapterRow = ({ entry, index, onChosen }: { entry: Chapter; index: number; onChosen?: () => void }) => {
  const isDark = useThemeStore((s) => s.theme === 'dark');
  const setSelectedChapterId = useStore(useTrainerStore, (s) => s.setSelectedChapterId);
  const clearChapterContext = useTrainerStore((s) => s.clearChapterContext);
  const updateDueCounts = useTrainerStore().updateDueCounts;
  const selectedChapterId = useTrainerStore().selectedChapterId;
  // Rename / delete live in a modal opened from the gear at the end of the
  // row; the download button beside it opens this chapter's download modal.
  const [editing, setEditing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [showingStats, setShowingStats] = useState(false);
  const isSelected = selectedChapterId === entry.uuid;
  const SideKing = kingFor(entry.trainAs, isDark);

  //TODO dont change if already on this chapter..
  //TODO dont clear all chapter context? maybe dont change trainingMethod
  const handleChangeChapter = () => {
    setSelectedChapterId(entry.uuid);
    clearChapterContext();
    updateDueCounts();
    onChosen?.();
  };

  useEffect(() => {
    if (!editing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditing(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [editing]);

  return (
    <>
      <div
        id="chapter-wrap"
        onClick={handleChangeChapter}
        className={`chapter-row ${isSelected ? 'is-selected' : ''}`}
      >
        {/* Each piece is a cell of the list's grid (a subgrid per row), so
            the name column is as wide as the longest name and every row's
            progress bar lines up right after it. */}
        <div className="chapter">
          <span className="chapter-index">{index + 1}</span>
          {/* The same way a chess diagram distinguishes the two sides — which
              glyph means which flips with the theme, see kingFor. */}
          <span className="chapter-side" title={`Trained as ${entry.trainAs}`}>
            <SideKing />
          </span>
          <h3 className={`chapter-name ${isSelected ? 'is-selected' : ''}`}>{entry.name}</h3>
          <ChapterProgress entry={entry} />
          <MoveCount entry={entry} />

          <div className="chapter-menu" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="chapter-menu-btn"
              aria-haspopup="dialog"
              aria-label="Chapter stats"
              title="Chapter stats"
              onClick={() => setShowingStats(true)}
            >
              <ChartColumn width={16} height={16} />
            </button>
            <button
              type="button"
              className="chapter-menu-btn"
              aria-haspopup="dialog"
              aria-label="Download chapter"
              title="Download chapter"
              onClick={() => setDownloading(true)}
            >
              <DownloadIcon width={16} height={16} />
            </button>
            <button
              type="button"
              className="chapter-menu-btn"
              aria-haspopup="dialog"
              aria-label="Chapter settings"
              title="Chapter settings"
              onClick={() => setEditing(true)}
            >
              <Settings width={16} height={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Portalled to <body>: inside the list it would sit in the scroll
          container, and on phones inside the picker's scrim. */}
      {editing &&
        createPortal(
          <>
            <div className="modal-backdrop modal-backdrop-settings" onClick={() => setEditing(false)} />
            <EditChapterModal chapterId={entry.uuid} onClose={() => setEditing(false)} />
          </>,
          document.body,
        )}
      {showingStats &&
        createPortal(
          <>
            <div className="modal-backdrop modal-backdrop-settings" onClick={() => setShowingStats(false)} />
            <ChapterStatsModal chapterId={entry.uuid} onClose={() => setShowingStats(false)} />
          </>,
          document.body,
        )}
      {downloading &&
        createPortal(
          <ChapterDownloadModal chapterId={entry.uuid} onClose={() => setDownloading(false)} />,
          document.body,
        )}
    </>
  );
};

type RepertoireProps = {
  onOpenCollaborators?: () => void;
};

type PanelProps = RepertoireProps & {
  /** Set when the panel is the phone picker's modal: the header's book icon
      becomes a back arrow that closes it, and choosing a chapter closes it. */
  onClose?: () => void;
};

const RepertoirePanel: React.FC<PanelProps> = ({ onOpenCollaborators, onClose }) => {
  const whiteEntries: Chapter[] = [];
  const blackEntries: Chapter[] = [];

  const repertoire = useTrainerStore().repertoire;
  const repertoireAuthor = useTrainerStore().repertoireAuthor;
  const setShowingAddToRepertoireMenu = useTrainerStore((s) => s.setShowingAddToRepertoireMenu);
  const isAuth = useAuthStore().isAuthenticated(); // TODO don't use auth state to keep track of network connection
  const authUsername = useAuthStore().user?.username;
  const viewingOther = !!repertoireAuthor && !!authUsername && repertoireAuthor !== authUsername;
  const title = viewingOther ? `${repertoireAuthor}'s repertoire` : 'Repertoire';

  const [isDownloadOpen, setIsDownloadOpen] = useState(false);

  const isEmpty = repertoire.length === 0;
  const promptAdd = usePromptAdd();

  repertoire.forEach((entry) => {
    if (entry.trainAs == 'white') whiteEntries.push(entry);
    else blackEntries.push(entry);
  });

  return (
    <div id="repertoire" className={`repertoire-card ${onClose ? 'is-picker' : ''}`}>
      {/* fixed header */}
      <div className="panel-header">
        {viewingOther && authUsername ? (
          <button
            type="button"
            onClick={() => void viewUserRepertoire(authUsername)}
            aria-label="Back to my repertoire"
            title="Back to my repertoire"
            className="panel-icon repertoire-back-btn"
          >
            <ArrowLeftIcon />
          </button>
        ) : onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            title="Back"
            className="panel-icon repertoire-back-btn"
          >
            <ArrowLeftIcon />
          </button>
        ) : (
          <div id="reperoire-icon-wrap" className="panel-icon">
            <BookOpenIcon />
          </div>
        )}
        <div className="panel-titles">
          <span className="panel-title">{title}</span>
          <span className="panel-subtitle">
            {repertoire.length} chapter{repertoire.length === 1 ? '' : 's'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowingAddToRepertoireMenu(true)}
          aria-label="Add to repertoire"
          title="Add to repertoire"
          className="panel-action repertoire-add-btn"
        >
          <LucideUpload size={18} />
          <span className="chapter-btn-label">add</span>
          {(isEmpty || promptAdd) && <BeckonLine />}
        </button>

        <button
          type="button"
          onClick={() => setIsDownloadOpen(true)}
          disabled={isEmpty}
          aria-label="Download repertoire"
          title="Download repertoire"
          className="panel-action"
        >
          <DownloadIcon />
          <span className="chapter-btn-label">download</span>
        </button>

        {/* Sharing is a repertoire action, so it sits with the other two rather
            than up in the app bar. */}
        {isAuth && onOpenCollaborators && (
          <button
            type="button"
            onClick={onOpenCollaborators}
            aria-label="Share repertoire"
            title="Share repertoire"
            className="panel-action"
          >
            <Globe />
            <span className="chapter-btn-label">sharing</span>
          </button>
        )}
        {isAuth ? (
          <span className="repertoire-sync repertoire-sync-online" title="Synced">
            <LucideCloudUpload size={18} />
          </span>
        ) : (
          <span className="repertoire-sync repertoire-sync-offline" title="Offline — changes not synced">
            <LucideCloudOff size={18} />
          </span>
        )}
      </div>

      {/* ONLY THIS SCROLLS */}
      <div id="repertoire-wrap" className="repertoire-scroll repertoire-list">
        {/* One list rather than a section per side: each row carries its own
            king, so the white chapters simply come first. */}
        <div className="repertoire-group">
          {[...whiteEntries, ...blackEntries].map((entry, index) => (
            <ChapterRow key={entry.uuid} entry={entry} index={index} onChosen={onClose} />
          ))}
        </div>
      </div>

      {isDownloadOpen && <DownloadModal onClose={() => setIsDownloadOpen(false)} />}
    </div>
  );
};

/**
 * The repertoire panel. On phones it collapses to a single bar naming the
 * selected chapter; tapping it opens the full panel as a modal to choose
 * another (or add, download, share, rename, delete).
 */
const Repertoire: React.FC<RepertoireProps> = (props) => {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [pickerOpen, setPickerOpen] = useState(false);

  // leaving the phone layout with the picker up would strand it open
  useEffect(() => {
    if (!isPhone) setPickerOpen(false);
  }, [isPhone]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [pickerOpen]);

  if (!isPhone) return <RepertoirePanel {...props} />;

  return (
    <>
      <CurrentChapterBar onOpen={() => setPickerOpen(true)} />
      {pickerOpen && (
        <div className="modal-scrim repertoire-picker-scrim" onClick={() => setPickerOpen(false)}>
          <div className="repertoire-picker" onClick={(e) => e.stopPropagation()}>
            <RepertoirePanel {...props} onClose={() => setPickerOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
};

/**
 * Phone stand-in for the panel: the selected chapter, with a pop-out button
 * in the header icon's place to open the full repertoire (to choose another
 * chapter) and a button to add to it.
 */
const CurrentChapterBar = ({ onOpen }: { onOpen: () => void }) => {
  const isDark = useThemeStore((s) => s.theme === 'dark');
  const repertoire = useTrainerStore((s) => s.repertoire);
  const selectedChapterId = useTrainerStore((s) => s.selectedChapterId);
  const setShowingAddToRepertoireMenu = useTrainerStore((s) => s.setShowingAddToRepertoireMenu);
  const chapter = repertoire.find((c) => c.uuid === selectedChapterId);
  const SideKing = chapter ? kingFor(chapter.trainAs, isDark) : null;
  const isEmpty = repertoire.length === 0;
  const promptAdd = usePromptAdd();

  return (
    <div className="repertoire-current">
      <button
        type="button"
        className="panel-icon repertoire-back-btn"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-label="View repertoire"
        title="View repertoire"
      >
        <SquareArrowOutUpRightIcon />
      </button>
      <span className="repertoire-current-text">
        <span className="repertoire-current-name">
          <span className="chapter-label">
            {SideKing && (
              <span className="chapter-side" title={`Trained as ${chapter!.trainAs}`}>
                <SideKing />
              </span>
            )}
            <span className="repertoire-current-title">{chapter ? chapter.name : 'No chapter selected'}</span>
            {chapter && <MoveCount entry={chapter} />}
          </span>
          {chapter && <ChapterProgress entry={chapter} />}
        </span>
      </span>
      <button
        type="button"
        className="panel-action repertoire-add-btn"
        onClick={() => setShowingAddToRepertoireMenu(true)}
        aria-label="Add to repertoire"
        title="Add to repertoire"
      >
        <LucideUpload size={18} />
        <span>add</span>
        {(isEmpty || promptAdd) && <BeckonLine />}
      </button>
    </div>
  );
};

export default Repertoire;