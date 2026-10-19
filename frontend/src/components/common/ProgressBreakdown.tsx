import React from 'react';
import { Check, History } from 'lucide-react';
import { dueCount } from '../../util/userCard';
import './ProgressBreakdown.css';

type Counts = { unseenCount: number; lastDueCount: number; enabledCount: number };

const percent = (count: number, total: number) => (total ? Math.round((count / total) * 100) : 0);

/**
 * The hover breakdown for the progress bar above the board: a pie of the
 * progress (blue = not due; new moves count as due), with the done and due
 * counts beside it and the chapter's move total under them. The caller
 * supplies the floating card around it.
 */
const ProgressBreakdown: React.FC<{ counts: Counts }> = ({ counts }) => {
  const { enabledCount } = counts;
  const due = Math.min(dueCount(counts), enabledCount);
  const done = enabledCount - due;
  return (
    <div className="progress-breakdown">
      <div
        className="progress-breakdown-pie"
        style={{ '--done-end': `${(enabledCount ? done / enabledCount : 0) * 360}deg` } as React.CSSProperties}
      />
      <table>
        <tbody>
          <tr>
            <td className="cell-icon cell-icon-done">
              <Check size={14} />
            </td>
            <td className="cell-label">Done</td>
            <td className="cell-count">{done}</td>
            <td className="cell-percent">{percent(done, enabledCount)}%</td>
          </tr>
          <tr>
            <td className="cell-icon cell-icon-due">
              <History size={14} />
            </td>
            <td className="cell-label">Due Now</td>
            <td className="cell-count">{due}</td>
            <td className="cell-percent">{percent(due, enabledCount)}%</td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td />
            <td className="cell-label">Moves</td>
            <td className="cell-count">{enabledCount}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

export default ProgressBreakdown;
