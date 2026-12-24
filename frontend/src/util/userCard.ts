import type { Card } from 'ts-fsrs';
import type { Chapter, TrainableContext, TrainingData } from '../types/training';
import { PLAYGROUND_KEY, useAuthStore } from '../store/auth';

// Read the current user's SRS card from a node's training map. The map
// is keyed by username for signed-in users (server stamps it from the
// session) and by PLAYGROUND_KEY for the local-only playground.
export function userCard(data: TrainingData, username?: string): Card | null {
  const auth = useAuthStore.getState();
  const key = username ?? auth.user?.username ?? (!auth.isAuthenticated() ? PLAYGROUND_KEY : null);
  if (!key) return null;
  return data.training?.[key] ?? null;
}

// Study's target move with no card yet: it's taught (shown, then played)
// rather than quizzed.
export const isNewMove = (ctx: TrainableContext | null | undefined): boolean =>
  !!ctx?.targetMove && !userCard(ctx.targetMove.data);

// Everything study would put in front of you: never-seen moves plus the ones
// due for review. A move you haven't learned is due as much as one you've
// forgotten, so the UI only ever shows this one number.
export const dueCount = (chapter: Pick<Chapter, 'unseenCount' | 'lastDueCount'>): number =>
  chapter.unseenCount + chapter.lastDueCount;
