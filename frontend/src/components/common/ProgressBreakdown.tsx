import React from 'react';
import { GraduationCap, History } from 'lucide-react';
import './ProgressBreakdown.css';

type Counts = { unseenCount: number; lastDueCount: number; enabledCount: number };

// The learn / due split of a chapter as conic-gradient angles: each slice is
// that count's share of the enabled moves, handed over as the angle where it
// ends. Whatever is left of the circle is the moves that are neither.
export const progressSlices = ({ unseenCount, lastDueCount, enabledCount }: Counts) => {
  const total = enabledCount || 1;
  const unseenRatio = Math.min(unseenCount / total, 1);
  const dueRatio = Math.min(lastDueCount / total, 1 - unseenRatio);
  return {
    '--unseen-end': `${unseenRatio * 360}deg`,
    '--due-end': `${(unseenRatio + dueRatio) * 360}deg`,
  } as React.CSSProperties;
};

const percent = (count: number, total: number) => (total ? Math.round((count / total) * 100) : 0);

/**
 * The hover breakdown shared by the progress bar above the board and the ring
 * on each chapter row: a pie of the split, with the counts beside it and the
 * chapter's move total under them. Callers supply the floating card around it.
 *
 * `compact` is the short version for the chapter rows: a smaller ring with the
 * move total in its middle instead of on a row of its own.
 */
const ProgressBreakdown: React.FC<{ counts: Counts; compact?: boolean }> = ({ counts, compact }) => {
  const { unseenCount, lastDueCount, enabledCount } = counts;
  return (
    <div className={`progress-breakdown ${compact ? 'is-compact' : ''}`}>
      {compact ? (
        <div className="progress-breakdown-ring">
          <div className="progress-breakdown-pie" style={progressSlices(counts)} />
          <span className="progress-breakdown-total" title="Moves">
            {enabledCount}
          </span>
        </div>
      ) : (
        <div className="progress-breakdown-pie" style={progressSlices(counts)} />
      )}
      <table>
        <tbody>
          <tr>
            <td className="cell-icon cell-icon-learn">
              <GraduationCap size={14} />
            </td>
            <td className="cell-label">To Learn</td>
            <td className="cell-count">{unseenCount}</td>
            <td className="cell-percent">{percent(unseenCount, enabledCount)}%</td>
          </tr>
          <tr>
            <td className="cell-icon cell-icon-due">
              <History size={14} />
            </td>
            <td className="cell-label">Due Now</td>
            <td className="cell-count">{lastDueCount}</td>
            <td className="cell-percent">{percent(lastDueCount, enabledCount)}%</td>
          </tr>
        </tbody>
        {!compact && (
          <tfoot>
            <tr>
              <td />
              <td className="cell-label">Moves</td>
              <td className="cell-count">{enabledCount}</td>
              <td />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
};

export default ProgressBreakdown;
