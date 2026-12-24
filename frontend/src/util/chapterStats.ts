import type { Chapter } from '../types/training';
import { forEachNode } from './tree';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// When a trained move next comes up, bucketed. Each bucket holds the moves
// due after the previous bucket's limit and up to its own; "Now" is
// everything already due.
export const SCHEDULE_BUCKETS: { label: string; title: string; upTo: number }[] = [
  { label: 'Now', title: 'Due now', upTo: 0 },
  { label: '1d', title: 'Within a day', upTo: DAY },
  { label: '1w', title: 'Within a week', upTo: 7 * DAY },
  { label: '1m', title: 'Within a month', upTo: 30 * DAY },
  { label: '3m', title: 'Within three months', upTo: 90 * DAY },
  { label: '1y', title: 'Within a year', upTo: 365 * DAY },
  { label: '1y+', title: 'More than a year away', upTo: Infinity },
];

export type ChapterStats = {
  /** trainable moves in the chapter */
  total: number;
  /** moves this user has a card for */
  trained: number;
  /** moves this user has never seen */
  unseen: number;
  /** trained moves due for review now */
  dueNow: number;
  /** trained moves per SCHEDULE_BUCKETS entry, in the same order */
  schedule: number[];
};

/**
 * Everyone with training progress in the chapter — the keys of the per-move
 * training maps (usernames, or the playground key when signed out) — with
 * `current` first when given, since it's who you'll most often look at.
 */
export function trainingUsers(chapter: Chapter, current?: string | null): string[] {
  const users = new Set<string>();
  forEachNode(chapter.root, (node) => {
    if (!node.data?.enabled) return;
    for (const key of Object.keys(node.data.training ?? {})) users.add(key);
  });
  const rest = [...users].filter((u) => u !== current).sort();
  return current ? [current, ...rest] : rest;
}

/** One user's progress through a chapter, as of `now`. */
export function chapterStats(chapter: Chapter, user: string, now = Date.now()): ChapterStats {
  const stats: ChapterStats = {
    total: 0,
    trained: 0,
    unseen: 0,
    dueNow: 0,
    schedule: SCHEDULE_BUCKETS.map(() => 0),
  };
  forEachNode(chapter.root, (node) => {
    const d = node.data;
    if (!d?.enabled) return;
    stats.total++;
    const card = d.training?.[user];
    if (!card) {
      stats.unseen++;
      return;
    }
    stats.trained++;
    const msTilDue = new Date(card.due).getTime() - now;
    if (msTilDue <= 0) stats.dueNow++;
    const bucket = SCHEDULE_BUCKETS.findIndex((b) => msTilDue <= b.upTo);
    stats.schedule[bucket]++;
  });
  return stats;
}
