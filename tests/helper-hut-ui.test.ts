import {
  applyHelperReview,
  reviewAssignment,
  reviewConversion,
  reviewStop,
} from '../src/ui/helper-review';
import { describe, expect, it } from 'vitest';
import { GameModel, makeBuilding } from '../src/game/model';
import {
  alchemistCap,
  CONVERT_RESOURCES,
  HELPER_KINDS,
  helperLevels,
  startHelperJob,
  type HelperTarget,
} from '../src/game/helpers';
import { conversionQuote, helperSessionPreview, helperTargetDetail } from '../src/ui/helper-hut';

function village(th = 18) {
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, th),
    makeBuilding(2, 'helperhut', 10, 10),
  ];
  let id = 10;
  for (const k of ['goldstorage', 'elixirstorage', 'darkstorage'] as const)
    for (let i = 0; i < m.maxCount(k); i++)
      m.state.buildings.push(makeBuilding(id++, k, 4 + i * 4, 28, m.maxLevel(k)));
  m.state.gems = 100_000;
  m.state.helpers = {};
  m.state.boosts = {};
  return m;
}

describe('Helper Hut display projections', () => {
  for (const kind of HELPER_KINDS) {
    it(`quotes each ${kind} level and exact TH/gem gate`, () => {
      const m = village();
      for (const row of helperLevels(kind)) {
        m.townhall!.level = row.townHall - 1;
        expect(m.helperNext(kind)).toEqual(row);
        expect(m.helperBlocker(kind)).toContain(`Town Hall level ${row.townHall}`);
        m.townhall!.level = row.townHall;
        if (row.cost) {
          m.state.gems = row.cost - 1;
          expect(m.helperBlocker(kind)).toBe('Not enough gems.');
        }
        m.state.gems = row.cost;
        expect(m.helperBlocker(kind)).toBeUndefined();
        expect(m.buyHelper(kind)).toBe(true);
        expect(m.state.gems).toBe(0);
        expect(m.helper(kind)?.level).toBe(row.level);
      }
      expect(m.helperNext(kind)).toBeUndefined();
      expect(m.helperBlocker(kind)).toContain('Maximum level');
    });
  }
  for (const row of helperLevels('alchemist'))
    for (const from of CONVERT_RESOURCES)
      for (const to of CONVERT_RESOURCES.filter((r) => r !== from))
        it(`matches model conversion ${from} → ${to} at level ${row.level}, capped and full storage`, () => {
          const m = village();
          m.state.helpers = { alchemist: { level: row.level } };
          const cap = alchemistCap(row.level, from);
          for (const room of [0, 123, m.resourceCap(to)]) {
            m.state.helpers.alchemist!.readyAt = undefined;
            m.state[from] = cap + 1234;
            m.state[to] = m.resourceCap(to) - room;
            const quote = conversionQuote(m, from, to, null);
            const before = m.state[to];
            expect(quote.max).toBe(cap);
            expect(quote.kept + quote.lost).toBe(quote.out);
            expect(m.convertResources(from, to, quote.take)).toBe(true);
            expect(m.state[from]).toBe(1234);
            expect(m.state[to] - before).toBe(quote.kept);
          }
        });
  it('clamps a source balance decrease, zero, and same-resource selection', () => {
    const m = village();
    m.state.helpers = { alchemist: { level: 1 } };
    m.state.gold = 1000;
    expect(conversionQuote(m, 'gold', 'elixir', 10000).take).toBe(1000);
    expect(conversionQuote(m, 'gold', 'elixir', 0).take).toBe(0);
    expect(conversionQuote(m, 'gold', 'gold', null).take).toBe(0);
    m.state.gold = 0;
    expect(conversionQuote(m, 'gold', 'dark', null)).toMatchObject({ take: 0, max: 0, out: 0 });
  });
  it('distinguishes ordinary, construction, weapon, guardian, gear-up, supercharge and module jobs', () => {
    const m = village();
    const b = makeBuilding(42, 'cannon', 8, 9, 12);
    m.state.buildings.push(b);
    const target = { building: b.id, level: b.level };
    expect(helperTargetDetail(m, target)).toBe('Defense upgrade · Level 12 → 13 · Tile 8, 9');
    b.constructing = true;
    expect(helperTargetDetail(m, target)).toContain('Construction');
    b.constructing = false;
    b.improving = 'gearup';
    expect(helperTargetDetail(m, target)).toContain('Gear-up');
    b.improving = 'supercharge';
    b.supercharge = 1;
    expect(helperTargetDetail(m, target)).toContain('Supercharge 1 → 2');
    b.improving = 'weapon';
    b.weaponLevel = 4;
    expect(helperTargetDetail(m, target)).toContain('Weapon · Level 4 → 5');
    b.improving = 'guardian';
    b.guardianLevel = 3;
    expect(helperTargetDetail(m, target)).toContain('Level 3 → 4');
    b.improving = 'module';
    b.moduleUpgrade = { kind: 'candle', module: 1 };
    b.craftedModules = { candle: [1, 6, 1] };
    expect(helperTargetDetail(m, target)).toContain('Level 6 → 7');
    expect(helperTargetDetail(m, { hero: 'king', level: 12 })).toBe('Hero upgrade · Level 12 → 13');
    expect(helperTargetDetail(m, { research: 'lightning', level: 3 })).toBe(
      'Research · Level 3 → 4',
    );
  });
  for (const kind of ['builder', 'lab'] as const) {
    it(`projects ${kind} early completion and potion expiry`, () => {
      const m = village();
      m.state.helpers = { [kind]: { level: 4 } };
      const boost = kind === 'builder' ? 'builders' : 'laboratory';
      const extra = kind === 'builder' ? 9 : 23;
      const target: HelperTarget =
        kind === 'builder' ? { building: 1, level: 18 } : { research: 'archer', level: 1 };
      const preview = (seconds: number) =>
        helperSessionPreview(m, kind, { target, end: m.clock + seconds * 1000 });
      expect(preview(600)).toEqual({
        remaining: 600,
        elapsed: 120,
        saved: 480,
        finishes: true,
      });
      expect(preview(100000)).toEqual({
        remaining: 100000,
        elapsed: 3600,
        saved: 14400,
        finishes: false,
      });
      m.state.boosts = { [boost]: { start: m.clock, applied: m.clock, end: m.clock + 60_000 } };
      const total = (5 + extra) * 60 + 5 * 120;
      expect(preview(total)).toEqual({
        remaining: 900,
        elapsed: 180,
        saved: 720,
        finishes: true,
      });
    });
  }
});

