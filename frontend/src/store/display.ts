import { create } from 'zustand';

// Display preferences: how the app looks, not how it trains. Saved per
// browser, like the theme.
export type DisplaySettings = {
  /** The "+time" that pops over the board after a correct review. */
  showTimeOverlay: boolean;
};

export const DISPLAY_KEY = 'chessrepeat:display';

export const DEFAULT_DISPLAY: DisplaySettings = {
  showTimeOverlay: true,
};

function load(): DisplaySettings {
  try {
    const raw = localStorage.getItem(DISPLAY_KEY);
    // merged over the defaults so a setting added later still gets its value
    return raw ? { ...DEFAULT_DISPLAY, ...JSON.parse(raw) } : { ...DEFAULT_DISPLAY };
  } catch {
    return { ...DEFAULT_DISPLAY };
  }
}

type DisplayState = {
  display: DisplaySettings;
  setDisplay: (display: DisplaySettings) => void;
};

export const useDisplayStore = create<DisplayState>((set) => ({
  display: load(),

  setDisplay: (display) => {
    try {
      localStorage.setItem(DISPLAY_KEY, JSON.stringify(display));
    } catch {
      // storage blocked — the setting still applies for this tab
    }
    set({ display });
  },
}));
