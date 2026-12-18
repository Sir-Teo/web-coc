import { advanceWorkHelper } from './helper-potion-timing';
import type { HelperState } from './helpers';
import { advanceBoost, boostItem, MAGIC_ITEMS } from './magic-items';
import type { HeroKind } from './native-hero-data';
import type { Building, GameModel } from './model';
import { workPeriods } from './work-periods';

/** Forecast only this job. Future automatic snacks and returning helpers use
 * the same work schedule as an offline tick, without touching the save. */
export function forecastWork(
  m: GameModel,
  boost: 'builders' | 'laboratory' | 'pets',
  end: number,
  helper?: HelperState,
  seconds = m.boostLeft(boost),
) {
  const snack = m.state.snacks?.[boost === 'builders' ? 'builder-bite' : 'study-soup'];
  if (!seconds && !snack && !helper?.job) return { end, saved: 0 };
  const potion = seconds
    ? { start: m.clock, applied: m.clock, end: m.clock + seconds * 1000 }
    : undefined;
  const { multiplier } = MAGIC_ITEMS[boostItem(boost)].effect as { multiplier: number };
  const periods = workPeriods(boost, potion, multiplier, m.state.snacks, m.clock, end);
  const timer = {
    get end() {
      return end;
    },
    move(ms: number) {
      end -= ms;
    },
  };
  if (helper?.job) {
    const copy: HelperState = { ...helper, saved: 0, job: { ...helper.job } };
    advanceWorkHelper(boost === 'builders' ? 'builder' : 'lab', copy, periods, end, () => timer);
    return { end, saved: copy.saved ?? 0 };
  }
  for (const period of periods) advanceBoost(period, period.multiplier, [timer], end);
  return { end, saved: 0 };
}

export function buildingFinishAt(m: GameModel, b: Building) {
  if (!b.upgradeEnd) return m.clock;
  const helper = m.helper('builder');
  const target = helper?.job?.target;
  const assigned =
    target && 'building' in target && target.building === b.id && target.level === b.level;
  if (!assigned && !m.state.boosts?.builders && !m.state.snacks?.['builder-bite'])
    return b.upgradeEnd;
  return forecastWork(m, 'builders', b.upgradeEnd, assigned ? helper : undefined).end;
}

export function heroFinishAt(m: GameModel, kind: HeroKind, end: number) {
  const helper = m.helper('builder');
  const target = helper?.job?.target;
  const assigned =
    target &&
    'hero' in target &&
    target.hero === kind &&
    target.level === m.heroProgress(kind)?.level;
  return forecastWork(m, 'builders', end, assigned ? helper : undefined).end;
}

// Only a helper assigned to this level can accelerate the active research.
export function laboratoryFinishAt(m: GameModel) {
  const r = m.state.research;
  if (!r) return m.clock;
  const helper = m.helper('lab');
  const target = helper?.job?.target;
  const assigned =
    target &&
    'research' in target &&
    target.research === r.kind &&
    target.level === m.researchLevel(r.kind);
  return forecastWork(m, 'laboratory', r.end, assigned ? helper : undefined).end;
}
