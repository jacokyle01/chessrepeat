import React, { useLayoutEffect, useRef, useState } from 'react';

type Option<T extends string> = {
  value: T;
  label: string;
  icon?: React.ReactNode;
  /** show just the icon, with the label as its tooltip and accessible name */
  iconOnly?: boolean;
};

/**
 * A row of mutually exclusive segments drawn like the Study / Edit
 * picker under the board: the recessed .control-tab track with the selected
 * segment raised out of it as a white chip that slides between segments. The
 * chip is measured off the active button's box, so it follows any width.
 */
export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = '',
  ariaLabel,
}: {
  options: Option<T>[];
  /** null selects nothing — the chip stays hidden until a segment is picked */
  value: T | null;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const [chip, setChip] = useState<{ left: number; top: number; width: number; height: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    const track = trackRef.current;
    const measure = () => {
      const btn = activeRef.current;
      if (!btn) return setChip(null);
      setChip({ left: btn.offsetLeft, top: btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight });
    };
    measure();
    if (!track) return;
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [value]);

  return (
    <div className={`control-tab ${className}`} ref={trackRef} role="tablist" aria-label={ariaLabel}>
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            ref={isActive ? activeRef : undefined}
            aria-label={opt.iconOnly ? opt.label : undefined}
            title={opt.iconOnly ? opt.label : undefined}
            onClick={() => onChange(opt.value)}
            className={`control-tab-btn segmented-btn ${isActive ? 'is-active' : ''}`}
          >
            {opt.icon}
            {!opt.iconOnly && opt.label}
          </button>
        );
      })}
      <div
        className="control-tab-chip"
        role="presentation"
        data-rendered={chip ? 'true' : 'false'}
        style={
          chip
            ? ({
                '--active-tab-left': `${chip.left}px`,
                '--active-tab-top': `${chip.top}px`,
                '--active-tab-width': `${chip.width}px`,
                '--active-tab-height': `${chip.height}px`,
              } as React.CSSProperties)
            : undefined
        }
      />
    </div>
  );
}
