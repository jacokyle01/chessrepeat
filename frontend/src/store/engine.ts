import { create } from 'zustand';

/** One principal variation from the engine, scored from White's side. */
export type EngineLine = {
  /** centipawns, White's point of view; null when it's a forced mate */
  cp: number | null;
  /** moves to mate, positive when White mates; null otherwise */
  mate: number | null;
  /** the line in UCI, first move first */
  uci: string[];
};

export type EngineStatus = 'off' | 'loading' | 'ready' | 'error';

const ENABLED_KEY = 'chessrepeat:engine';

function loadEnabled(): boolean {
  try {
    return localStorage.getItem(ENABLED_KEY) === '1';
  } catch {
    return false;
  }
}

type EngineState = {
  /** the user's on/off choice, remembered per browser */
  enabled: boolean;
  status: EngineStatus;
  /** the position the lines below belong to */
  fen: string | null;
  depth: number;
  lines: EngineLine[];
  setEnabled: (enabled: boolean) => void;
  setStatus: (status: EngineStatus) => void;
  setAnalysis: (fen: string | null, depth: number, lines: EngineLine[]) => void;
};

export const useEngineStore = create<EngineState>((set) => ({
  enabled: loadEnabled(),
  status: 'off',
  fen: null,
  depth: 0,
  lines: [],

  setEnabled: (enabled) => {
    try {
      localStorage.setItem(ENABLED_KEY, enabled ? '1' : '0');
    } catch {
      // storage blocked — the toggle still applies for this tab
    }
    set({ enabled });
  },
  setStatus: (status) => set({ status }),
  setAnalysis: (fen, depth, lines) => set({ fen, depth, lines }),
}));
