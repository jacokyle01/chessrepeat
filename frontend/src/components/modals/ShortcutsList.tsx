import React from 'react';
import { comboParts, HOTKEY_GROUPS, useHotkeyStore } from '../../store/hotkeys';
import './ShortcutsList.css';

const Keys: React.FC<{ combo: string | null }> = ({ combo }) =>
  combo ? (
    <span className="shortcut-keys">
      {comboParts(combo).map((part, i) => (
        <kbd key={i}>{part}</kbd>
      ))}
    </span>
  ) : (
    <span className="shortcut-unbound">Not set</span>
  );

/** The keyboard shortcuts, one settings box per group — the Settings dialog's Shortcuts tab. */
const ShortcutsList: React.FC = () => {
  const bindings = useHotkeyStore((s) => s.bindings);

  return (
    <div className="shortcut-groups">
      {HOTKEY_GROUPS.map((group) => (
        <section key={group.label} className="settings-section">
          <h3 className="settings-group-title">{group.label}</h3>
          <div className="settings-group">
            <ul className="shortcut-list">
              {group.actions.map(({ id, label }) => (
                <li key={id} className="shortcut-row">
                  <span className="shortcut-label">{label}</span>
                  <span className="shortcut-leader" aria-hidden="true" />
                  <Keys combo={bindings[id]} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}
    </div>
  );
};

export default ShortcutsList;
