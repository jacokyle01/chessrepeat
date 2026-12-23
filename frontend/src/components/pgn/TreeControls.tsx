//TODO more robust implementation of moving - store logic in state.ts file
//TODO refactor:
// use number indexes into tree,
// put logic into state
// see en-crossaint

import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import { firstMove as first, lastMove as last, nextMove as next, prevMove as prev } from '../../util/navigation';
import BeckonLine from '../common/BeckonLine';
import './TreeControls.css';
/**
 * `inline` is the phone copy that sits in the row under the board, between
 * Study/Edit and the settings pill, in place of the bar under the move
 * tree. It's a plain recessed track like its neighbours rather than the bar's
 * separate chips, and only steps back and forward — first / last don't earn
 * their room on a phone.
 */
const PgnControls = ({ inline = false }: { inline?: boolean }) => {
  const selectedPath = useTrainerStore().selectedPath || '';
  const selectedNode = useTrainerStore().selectedNode;

  const trainingPath = useTrainerStore().trainableContext?.startingPath || '';

  const trainingMethod = useTrainerStore().trainingMethod;

  const atStart = selectedPath === '';
  const atEnd =
    trainingMethod === 'edit' ? !selectedNode?.children?.[0] : selectedPath.length >= trainingPath.length;
  // While training, having stepped back off the position being trained, the
  // way back to it is what you want next — so that arrow calls for attention.
  const beckonLast = trainingMethod !== 'edit' && !atEnd;

  return (
    <div
      id={inline ? undefined : 'pgn-control'}
      className={`control-tab ${inline ? 'pgn-control-inline' : ''}`}
    >
      {!inline && (
        <button
          onClick={first}
          disabled={atStart}
          aria-label="First move"
          className="control-tab-btn pgn-control-btn"
        >
          <ChevronFirst size={20} />
        </button>
      )}
      <button
        onClick={prev}
        disabled={atStart}
        aria-label="Previous move"
        className="control-tab-btn pgn-control-btn"
      >
        <ChevronLeft size={inline ? 18 : 20} />
      </button>
      <button
        onClick={next}
        disabled={atEnd}
        aria-label="Next move"
        className="control-tab-btn pgn-control-btn"
      >
        <ChevronRight size={inline ? 18 : 20} />
      </button>
      {!inline && (
        <button
          onClick={last}
          disabled={atEnd}
          aria-label="Last move"
          className="control-tab-btn pgn-control-btn"
        >
          <ChevronLast size={20} />
          {beckonLast && <BeckonLine />}
        </button>
      )}
    </div>
  );
};

export default PgnControls;
