//TODO better solution for syncing chessground state w/ react store state

import React, { useState } from 'react';
import { Chessground } from './components/Chessground';
import Controls from './components/TrainingControls';
import MobileCommentPopout from './components/MobileCommentPopout';
import CopyFenButton from './components/CopyFenButton';

import { useCallback, useEffect, useRef } from 'react';
import Repertoire from './components/repertoire/Repertoire';
import { ChildNode } from 'chessops/pgn';
import { Chess } from 'chessops';
import { chessgroundMove } from 'chessops/compat';
import { initial } from 'chessground/fen';
import { DrawShape } from 'chessground/draw';
import { Key, MoveMetadata } from 'chessground/types';
import { useTrainerStore } from './store/state';
import { UserTip } from './components/UserTip';
import Schedule from './components/MemorySchedule';
import AddToRepertoireModal from './components/modals/AddToRepertoireModal';
import PgnControls from './components/pgn/TreeControls';
import PgnTree from './components/pgn/Tree';
import { INITIAL_BOARD_FEN, INITIAL_FEN, parseFen } from 'chessops/fen';
import { parseSan } from 'chessops/san';
import { MantineProvider } from '@mantine/core';
import { formatTime } from './util/time';
import {
  FileIcon,
  FolderCog2Icon,
  MessageSquareOff,
  MessageSquareText,
  NetworkIcon,
} from 'lucide-react';
import SettingsModal, { SettingsSection } from './components/modals/SettingsModal';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CollaboratorsPanel } from './components/collaborators/CollaboratorsPanel';
import {
  addCollaborator as addCollaboratorService,
  fetchIncomingCollaborators,
  fetchOutgoingCollaborators,
  removeCollaborator as removeCollaboratorService,
  viewUserRepertoire,
  type Collaborator,
} from './services/collaborators';
import { useAuthStore } from './store/auth';
import {
  calcTarget,
  castlingKingTwoSquare,
  chessgroundToSan,
  fenToDests,
  isPromotionMove,
  positionFromFen,
  promotionColorFromFen,
  toDestMap,
} from './util/chess';
import { getNodeList } from './util/tree';
import { commentShapes } from './util/comment';
import { PendingPromotion } from './types/types';
import { PromoRole, PromotionOverlay } from './components/PromotionOverlay';
import './css/layout.css';
import './css/chessrepeat.css';
import { Debug } from './components/Debug';
import ProgressBreakdown from './components/common/ProgressBreakdown';
import { useWebsocket } from './hooks/useWebsocket';
import { useStartup } from './hooks/useStartup';
import { useHotkeys } from './hooks/useHotkeys';
import { firstMove, lastMove, nextMove, prevMove } from './util/navigation';
import { dueCount, isNewMove } from './util/userCard';
import { useDisplayStore } from './store/display';
import { useEngineStore } from './store/engine';
import { searchableFen, useEngine } from './hooks/useEngine';
import EngineAnalysis from './components/engine/EngineAnalysis';
import SwitchButton from './components/common/Switch';

//TODO we should use chessops library to get promotion role instead of regex..
// unclear if trainingContext stores enough state to get promotion role dynamically
// can optionally store promotion target in trainingContext as its calculated in getNextTrainablePosition..?
// most drastically, can refactor what is stored in targetPath!

