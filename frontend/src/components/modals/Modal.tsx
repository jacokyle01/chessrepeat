//TODO use modal in framework?

import { XIcon } from 'lucide-react';
import './modals.css';
import './Modal.css';

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** extra class on the scrim; use `is-stacked` to sit above another open modal. */
  scrimClassName?: string;
  /** extra class on the card, e.g. a width modifier */
  cardClassName?: string;
}> = ({ open, onClose, title, children, scrimClassName = '', cardClassName = '' }) => {
  if (!open) return null;
  return (
    <div className={`simple-modal-scrim ${scrimClassName}`}>
      <div className={`simple-modal-card ${cardClassName}`} role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        <div>{children}</div>
        <button onClick={onClose} className="simple-modal-close" aria-label="Close" type="button">
          <XIcon />
        </button>
      </div>
    </div>
  );
};
