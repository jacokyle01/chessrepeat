import { ReactNode, useEffect, useState } from 'react';
import { useTrainerStore } from '../store/state';
import { GraduationCapIcon, HistoryIcon, LucideRepeat2, MousePointer, XIcon } from 'lucide-react';
import { Explorer } from './Explorer';
import { Chapter } from '../types/training';
import { forEachNode } from '../util/tree';
import { userCard } from '../util/userCard';
import { formatDuration } from '../util/time';
import San from './common/San';
import './UserTip.css';

type TipAction = {
  label: ReactNode;
  onClick: () => void;
};

type TipProps = {
  icon: ReactNode;
  title: ReactNode;
  description: ReactNode;
  titleClassName?: string;
  descriptionClassName?: string;
  /** extra class on the icon wrapper, for tips whose glyph is sized differently */
  iconClassName?: string;
  actions?: TipAction[];
  grayIcon?: boolean;
  className?: string;
};

const Tip = ({
  icon,
  title,
  description,
  titleClassName = 'tip-title',
  descriptionClassName = 'tip-description',
  iconClassName = '',
  actions,
  grayIcon = true,
  className = '',
}: TipProps) => (
  <div className={`tip ${className}`}>
    <div className="tip-main">
      <div className="tip-icon-slot">
        <div className={`tip-icon ${grayIcon ? 'is-boxed' : ''} ${iconClassName}`}>{icon}</div>
      </div>
      <div className="tip-text">
        <span className={titleClassName}>{title}</span>
        <span className={descriptionClassName}>{description}</span>
      </div>
    </div>

    {actions && actions.length > 0 && (
      <div className="tip-actions">
        {actions.map((action, i) => (
          <button key={i} className="tip-action" onClick={action.onClick}>
            {action.label}
          </button>
        ))}
      </div>
    )}
  </div>
);

// Keyed on the shake count so each bump remounts the tip and replays the
// animation; 0 (never bumped) doesn't shake on first render.
const EmptyRepertoire = () => {
  const tipShake = useTrainerStore((s) => s.tipShake);
  return (
    <Tip
      key={tipShake}
      className={tipShake ? 'tip-shake' : ''}
      icon={<GraduationCapIcon />}
      title="Repertoire is empty"
      description={'Add to repertoire to begin training'}
    />
  );
};

const Unselected = () => (
  <Tip
    icon={<MousePointer />}
    title="No training mode selected"
    description="Click Study to start training"
    descriptionClassName="tip-description-small"
  />
);

// When the chapter's next card falls due, or null if no enabled move has one.
const nextDueAt = (chapter: Chapter): number | null => {
  let next: number | null = null;
  forEachNode(chapter.root, (node) => {
    if (!node.data.enabled) return;
    const card = userCard(node.data);
    if (!card) return;
    const due = new Date(card.due).getTime();
    if (next === null || due < next) next = due;
  });
  return next;
};

// Longest wait we'll hold a timer for; past this the tip just says when.
const MAX_WAKE_MS = 24 * 60 * 60 * 1000;

/**
 * Study has run dry: say when the next move falls due, and pick it up on its
 * own once it does so the board doesn't sit idle.
 */
const NothingToStudy = ({ chapter }: { chapter: Chapter }) => {
  const setNextTrainable = useTrainerStore((s) => s.setNextTrainablePosition);
  const updateDueCounts = useTrainerStore((s) => s.updateDueCounts);
  const [now, setNow] = useState(() => Date.now());
  const next = nextDueAt(chapter);

  // keep the "in N min" current
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (next === null) return;
    const wait = next - Date.now();
    if (wait > MAX_WAKE_MS) return;
    const id = setTimeout(
      () => {
        updateDueCounts();
        setNextTrainable();
      },
      Math.max(wait, 0) + 500,
    );
    return () => clearTimeout(id);
  }, [next, setNextTrainable, updateDueCounts]);

  return (
    <Tip
      icon={<XIcon />}
      iconClassName="tip-icon-small"
      title="Nothing left to study"
      description={
        next === null
          ? 'Try modifying settings'
          : next <= now
            ? // due already, but deeper than the search reaches
              'Due moves are past "Max moves to consider" — raise it in settings'
            : `Next move due in ${formatDuration((next - now) / 1000)}`
      }
      titleClassName="tip-title-muted"
      descriptionClassName="tip-description-small"
    />
  );
};

export const UserTip = () => {
  const { userTip, repertoire, selectedChapterId, trainingMethod, trainableContext, lastGuess } =
    useTrainerStore();
  const train = useTrainerStore((s) => s.train);
  const setNextTrainable = useTrainerStore((s) => s.setNextTrainablePosition);
  const makeMove = useTrainerStore((s) => s.makeMove);
  const setUserTip = useTrainerStore((s) => s.setUserTip);

  if (repertoire.length == 0) return <EmptyRepertoire />;
  if (!trainingMethod) return <Unselected />;
  // In edit mode the coaching tip is irrelevant; surface the opening
  // explorer for the currently selected position instead. The Explorer
  // tracks selectedNode itself (useExplorer) and refetches on change.
  if (trainingMethod == 'edit') {
    return <Explorer />;
  }

  const chapter = repertoire.find((c) => c.uuid === selectedChapterId);
  if (!chapter) return null;
  const san = trainableContext?.targetMove?.data.san;
  const isWhite = chapter.trainAs == 'white';
  const plays = (
    <>
      {isWhite ? 'White' : 'Black'} plays <San san={san} />
    </>
  );
  switch (userTip) {
    case 'recall':
      return (
        <Tip
          icon={<HistoryIcon />}
          title="Play the move"
          description={`What does ${isWhite ? 'White' : 'Black'} play here?`}
        />
      );
    case 'learn':
      return (
        <Tip
          icon={<GraduationCapIcon />}
          title="Play the move"
          description={plays}
        />
      );
    case 'empty':
      return <NothingToStudy chapter={chapter} />;
    case 'alternate':
      return (
        <Tip
          icon={<LucideRepeat2 color={'gold'} />}
          iconClassName="tip-icon-alternate"
          title={
            <>
              <San san={lastGuess} /> is an alternate move
            </>
          }
          description="Try playing a different move"
          grayIcon={false}
        />
      );
    case 'fail':
      return (
        <Tip
          icon={<XIcon />}
          title={
            <>
              <San san={lastGuess} /> is incorrect
            </>
          }
          description={plays}
          actions={[
            {
              label: 'CONTINUE',
              onClick: () => {
                train(false);
                setNextTrainable();
              },
            },
            {
              label: 'UNDO',
              onClick: () => setUserTip('recall'),
            },
            {
              label: (
                <>
                  ADD <span className="tip-action-move">
                    <San san={lastGuess} />
                  </span>
                </>
              ),
              onClick: () => {
                makeMove(lastGuess);
                setUserTip('recall');
              },
            },
          ]}
        />
      );
    default:
      return <div>Other</div>;
  }
};
