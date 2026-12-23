import React, { useState } from 'react';
import { ArrowLeftIcon, InfoIcon, MinusIcon, PlusIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import SegmentedControl from '../common/SegmentedControl';
import ToggleGroup from '../common/ToggleGroup';
import SwitchButton from '../common/Switch';
import { DEFAULT_NODE_SEARCH, NodeSearch } from '../../types/training';
import { SrsConfig, defaultSrsConfig } from '../../util/srs';
import { useMediaQuery, PHONE_QUERY } from '../../hooks/useMediaQuery';
import ShortcutsList from './ShortcutsList';
import { DEFAULT_DISPLAY, DisplaySettings, useDisplayStore } from '../../store/display';
import { DEFAULT_BINDINGS, useHotkeyStore } from '../../store/hotkeys';
import './modals.css';
import './SettingsModal.css';

export type SettingsSection = 'display' | 'algorithm' | 'shortcuts';

const SettingsModal: React.FC<{
  setSettingsOpen: (b: boolean) => void;
  initialSection?: SettingsSection;
}> = ({ setSettingsOpen, initialSection = 'algorithm' }) => {
  const searchConfig = useTrainerStore((s) => s.searchConfig);
  const setSearchConfig = useTrainerStore((s) => s.setSearchConfig);
  const srsConfig = useTrainerStore((s) => s.srsConfig);
  const setSrsConfig = useTrainerStore((s) => s.setSrsConfig);

  const [draft, setDraft] = useState<NodeSearch>({ ...searchConfig });
  const [srsDraft, setSrsDraft] = useState<SrsConfig>({ ...srsConfig });
  const display = useDisplayStore((s) => s.display);
  const setDisplay = useDisplayStore((s) => s.setDisplay);
  const [displayDraft, setDisplayDraft] = useState<DisplaySettings>({ ...display });
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [section, setSection] = useState<SettingsSection>(initialSection);

  const isSearchDirty =
    draft.algorithm !== searchConfig.algorithm ||
    draft.limit !== searchConfig.limit ||
    draft.unseenFirst !== searchConfig.unseenFirst;
  const isSrsDirty =
    srsDraft.request_retention !== srsConfig.request_retention ||
    srsDraft.maximum_interval !== srsConfig.maximum_interval ||
    srsDraft.enable_fuzz !== srsConfig.enable_fuzz ||
    srsDraft.enable_short_term !== srsConfig.enable_short_term;
  const isDisplayDirty =
    displayDraft.showTimeOverlay !== display.showTimeOverlay ||
    displayDraft.showQuizComments !== display.showQuizComments ||
    displayDraft.showPieceIcons !== display.showPieceIcons;
  const isDirty = isSearchDirty || isSrsDirty || isDisplayDirty;

  // Reset fills the drafts with the defaults; Save still commits them. Key
  // bindings have no draft — they apply as they're edited — so on the
  // Shortcuts tab reset restores them directly.
  const bindings = useHotkeyStore((s) => s.bindings);
  const resetBindings = useHotkeyStore((s) => s.resetBindings);
  const sameAs = <T extends object>(a: T, b: T) =>
    (Object.keys(b) as (keyof T)[]).every((k) => a[k] === b[k]);
  const isDefault =
    section === 'shortcuts'
      ? sameAs(bindings, DEFAULT_BINDINGS)
      : sameAs(draft, DEFAULT_NODE_SEARCH) &&
        sameAs(srsDraft, defaultSrsConfig) &&
        sameAs(displayDraft, DEFAULT_DISPLAY);
  const resetToDefaults = () => {
    if (section === 'shortcuts') return resetBindings();
    setDraft({ ...DEFAULT_NODE_SEARCH });
    setSrsDraft({ ...defaultSrsConfig });
    setDisplayDraft({ ...DEFAULT_DISPLAY });
  };

  return (
    <dialog open className="settings-dialog">
      {/* Top bar: back out of the dialog, the title and what it's for, and the
          help link at the end. The section picker (drawn like the Study /
          Edit picker) gets its own row below. */}
      <div className="settings-topbar">
        <button
          type="button"
          className="settings-back-btn"
          aria-label="Back"
          title="Back"
          onClick={() => setSettingsOpen(false)}
        >
          <ArrowLeftIcon />
        </button>
        <div className="modal-heading">
          <h2 className="modal-heading-title">Settings</h2>
          <p className="modal-heading-subtitle">The board, and how training picks moves.</p>
        </div>
        <a
          href="https://github.com/jacokyle01/chessrepeat#spaced-repetition-in-chessrepeat"
          target="_blank"
          rel="noopener noreferrer"
          title="Learn how training settings work"
          aria-label="Learn how training settings work"
          className="settings-help-link"
        >
          <InfoIcon size={16} aria-hidden="true" />
        </a>
      </div>
      <SegmentedControl<SettingsSection>
        className="settings-tabs modal-heading-tabs"
        ariaLabel="Settings section"
        value={section}
        onChange={setSection}
        options={[
          { value: 'display', label: 'Display' },
          { value: 'algorithm', label: 'Algorithm' },
          // no keyboard on a phone, so nothing to list
          ...(isPhone ? [] : [{ value: 'shortcuts' as const, label: 'Shortcuts' }]),
        ]}
      />

      <div className="settings-body">
        {section === 'display' && (
          <>
            <section className="settings-section" aria-labelledby="settings-group-board">
              <h3 id="settings-group-board" className="settings-group-title">
                Board
              </h3>
              <div className="settings-group">
                <div className="settings-row">
                  <span id="settings-time-overlay-label">Show time until next review</span>
                  <SwitchButton
                    aria-labelledby="settings-time-overlay-label"
                    checked={displayDraft.showTimeOverlay}
                    onChange={(on) => setDisplayDraft({ ...displayDraft, showTimeOverlay: on })}
                  />
                </div>
              </div>
            </section>
            <section className="settings-section" aria-labelledby="settings-group-comments">
              <h3 id="settings-group-comments" className="settings-group-title">
                Comments
              </h3>
              <div className="settings-group">
                <div className="settings-row">
                  <span id="settings-quiz-comments-label">Enable comments when recalling a move</span>
                  <SwitchButton
                    aria-labelledby="settings-quiz-comments-label"
                    checked={displayDraft.showQuizComments}
                    onChange={(on) => setDisplayDraft({ ...displayDraft, showQuizComments: on })}
                  />
                </div>
              </div>
            </section>
            <section className="settings-section" aria-labelledby="settings-group-notation">
              <h3 id="settings-group-notation" className="settings-group-title">
                Notation
              </h3>
              <div className="settings-group">
                <div className="settings-row">
                  <span id="settings-piece-icons-label">Show pieces as icons in moves</span>
                  <SwitchButton
                    aria-labelledby="settings-piece-icons-label"
                    checked={displayDraft.showPieceIcons}
                    onChange={(on) => setDisplayDraft({ ...displayDraft, showPieceIcons: on })}
                  />
                </div>
              </div>
            </section>
          </>
        )}

        {section === 'shortcuts' && <ShortcutsList />}

        {section === 'algorithm' && (
          <>
            <section className="settings-section" aria-labelledby="settings-group-next">
              <h3 id="settings-group-next" className="settings-group-title">
                Next move
              </h3>
              <div className="settings-group">
                <div className="settings-row">
                  <span id="settings-next-by-label">Get next by</span>
                  <ToggleGroup
                    className="settings-row-toggle"
                    labels={['Breadth', 'Depth']}
                    selected={draft.algorithm === 'bfs' ? 'Breadth' : 'Depth'}
                    onChange={(val) => setDraft({ ...draft, algorithm: val === 'Breadth' ? 'bfs' : 'dfs' })}
                  />
                </div>

                <div className="settings-row">
                  <span id="settings-limit-label">Max moves to consider</span>
                  {/* Same recessed track as the pickers: − and + either side of
                    the count, which can also be typed straight in. */}
                  <div
                    className="control-tab settings-row-control settings-stepper"
                    role="group"
                    aria-labelledby="settings-limit-label"
                  >
                    <button
                      type="button"
                      className="control-tab-btn settings-stepper-btn"
                      aria-label="Fewer"
                      disabled={draft.limit <= 1}
                      onClick={() => setDraft({ ...draft, limit: Math.max(1, draft.limit - 1) })}
                    >
                      <MinusIcon />
                    </button>
                    <input
                      className="settings-stepper-value"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={draft.limit}
                      aria-labelledby="settings-limit-label"
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (!isNaN(val) && val >= 1) setDraft({ ...draft, limit: val });
                      }}
                    />
                    <button
                      type="button"
                      className="control-tab-btn settings-stepper-btn"
                      aria-label="More"
                      onClick={() => setDraft({ ...draft, limit: draft.limit + 1 })}
                    >
                      <PlusIcon />
                    </button>
                  </div>
                </div>

                <div className="settings-row">
                  <span id="settings-unseen-first-label">Train unseen moves first</span>
                  <SwitchButton
                    aria-labelledby="settings-unseen-first-label"
                    checked={draft.unseenFirst}
                    onChange={(on) => setDraft({ ...draft, unseenFirst: on })}
                  />
                </div>
              </div>
            </section>

            <section className="settings-section" aria-labelledby="settings-group-memory">
              <h3 id="settings-group-memory" className="settings-group-title">
                Memory algorithm
              </h3>
              <div className="settings-group">
                <div className="settings-row settings-field">
                  <label htmlFor="settings-retention">
                    Target recall ({Math.round(srsDraft.request_retention * 100)}%)
                  </label>
                  <input
                    id="settings-retention"
                    type="range"
                    min={0.7}
                    max={0.99}
                    step={0.01}
                    value={srsDraft.request_retention}
                    onChange={(e) =>
                      setSrsDraft({ ...srsDraft, request_retention: parseFloat(e.target.value) })
                    }
                  />
                </div>

                <div className="settings-row settings-field">
                  <label htmlFor="settings-max-interval">Maximum interval (days)</label>
                  <input
                    id="settings-max-interval"
                    type="number"
                    min={1}
                    max={36500}
                    value={srsDraft.maximum_interval}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (!isNaN(val) && val >= 1) {
                        setSrsDraft({ ...srsDraft, maximum_interval: Math.min(val, 36500) });
                      }
                    }}
                  />
                </div>

                <div className="settings-row">
                  <span id="settings-fuzz-label">Fuzz intervals</span>
                  <SwitchButton
                    aria-labelledby="settings-fuzz-label"
                    checked={srsDraft.enable_fuzz}
                    onChange={(on) => setSrsDraft({ ...srsDraft, enable_fuzz: on })}
                  />
                </div>

                <div className="settings-row">
                  <span id="settings-short-term-label">Short-term learning steps</span>
                  <SwitchButton
                    aria-labelledby="settings-short-term-label"
                    checked={srsDraft.enable_short_term}
                    onChange={(on) => setSrsDraft({ ...srsDraft, enable_short_term: on })}
                  />
                </div>
              </div>
            </section>
          </>
        )}

        <div className="settings-dirty-slot">
          <span className={`settings-dirty-notice ${isDirty ? 'is-visible' : ''}`}>Unsaved changes</span>
        </div>

        <div className="settings-footer">
          <button type="button" className="settings-reset-btn" onClick={resetToDefaults} disabled={isDefault}>
            Reset to defaults
          </button>
          {/* Blue only once there's something to save; until then it just
              closes the dialog. */}
          <button
            type="button"
            className={`settings-done-btn ${isDirty ? 'is-dirty' : ''}`}
            onClick={() => {
              if (isSearchDirty) setSearchConfig(draft);
              if (isSrsDirty) setSrsConfig(srsDraft);
              if (isDisplayDirty) setDisplay(displayDraft);
              setSettingsOpen(false);
            }}
          >
            Save
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default SettingsModal;