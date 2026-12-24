import React, { useEffect, useState } from 'react';
import { CheckIcon, CopyIcon } from 'lucide-react';

/**
 * Copies the FEN of the position on the board, as the copy-FEN shortcut does.
 * Sits in the chapter header beside the comments toggle; the icon turns into a
 * check for a moment once it's on the clipboard.
 */
const CopyFenButton: React.FC<{ copyFen: () => Promise<void> }> = ({ copyFen }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await copyFen();
      setCopied(true);
    } catch (err) {
      console.error('copying the FEN failed', err);
    }
  };

  const label = copied ? 'FEN copied' : 'Copy FEN';
  return (
    <button
      type="button"
      className="panel-action"
      onClick={() => void copy()}
      aria-label={label}
      title={label}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </button>
  );
};

export default CopyFenButton;
