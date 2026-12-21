// components/common/SwitchButton.tsx
import React from "react";
import "./Switch.css";

type SwitchButtonProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  title?: string;
};

export default function SwitchButton({ checked, onChange, ...rest }: SwitchButtonProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`switch ${checked ? "is-on" : ""}`}
      {...rest}
    >
      <div className="switch-knob" />
    </button>
  );
}
