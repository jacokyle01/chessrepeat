import React from 'react';
import { dueCount } from '../../util/userCard';
import './ProgressBreakdown.css';

type Counts = { unseenCount: number; lastDueCount: number; enabledCount: number };

const moves = (n: number) => `move${n === 1 ? '' : 's'}`;

/**
 * The line shown on hovering a chapter's progress bar, above the board or in
 * its repertoire row. Trained = seen at least once; due counts new moves too,
 * as the bar does. The caller supplies the floating card around it.
 */
const ProgressBreakdown: React.FC<{ counts: Counts }> = ({ counts }) => {
  const { enabledCount, unseenCount } = counts;
  const due = Math.min(dueCount(counts), enabledCount);
  return (
    <>
      Trained {enabledCount - unseenCount}/{enabledCount} {moves(enabledCount)}. {due} {moves(due)} due now
    </>
  );
};

export default ProgressBreakdown;
