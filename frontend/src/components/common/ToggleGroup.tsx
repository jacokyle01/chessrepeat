import React, { useState } from 'react';
import './ToggleGroup.css';

interface ToggleGroupProps {
  /** Shown above the options. Leave it out when the group sits in a row
      beside a label of its own. */
  label?: string;
  className?: string;
  labels: string[];
  selected?: string; // which label is selected (controlled mode)
  onChange?: (label: string) => void; // fired when selection changes
  onClickHandlers?: (() => void)[];
  /** labels that can't be picked right now */
  disabledLabels?: string[];
}

const ToggleGroup: React.FC<ToggleGroupProps> = ({
  label,
  className = '',
  labels,
  selected,
  onChange,
  onClickHandlers = [],
  disabledLabels = [],
}) => {
  // Only use internal state if "selected" is not provided
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const isControlled = selected !== undefined;
  const currentIndex = isControlled
    ? labels.findIndex((l) => l.toLowerCase() === selected.toLowerCase())
    : activeIndex;

  return (
    <div className={`toggle-group ${label ? '' : 'is-unlabelled'} ${className}`}>
      {label && <label className="toggle-group-label">{label}</label>}
      <div className="toggle-group-options" role="radiogroup">
        {labels.map((text, i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={currentIndex === i}
            disabled={disabledLabels.includes(text)}
            className={`toggle-group-option ${currentIndex === i ? 'is-selected' : ''}`}
            onClick={() => {
              if (!isControlled) {
                setActiveIndex(i);
              }
              onChange?.(text);
              onClickHandlers[i]?.();
            }}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ToggleGroup;
