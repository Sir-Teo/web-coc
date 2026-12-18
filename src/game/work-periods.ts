import type { Boost } from './magic-items';
import { SNACKS, type SnackState } from './snacks';

export type WorkPeriod = Boost & { multiplier: number };

/** The potion and snack each add only their extra work. Split at activation
 * and expiry so a completed job never receives savings from a later period. */
export function workPeriods(
  kind: 'builders' | 'laboratory' | 'pets',
  potion: Boost | undefined,
  multiplier: number,
  snacks: SnackState | undefined,
  from: number,
  until: number,
): WorkPeriod[] {
  const key = kind === 'builders' ? 'builder-bite' : 'study-soup';
  const timer = snacks?.[key];
  const periods: WorkPeriod[] = [];
  const add = (start: number, end: number, rate: number) => {
    if (end > start) periods.push({ start, applied: start, end, multiplier: rate });
  };
  let cursor = potion?.applied ?? until;
  const limit = Math.min(until, potion?.end ?? until);
  if (timer) {
    const rule = SNACKS[key];
    const snack = (start: number, end: number) => {
      start = Math.max(start, from);
      end = Math.min(end, until);
      if (end <= start) return;
      if (cursor >= limit) {
        add(start, end, rule.rate);
        return;
      }
      add(cursor, Math.min(start, limit), multiplier);
      add(start, Math.min(end, cursor), rule.rate);
      add(Math.max(start, cursor), Math.min(end, limit), multiplier + rule.rate - 1);
      add(Math.max(start, limit), end, rule.rate);
      cursor = Math.max(cursor, end);
    };
    let end = timer.end ?? 0;
    if (timer.start !== undefined) snack(timer.start, end);
    // Automatic uses extend an active snack, just like activateSnack.
    for (const when of timer.autoAt) {
      if (when >= until) break;
      const start = Math.max(when, end);
      end = start + rule.duration * 1000;
      snack(start, end);
    }
  }
  add(cursor, limit, multiplier);
  return periods;
}
