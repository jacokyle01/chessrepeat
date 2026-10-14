import React, { useState } from 'react';
import { ArrowLeftIcon, MinusIcon, PlusIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import Divider from '../common/Divider';
import SegmentedControl from '../common/SegmentedControl';
import ToggleGroup from '../common/ToggleGroup';
import SwitchButton from '../common/Switch';
import { NodeSearch } from '../../types/training';
import { SrsConfig, defaultSrsConfig } from '../../util/srs';
import './modals.css';
import './SettingsModal.css';

const SettingsModal: React.FC<{ setSettingsOpen: (b: boolean) => void }> = ({ setSettingsOpen }) => {
  const searchConfig = useTrainerStore((s) => s.searchConfig);
  const setSearchConfig = useTrainerStore((s) => s.setSearchConfig);
  const srsConfig = useTrainerStore((s) => s.srsConfig);
  const setSrsConfig = useTrainerStore((s) => s.setSrsConfig);

  const [draft, setDraft] = useState<NodeSearch>({ ...searchConfig });
  const [srsDraft, setSrsDraft] = useState<SrsConfig>({ ...srsConfig });
  const [section, setSection] = useState<'display' | 'algorithm'>('algorithm');

  const isSearchDirty = draft.algorithm !== searchConfig.algorithm || draft.limit !== searchConfig.limit;
  const isSrsDirty =
    srsDraft.request_retention !== srsConfig.request_retention ||
    srsDraft.maximum_interval !== srsConfig.maximum_interval ||
    srsDraft.enable_fuzz !== srsConfig.enable_fuzz ||
    srsDraft.enable_short_term !== srsConfig.enable_short_term;
  const isDirty = isSearchDirty || isSrsDirty;

  return (
    <dialog open className="settings-dialog">
      {/* Top bar: back out of the dialog, then the section picker (drawn like
          the Edit / Learn / Recall picker), and the help link at the end. */}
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
        <SegmentedControl<'display' | 'algorithm'>
          className="settings-tabs"
          ariaLabel="Settings section"
          value={section}
          onChange={setSection}
          options={[
            { value: 'display', label: 'Display' },
            { value: 'algorithm', label: 'Algorithm' },
          ]}
        />
        <a
          href="https://github.com/jacokyle01/chessrepeat#spaced-repetition-in-chessrepeat"
          target="_blank"
          rel="noopener noreferrer"
          title="Learn how training settings work"
          aria-label="Learn how training settings work"
          className="settings-help-link"
        >
          <span className="info-glyph" aria-hidden="true">
            i
          </span>
        </a>
      </div>

      <div className="settings-body">
        {section === 'display' && (
          <p className="settings-empty">No display settings yet.</p>
        )}

        {section === 'algorithm' && (
          <>
            <Divider label="Next move" />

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
              <div className="control-tab settings-row-control settings-stepper" role="group" aria-labelledby="settings-limit-label">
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

            <Divider label="Memory algorithm" />

            <div className="settings-field">
              <label>Target recall ({Math.round(srsDraft.request_retention * 100)}%)</label>
              <input
                type="range"
                min={0.7}
                max={0.99}
                step={0.01}
                value={srsDraft.request_retention}
                onChange={(e) => setSrsDraft({ ...srsDraft, request_retention: parseFloat(e.target.value) })}
              />
            </div>

            <div className="settings-field">
              <label>Maximum interval (days)</label>
              <input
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
          </>
        )}

        <div className="settings-dirty-slot">
          <span className={`settings-dirty-notice ${isDirty ? 'is-visible' : ''}`}>
            Unsaved changes
          </span>
        </div>

        <button
          type="button"
          className="settings-done-btn"
          onClick={() => {
            if (isSearchDirty) setSearchConfig(draft);
            if (isSrsDirty) setSrsConfig(srsDraft);
            setSettingsOpen(false);
          }}
        >
          Save
        </button>
      </div>
    </dialog>
  );
};

export default SettingsModal;
