import { LucideUpload } from 'lucide-react';
import { create } from 'zustand';
import { useTrainerStore } from '../../store/state';
import BeckonLine from '../common/BeckonLine';

const ADD_CLICKED_KEY = 'chessrepeat:add-clicked';

function loadClicked(): boolean {
  try {
    return localStorage.getItem(ADD_CLICKED_KEY) === 'true';
  } catch {
    return false;
  }
}

// Shared, since a phone can have two of these buttons on screen at once.
const useAddClicked = create<{ clicked: boolean; markClicked: () => void }>((set) => ({
  clicked: loadClicked(),
  markClicked: () => {
    try {
      localStorage.setItem(ADD_CLICKED_KEY, 'true');
    } catch {
      // storage blocked — remembered for this tab only
    }
    set({ clicked: true });
  },
}));

/** Opens "Add to repertoire". The blue line circles it until its first click in
 *  this browser, and never again. */
const AddButton = ({ labelClassName }: { labelClassName?: string }) => {
  const setShowingAddToRepertoireMenu = useTrainerStore((s) => s.setShowingAddToRepertoireMenu);
  const { clicked, markClicked } = useAddClicked();

  return (
    <button
      type="button"
      onClick={() => {
        markClicked();
        setShowingAddToRepertoireMenu(true);
      }}
      aria-label="Add to repertoire"
      title="Add to repertoire"
      className="panel-action repertoire-add-btn"
    >
      <LucideUpload size={18} />
      <span className={labelClassName}>add</span>
      {!clicked && <BeckonLine />}
    </button>
  );
};

export default AddButton;