function promoRoleFromSan(san?: string): PromoRole | undefined {
  if (!san) return undefined;
  const m = san.match(/=([QRBN])/);
  if (!m) return undefined;
  const map: Record<string, PromoRole> = { Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
  return map[m[1]];
}

// The progress segments and the "+time" reward are positioned from live data,
// which CSS can't derive on its own. Both hand the value over as a custom
// property so the actual declarations stay in chessrepeat.css.
const segmentWidth = (ratio: number): React.CSSProperties =>
  ({ '--segment-width': `${ratio * 100}%` }) as React.CSSProperties;

const rewardPosition = (x: number, y: number): React.CSSProperties =>
  ({ '--reward-x': `${x - 5}px`, '--reward-y': `${y - 25}px` }) as React.CSSProperties;

//TODO better sound handling, separate sound for check?
const SOUNDS = {
  move: new Audio('/sound/public_sound_standard_Move.mp3'),
  capture: new Audio('/sound/public_sound_standard_Capture.mp3'),
};
export const Chessrepeat = () => {
  const {
    setNextTrainablePosition,
    showingAddToRepertoireMenu,
    setShowingAddToRepertoireMenu,

    repertoire,
    setRepertoire,
    selectedChapterId,

    showingHint,
    userTip,
    setUserTip,
    setLastGuess,

    selectedNode,
    selectedPath,
    setSelectedNode,

    trainingMethod,
    trainableContext,

    updateDueCounts,
    learn,
    train,

    guess,
    makeMove,
    setTrainingMethod,
  } = useTrainerStore();

  const connectedUsers = useTrainerStore((s) => s.connectedUsers);
  const authUsername = useAuthStore((s) => s.user?.username);

  // Bootstraps /repertoire, owns the WebSocket, and re-fetches on
  // repertoireOwner changes. Replaces the previous /me + URL-param flow.
  useStartup();
  useWebsocket();

  const [collaboratorsOpen, setCollaboratorsOpen] = useState(false);
  const [outgoingCollaborators, setOutgoingCollaborators] = useState<Collaborator[]>([]);
  const [incomingCollaborators, setIncomingCollaborators] = useState<Collaborator[]>([]);

  // Refresh both lists when signed in / on panel open.
  useEffect(() => {
    if (!authUsername) {
      setOutgoingCollaborators([]);
      setIncomingCollaborators([]);
      return;
    }
    void (async () => {
      const [outgoing, incoming] = await Promise.all([
        fetchOutgoingCollaborators(),
        fetchIncomingCollaborators(),
      ]);
      setOutgoingCollaborators(outgoing);
      setIncomingCollaborators(incoming);
    })();
  }, [authUsername, collaboratorsOpen]);

  const handleAddCollaborator = async (username: string, permission: 'edit' | 'train') => {
    const result = await addCollaboratorService(username, permission);
    if (result.ok && result.collaborator) {
      setOutgoingCollaborators((prev) =>
        prev.some((c) => c.username === result.collaborator!.username)
          ? prev
          : [result.collaborator!, ...prev],
      );
    }
    return { ok: result.ok, error: result.error };
  };

  const handleRemoveCollaborator = async (username: string) => {
    setOutgoingCollaborators((prev) => prev.filter((c) => c.username !== username));
    await removeCollaboratorService(username);
  };

  const handleViewRepertoire = async (username: string) => {
    setCollaboratorsOpen(false);
    await viewUserRepertoire(username);
  };

  const isTraining = trainingMethod === 'study';

  const [sounds, setSounds] = useState(SOUNDS);
  const [activeMoveId, setActiveMoveId] = useState();
  // which tab the settings dialog opens on, or null when it's closed
  const [settingsSection, setSettingsSection] = useState<SettingsSection | null>(null);
  const setSettingsOpen = (open: boolean) => setSettingsSection(open ? 'algorithm' : null);
  // The header toggle. While a move is being asked for, the display setting can
  // have comments start out hidden instead; the toggle then reveals them for
  // that move only, so the next question starts hidden again. A new move or a
  // missed one has its answer on the board already, so those aren't affected.
  const [commentsOn, setCommentsOn] = useState(true);
  const showQuizComments = useDisplayStore((s) => s.display.showQuizComments);
  const isQuizzing = isTraining && (userTip === 'recall' || userTip === 'alternate');
  const hiddenByDefault = isQuizzing && !showQuizComments;
  // the question comments were revealed for: each one is a new context object
  const [revealedFor, setRevealedFor] = useState<typeof trainableContext | null>(null);
  const showComments = hiddenByDefault ? revealedFor === trainableContext : commentsOn;
  const toggleComments = () => {
    if (hiddenByDefault) setRevealedFor(showComments ? null : trainableContext);
    else setCommentsOn(!commentsOn);
  };

  // The engine follows the board, but sits out Study — its lines would give
  // the answers away.
  const engineOn = useEngineStore((s) => s.enabled);
  const setEngineOn = useEngineStore((s) => s.setEnabled);
  const engineLines = useEngineStore((s) => s.lines);
  const engineFen = useEngineStore((s) => s.fen);
  const engineActive = engineOn && !isTraining;
  const boardFen = selectedNode?.data.fen || INITIAL_BOARD_FEN;
  useEngine(boardFen, engineActive);
  const movesContainerRef = useRef<HTMLDivElement>(null);

  const scrollActiveIntoView = useCallback(() => {
    const activeEl = movesContainerRef.current?.querySelector('.active') as HTMLElement | null;
    if (!activeEl) return;

    // Comments come after their move, so bring those on screen first; whatever
    // is last wins when they don't all fit. That's the move itself or, in Study,
    // the new move or missed answer the tree adds under it — unless you've
    // stepped back to an earlier move, which is then the one to keep in view.
    const find = (selector: string) => movesContainerRef.current?.querySelector(selector);
    const { selectedPath, trainableContext } = useTrainerStore.getState();
    const targetEl = selectedPath === trainableContext?.startingPath ? find('.move.is-target') : null;
    const targets = targetEl
      ? [find('.comment.is-target'), activeEl, targetEl]
      : [find('.comment.is-current'), activeEl];
    for (const el of targets) {
      el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, []);

  // Hiding or showing comments reflows the whole tree without changing any
  // move's class, and Study can add a move to it, so the observer below never
  // fires — bring the selected move back on screen by hand, a frame later so
  // the new layout has settled.
  useEffect(() => {
    const frame = requestAnimationFrame(scrollActiveIntoView);
    return () => cancelAnimationFrame(frame);
  }, [showComments, userTip, scrollActiveIntoView]);

  //TODO this can be a useEffect in PGNtree. when current move changes, adjust view
  useEffect(() => {
    const container = movesContainerRef.current;
    if (!container) return;

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'class') {
          scrollActiveIntoView();
          break;
        }
      }
    });

    observer.observe(container, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, [scrollActiveIntoView]);

  const [pendingPromo, setPendingPromo] = useState<PendingPromotion | null>(null);

  const closePromo = () => setPendingPromo(null);

  // TODO should be in different component?
  const chapter = repertoire.find((c) => c.uuid === selectedChapterId);
  const isEditing = trainingMethod == 'edit';

  // automatically select root node of chapter. fires on chapter change or page reload.
  useEffect(() => {
    if (chapter?.root) setSelectedNode(chapter.root);
  }, [chapter?.root]);

  const [chessPosition, error] = positionFromFen(selectedNode?.data.fen || initial);
  const turn = chessPosition?.turn || 'white';
  /*
  The current move we're training
  */

  //TODO Fix logic here..
  const targetDest = (): Key[] => {
    console.log('SELECTED NODE', selectedNode);
    // console.log("selectedNode fen", selectedNode?.data.fen)
    const targetNode = useTrainerStore.getState().trainableContext.targetMove;
    const uci = calcTarget(selectedNode?.data.fen || initial, targetNode.data.san!);
    return uci;
  };

  // What the current move's comment draws. Hidden along with the comments.
  const annotationShapes = (): DrawShape[] => {
    if (!showComments) return [];
    // On the position Study is training, the only arrow is the target move's.
    if (isTraining && atLast()) return [];
    return commentShapes(selectedNode?.data.comment);
  };

  // The app's own arrows, over whatever the comment draws.
  const createShapes = (): DrawShape[] => [...annotationShapes(), ...appShapes()];

  const appShapes = (): DrawShape[] => {
    // the engine's best move, while its lines are for the board as shown
    const best = engineLines[0]?.uci[0];
    if (engineActive && best && engineFen === searchableFen(boardFen)) {
      return [{ orig: best.slice(0, 2) as Key, dest: best.slice(2, 4) as Key, brush: 'paleBlue' }];
    }
    if (!atLast()) return [];
    const result = [];
    if (!isEditing) {
      const uci = targetDest();
      if (isNewMove(trainableContext) && atLast()) {
        result.push({ orig: uci[0], dest: uci[1], brush: 'green' });
      } else if (showingHint) {
        result.push({ orig: uci[0], brush: 'yellow' });
      } else if (userTip === 'fail') {
        result.push({ orig: uci[0], dest: uci[1], brush: 'red' });
      }
    }

    return result;
  };

  //TODO cleaner logic, reuse fenToDests w/ EDIT
  //TODO should be in util file
  const calculateDests = () => {
    // Editing allows any legal move. The training context can still be set from
    // an earlier Study, so this has to come before anything that reads it.
    if (isEditing) return fenToDests(selectedNode?.data.fen || initial);
    const isAtLast = atLast();
    // don't allow moves if user isn't on trainable move
    if (!isAtLast) return new Map();
    // don't allow moves immediately after recall fail
    // if (userTip == 'fail') return new Map();
    // TODO fix. this is supposed to be just the move we're looking to see, e.x. for learning or correcting on fail
    if ((isNewMove(trainableContext) || userTip == 'fail') && isAtLast) {
      const uci = targetDest();
      // calcTarget returns castling as king→rook (e1h1, e1a1). Most
      // chess UIs also accept king→two-squares (e1g1, e1c1), so when
      // the target is a castle, include both as valid drop squares.
      const fen = selectedNode?.data.fen || initial;
      const kingTwo = castlingKingTwoSquare(fen, uci[0], uci[1]);
      if (kingTwo) {
        return new Map([[uci[0], [uci[1], kingTwo]]]);
      }
      return toDestMap(uci[0], uci[1]);
    }
    return fenToDests(selectedNode?.data.fen || initial);
  };

  function squareToCoords(square: string, bounds: DOMRect, orientation: 'white' | 'black') {
    const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
    const rank = parseInt(square[1]) - 1;

    const squareSize = bounds.width / 8;

    let x = orientation === 'white' ? file : 7 - file;
    let y = orientation === 'white' ? 7 - rank : rank;

    return {
      x: bounds.left + (x + 0.5) * squareSize,
      y: bounds.top + (y + 0.5) * squareSize,
    };
  }

  const containerRef = useRef<HTMLDivElement>(null);
  /* Chessground publishes the board's *rendered* width here (it floors the
     board to a whole number of 8 device pixels), so the progress bar can
     match the board's right edge instead of the card's. */
  const boardCardRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; y: number; time: string } | null>(null);
  const showTimeOverlay = useDisplayStore((s) => s.display.showTimeOverlay);

  const showBoxAtSquare = (square: string, time: number) => {
    const chapter = repertoire.find((c) => c.uuid === selectedChapterId);
    if (!chapter || !containerRef.current) return;
    const bounds = containerRef.current.getBoundingClientRect();
    const coords = squareToCoords(square, bounds, chapter.trainAs);

    // store coordinates relative to container
    const formattedTime = formatTime(time);
    setBox({ x: coords.x, y: coords.y, time: formattedTime });
    setTimeout(() => setBox(null), 1000);
  };

  //TODO refactor common logic here
  const prevMoveIfExists = () => {
    const { repertoire, selectedChapterId } = useTrainerStore.getState();

    const chapter = repertoire.find((c) => c.uuid === selectedChapterId);
    if (!chapter) return undefined;
    const root = chapter.root;
    const nodeList = getNodeList(root, selectedPath);
    const lastNode = nodeList.at(-1);
    const lastlastNode = nodeList.at(-2);
    if (!lastNode || !lastlastNode) return undefined;

    const fen = lastlastNode.data.fen;
    const setup = parseFen(fen);
    if (!setup.isOk) throw new Error('Invalid FEN: ' + fen);

    let pos = Chess.fromSetup(setup.value).unwrap();
    const move = parseSan(pos, lastNode.data.san);
    return chessgroundMove(move);
  };

  const atLast = (): boolean => {
    const trainableContext = useTrainerStore.getState().trainableContext;
    if (!trainableContext) return false;
    const selectedPath = useTrainerStore.getState().selectedPath;
    const trainingPath = useTrainerStore.getState().trainableContext?.startingPath;

    return selectedPath == trainingPath;
  };

  const prevMoveUci = prevMoveIfExists();
  const lastMoveUci = selectedNode ? prevMoveUci : undefined;

  const finishMove = (san: string, meta: MoveMetadata, to: Key) => {
    if (!isEditing) {
      meta.captured ? sounds.capture.play().catch(console.error) : sounds.move.play().catch(console.error);

      if (atLast()) {
        updateDueCounts();
        // a new move was shown, so playing it learns it; a seen one is a quiz
        if (isNewMove(useTrainerStore.getState().trainableContext)) {
          learn();
          setNextTrainablePosition();
        } else {
          if (userTip == 'fail') {
            train(false);
            setNextTrainablePosition();
            return;
          }
          setLastGuess(san);
          switch (guess(san)) {
            case 'success': {
              const secsUntilDue = train(true);
              // null when the move was deleted under us (train resynced instead)
              if (secsUntilDue != null) showBoxAtSquare(to, secsUntilDue);
              setNextTrainablePosition();
              break;
            }
            case 'alternate':
              setUserTip('alternate');
              break;
            case 'failure':
              setUserTip('fail');
              break;
          }
        }
      }
    } else {
      makeMove(san);
    }
  };

  const onAfterMove = async (from: Key, to: Key, meta: MoveMetadata) => {
    const fenBefore = selectedNode?.data.fen || initial;

    // If a promo is already open, ignore additional moves (defensive)
    if (pendingPromo) return;

    // Detect promotion and pause
    if (isPromotionMove(fenBefore, from, to)) {
      // Lichess-like: ctrlKey forces choice; otherwise you can auto-queen.
      setPendingPromo({ from, to, meta, fenBefore });
      return;
    }

    // Normal move
    const san = chessgroundToSan(fenBefore, from, to);
    await finishMove(san, meta, to);
    updateDueCounts();
  };

  const copyFen = async () => {
    // a chapter's root holds just the piece placement; copy a complete FEN
    const fen = boardFen === INITIAL_BOARD_FEN ? INITIAL_FEN : boardFen;
    await navigator.clipboard.writeText(fen);
  };

  // Same sequence as the Study button in TrainingControls.
  const startStudy = () => {
    setTrainingMethod('study');
    setNextTrainablePosition();
    updateDueCounts();
  };

  useHotkeys(
    {
      firstMove,
      prevMove,
      nextMove,
      lastMove,
      modeEdit: () => setTrainingMethod('edit'),
      modeStudy: startStudy,
      toggleComments,
      // no-op in Study, where the engine button is hidden too
      toggleEngine: () => !isTraining && setEngineOn(!engineOn),
      copyFen: () => void copyFen(),
      openSettings: () => setSettingsOpen(true),
      openShortcuts: () => setSettingsSection('shortcuts'),
    },
    !pendingPromo && !showingAddToRepertoireMenu,
  );

  //TODO dont try to calculate properties when we haven't initialized the repertoire yet
  return (
    <MantineProvider>
      {/* <Debug /> */}
      <div className="app-root">
        <Header connectedUsers={connectedUsers} incomingCollaboratorsCount={incomingCollaborators.length} />

        {showingAddToRepertoireMenu && (
          <>
            <div className="modal-backdrop" onClick={() => setShowingAddToRepertoireMenu(false)} />
            <AddToRepertoireModal />
          </>
        )}

        <CollaboratorsPanel
          open={collaboratorsOpen}
          onClose={() => setCollaboratorsOpen(false)}
          outgoing={outgoingCollaborators}
          incoming={incomingCollaborators}
          onAdd={handleAddCollaborator}
          onRemove={handleRemoveCollaborator}
          onViewRepertoire={handleViewRepertoire}
        />

        <div className="app-main">
          {/* BOARD */}
          <div className="area-board" id="board-wrap">
            <div className="board-card" ref={boardCardRef}>
              {chapter && chapter.enabledCount > 0 && (
                <div className="board-progress">
                  <div className="board-progress-bar">
                    <div
                      className="board-progress-done"
                      style={segmentWidth(1 - Math.min(dueCount(chapter) / chapter.enabledCount, 1))}
                    />
                  </div>

                  {/* How much is trained and due, on hover */}
                  <div className="board-progress-tooltip progress-card">
                    <ProgressBreakdown counts={chapter} />
                  </div>
                </div>
              )}
              <div ref={containerRef}>
                <Chessground
                  dimensionsRef={boardCardRef}
                  orientation={chapter?.trainAs || 'white'}
                  fen={selectedNode?.data.fen || initial}
                  turnColor={turn}
                  lastMove={lastMoveUci}
                  movable={{
                    free: false,
                    color: turn,
                    dests: calculateDests(),
                    events: { after: onAfterMove },
                  }}
                  drawable={{ autoShapes: createShapes() }}
                />
                {pendingPromo && (
                  <PromotionOverlay
                    dest={pendingPromo.to}
                    color={promotionColorFromFen(pendingPromo.fenBefore)}
                    orientation={chapter?.trainAs || 'white'}
                    onCancel={closePromo}
                    requiredRole={
                      isNewMove(trainableContext)
                        ? promoRoleFromSan(useTrainerStore.getState().trainableContext?.targetMove?.data?.san)
                        : undefined
                    }
                    onPick={(role: PromoRole) => {
                      const { fenBefore, from, to, meta } = pendingPromo;
                      closePromo();
                      const san = chessgroundToSan(fenBefore, from, to, role);
                      finishMove(san, meta, to);
                    }}
                  />
                )}
              </div>
            </div>

            {/* CONTROLS — part of the same board panel, always directly
                beneath the board (single grid area). */}
            <div className="area-controls">
              <div className="controls-group">
                <Controls />
              </div>
              {/* On phones the move arrows live in this row in every mode
                  (TreeControls.css shows them only below the two-column
                  breakpoint), in place of the bar under the move tree. */}
              <PgnControls inline />
              <MobileCommentPopout />
              <div className="control-tab">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="control-tab-btn settings-btn"
                  aria-label="Settings"
                  title="Settings"
                >
                  <FolderCog2Icon size={18} />
                </button>
              </div>
            </div>
          </div>

          {settingsSection && (
            <>
              <div
                className="modal-backdrop modal-backdrop-settings"
                onClick={() => setSettingsOpen(false)}
              />
              <SettingsModal setSettingsOpen={setSettingsOpen} initialSection={settingsSection} />
            </>
          )}

          {/* USER TIP / EXPLORER */}
          <div className="area-usertip">
            <UserTip />
          </div>

          {/* PGN TREE */}
          <div className="area-pgn">
            <div className="pgn-card" ref={movesContainerRef}>
              {/* Header + tree: hidden on mobile while studying */}
              <div className={`pgn-panel-body ${isTraining ? 'is-training-hidden' : ''}`}>
                <div className="panel-header">
                  <div className="panel-icon">
                    <FileIcon />
                  </div>
                  <div className="panel-titles">
                    <span className="panel-title">Chapter</span>
                    <span className="panel-subtitle">
                      {chapter?.enabledCount ?? 0} move{chapter?.enabledCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <CopyFenButton copyFen={copyFen} />
                  <button
                    type="button"
                    onClick={toggleComments}
                    className="toggle-comments-btn"
                    aria-pressed={!showComments}
                    aria-label={showComments ? 'Hide comments' : 'Show comments'}
                    title={showComments ? 'Hide comments' : 'Show comments'}
                  >
                    {showComments ? <MessageSquareOff /> : <MessageSquareText />}
                  </button>
                  {/* hidden in Study, where the engine sits out */}
                  {!isTraining && (
                    <div className={`engine-switch ${engineOn ? 'is-on' : ''}`}>
                      <SwitchButton
                        checked={engineOn}
                        onChange={setEngineOn}
                        aria-label="Engine"
                        title={engineOn ? 'Turn engine off' : 'Turn engine on'}
                      />
                    </div>
                  )}
                </div>
                {engineActive && <EngineAnalysis fen={boardFen} />}
                <div className="pgn-tree-scroll">
                  <PgnTree
                    setActiveMoveId={setActiveMoveId}
                    showComments={showComments}
                    onCommentResize={scrollActiveIntoView}
                  />
                </div>
              </div>
            </div>
            {/* Move navigation sits below the card, centered under it. */}
            <div className="pgn-controls-bar">
              <PgnControls />
            </div>
          </div>

          {/* SIDEBAR (repertoire + memory schedule) */}
          <div className="area-sidebar">
            <div className="area-repertoire">
              <Repertoire onOpenCollaborators={() => setCollaboratorsOpen(true)} />
            </div>

            <div className="area-schedule">
              <Schedule />
            </div>
          </div>

          <Footer />
        </div>
      </div>

      {/* +time overlay */}
      {box && showTimeOverlay && trainingMethod === 'study' && (
        <div className="time-reward" style={rewardPosition(box.x, box.y)}>
          <div className="time-reward-label">+{box.time}</div>
        </div>
      )}
    </MantineProvider>
  );
};

export default Chessrepeat;