it('keeps future automatic snacks and recurring sessions out of today’s helper credit', () => {
  const m = village();
  const hour = 3600000;
  const h = (m.state.helpers!.lab = { level: 4 });
  const target = { research: 'archer', level: 1 } as const;
  startHelperJob('lab', h, target, m.clock, true);
  m.state.research = { kind: 'archer', end: m.clock + 40 * hour };
  m.addMagicItem('study-soup');
  const original = structuredClone(m.state);
  const preview = helperSessionPreview(m, 'lab', m.helperJobs('lab')[0]);
  expect(m.state).toEqual(original);
  expect(preview).toEqual({ elapsed: 3600, saved: 14400, finishes: false, remaining: 29 * 3600 });
  const finish = m.clock + preview.remaining * 1000;
  m.tick(finish - 1);
  expect(m.state.research?.end).toBe(finish);
  m.tick(finish);
  expect(m.state.research).toBeUndefined();
});

describe('Helper Hut confirmations', () => {
  it('allows elapsed work but rejects replacement targets and replayed approvals', () => {
    const m = village();
    m.state.helpers = { lab: { level: 4 } };
    m.state.research = { kind: 'archer', end: m.clock + 600000 };
    const review = () => reviewAssignment(m, 'lab', m.helperJobs('lab')[0], true)!;
    const replaced = review();
    m.state.research = { ...m.state.research };
    expect(applyHelperReview(m, replaced)).toBe(false);
    const current = review();
    m.state.research.end -= 1000;
    expect(applyHelperReview(m, current)).toBe(true);
    expect(applyHelperReview(m, current)).toBe(false);
    const stale = reviewStop(m, 'lab')!;
    const h = m.helper('lab')!;
    h.job = { ...h.job! };
    expect(applyHelperReview(m, stale)).toBe(false);
    const stop = reviewStop(m, 'lab')!;
    expect(applyHelperReview(m, stop)).toBe(true);
    expect(h.job.repeat).toBeUndefined();
    expect(applyHelperReview(m, stop)).toBe(false);
  });

  it('locks the input and stored output even when maximum conversion was selected', () => {
    const m = village();
    m.state.helpers = { alchemist: { level: 1 } };
    m.state.gold = 100000;
    m.state.elixir = m.resourceCap('elixir') - 100;
    const review = reviewConversion(m, 'gold', 'elixir', null)!;
    expect(review.quote.kept).toBe(100);
    m.state.elixir++;
    expect(applyHelperReview(m, review)).toBe(false);
    expect(m.state.gold).toBe(100000);
    m.state.elixir--;
    m.state.gold += 50000;
    expect(applyHelperReview(m, review)).toBe(true);
    expect(m.state.gold).toBe(150000 - review.quote.take);
    expect(m.state.elixir).toBe(m.resourceCap('elixir'));
    expect(applyHelperReview(m, review)).toBe(false);
  });
});
