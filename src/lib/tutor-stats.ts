/**
 * Tutor statistics by category (course).
 *
 * To protect student anonymity, a tutor's review average and written feedback
 * for a category only update after every 10 completed sessions in it. Until
 * then the tutor sees the figures from the last full block of 10 (or nothing
 * before the first 10). Feedback is shown without dates in a scrambled order,
 * so it can't be matched to a particular session.
 */

export const STATS_BLOCK = 10;

export interface CompletedSession {
  id: string;
  category: string; // course name
  startsAt: Date;
  rating: number | null; // the student's review, if they left one
  comment: string | null;
}

export interface CategoryStats {
  category: string;
  completed: number;
  released: number; // sessions included in the published figures
  nextUpdateIn: number; // sessions until the figures next update
  average: number | null;
  reviewCount: number;
  feedback: string[];
}

/** Deterministic scramble (stable across page loads, unrelated to time order). */
function scrambleKey(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function categoryStats(sessions: CompletedSession[]): CategoryStats[] {
  const byCat = new Map<string, CompletedSession[]>();
  for (const s of sessions) byCat.set(s.category, [...(byCat.get(s.category) ?? []), s]);

  return [...byCat.entries()]
    .map(([category, list]) => {
      const ordered = [...list].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
      const released = Math.floor(ordered.length / STATS_BLOCK) * STATS_BLOCK;
      const visible = ordered.slice(0, released);
      const ratings = visible.map((s) => s.rating).filter((r): r is number => r != null);
      const feedback = visible
        .filter((s) => s.comment?.trim())
        .sort((a, b) => scrambleKey(a.id) - scrambleKey(b.id))
        .map((s) => s.comment!.trim());
      return {
        category,
        completed: ordered.length,
        released,
        nextUpdateIn: STATS_BLOCK - (ordered.length % STATS_BLOCK),
        average: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 100) / 100 : null,
        reviewCount: ratings.length,
        feedback,
      };
    })
    .sort((a, b) => b.completed - a.completed || a.category.localeCompare(b.category));
}
