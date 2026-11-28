import { useEffect, useRef } from 'react';
import { makeFen } from 'chessops/fen';
import { positionFromFen } from '../util/chess';
import { EngineLine, useEngineStore } from '../store/engine';

const ENGINE_URL = '/engine/stockfish-18-lite-single.js';
const MULTI_PV = 3;
const MAX_DEPTH = 22;

/**
 * The full FEN (side to move included) the engine is given for a board
 * position, or null when there's nothing to search: unparseable, or the game
 * is already over. Also what the engine store's `fen` is compared against.
 */
export function searchableFen(fen: string | null): string | null {
  if (!fen) return null;
  const [pos] = positionFromFen(fen);
  if (!pos || pos.isEnd()) return null;
  return makeFen(pos.toSetup());
}

/**
 * Runs Stockfish in a Web Worker over `fen` while `active`, publishing its
 * lines to the engine store as each depth completes. The worker is started on
 * first use and kept across positions; it's terminated when `active` goes
 * false, so an idle tab isn't burning a core.
 *
 * UCI has no way to cancel a search outright: `stop` makes the engine finish
 * with a `bestmove`, and any `info` it prints before then is still about the
 * old position. So a new position is queued, and only sent once that
 * `bestmove` has come back.
 */
export function useEngine(fen: string | null, active: boolean) {
  const workerRef = useRef<Worker | null>(null);
  const searchingRef = useRef(false);
  const queuedRef = useRef<string | null>(null);
  const currentRef = useRef<string | null>(null);
  const linesRef = useRef<EngineLine[]>([]);
  const depthRef = useRef(0);
  const flushRef = useRef<number | null>(null);
  const { setStatus, setAnalysis } = useEngineStore.getState();

  const searchable = searchableFen(fen);

  const start = (worker: Worker, target: string) => {
    currentRef.current = target;
    linesRef.current = [];
    depthRef.current = 0;
    searchingRef.current = true;
    setAnalysis(target, 0, []);
    worker.postMessage(`position fen ${target}`);
    worker.postMessage(`go depth ${MAX_DEPTH}`);
  };

  // boot / tear down the worker
  useEffect(() => {
    if (!active) return;
    setStatus('loading');
    let worker: Worker;
    try {
      worker = new Worker(ENGINE_URL);
    } catch {
      setStatus('error');
      return;
    }
    workerRef.current = worker;

    worker.onmessage = (e: MessageEvent<string>) => {
      const msg = e.data;
      if (msg === 'readyok') {
        setStatus('ready');
        const next = queuedRef.current;
        queuedRef.current = null;
        if (next) start(worker, next);
        return;
      }
      if (msg.startsWith('bestmove')) {
        searchingRef.current = false;
        const next = queuedRef.current;
        queuedRef.current = null;
        if (next) start(worker, next);
        return;
      }
      // info lines for a search we've already moved on from
      if (queuedRef.current || !currentRef.current) return;
      if (msg.startsWith('info') && msg.includes(' pv ')) {
        const line = parseInfo(msg, currentRef.current);
        if (!line) return;
        linesRef.current[line.multipv - 1] = line.line;
        if (line.multipv === 1) depthRef.current = line.depth;
        // The engine prints many lines a second early on; publish at most
        // every 100ms so the panel isn't re-rendering on each one.
        if (flushRef.current === null) {
          flushRef.current = window.setTimeout(() => {
            flushRef.current = null;
            if (!currentRef.current || queuedRef.current) return;
            setAnalysis(currentRef.current, depthRef.current, linesRef.current.filter(Boolean).slice());
          }, 100);
        }
      }
    };
    worker.onerror = () => setStatus('error');

    worker.postMessage('uci');
    worker.postMessage(`setoption name MultiPV value ${MULTI_PV}`);
    worker.postMessage('isready');
    // the first position waits for readyok
    queuedRef.current = searchable;

    return () => {
      if (flushRef.current !== null) window.clearTimeout(flushRef.current);
      flushRef.current = null;
      worker.terminate();
      workerRef.current = null;
      searchingRef.current = false;
      queuedRef.current = null;
      currentRef.current = null;
      setStatus('off');
      setAnalysis(null, 0, []);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // follow the position
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker || useEngineStore.getState().status !== 'ready') {
      queuedRef.current = searchable;
      return;
    }
    if (searchable === currentRef.current && searchingRef.current) return;
    if (!searchable) {
      if (searchingRef.current) worker.postMessage('stop');
      currentRef.current = null;
      queuedRef.current = null;
      setAnalysis(fen, 0, []);
      return;
    }
    if (searchingRef.current) {
      queuedRef.current = searchable;
      worker.postMessage('stop');
    } else {
      start(worker, searchable);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchable]);
}

/** Pulls depth, multipv, score and pv out of a UCI `info` line. */
function parseInfo(msg: string, fen: string) {
  const depth = Number(msg.match(/ depth (\d+)/)?.[1]);
  const multipv = Number(msg.match(/ multipv (\d+)/)?.[1] ?? 1);
  const score = msg.match(/ score (cp|mate) (-?\d+)/);
  const pv = msg.split(' pv ')[1];
  if (!depth || !score || !pv) return null;
  // UCI scores are from the side to move; flip them to White's
  const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
  const value = Number(score[2]) * sign;
  return {
    depth,
    multipv,
    line: {
      cp: score[1] === 'cp' ? value : null,
      mate: score[1] === 'mate' ? value : null,
      uci: pv.trim().split(/\s+/),
    } as EngineLine,
  };
}
