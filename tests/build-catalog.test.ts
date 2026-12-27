import { describe, expect, it } from 'vitest';
import { GameModel } from '../src/game/model';
import { BUILDINGS, MAX_TOWNHALL, buildPrice, type BuildingKind } from '../src/game/data';
import { buildCatalog, defaultBuildFilter } from '../src/ui/build-catalog';

describe('Build planning', () => {
  it('matches actual pickup eligibility across Town Hall tiers, funds and builder workloads', () => {
    const m = new GameModel();
    const kinds = (Object.keys(BUILDINGS) as BuildingKind[]).filter((k) => k !== 'townhall');
    for (let level = 1; level <= MAX_TOWNHALL; level++) {
      m.townhall!.level = level;
      for (const [funds, busy] of [
        [0, false],
        [500, true],
        [100_000_000, false],
        [100_000_000, true],
      ] as const) {
        m.state.gold = m.state.elixir = m.state.dark = m.state.gems = funds;
        for (const b of m.state.buildings.filter((b) => b.kind === 'builder'))
          b.upgradeEnd = busy ? m.clock + 60000 : undefined;
        const shown = buildCatalog(m, 'All', { ...defaultBuildFilter, ready: true }).map(
          (row) => row.k,
        );
        const actual = kinds.filter((kind) => {
          m.beginBuild(kind, false);
          const eligible = m.placement === kind;
          m.cancel();
          return eligible;
        });
        expect(shown.sort(), `Town Hall ${level}, funds ${funds}, busy ${busy}`).toEqual(
          actual.sort(),
        );
      }
    }
  });

  it('matches building names in any word order within the current category', () => {
    const model = new GameModel();
    const find = (query: string, tab = 'All') =>
      buildCatalog(model, tab, { ...defaultBuildFilter, query }).map((row) => row.k);
    expect(find(' HUT  builders ')).toEqual(['builder']);
    expect(find('xBoW')).toEqual(['xbow']);
    expect(find('mine GOLD', 'Resources')).toEqual(['goldmine']);
    expect(find('mine GOLD', 'Defenses')).toEqual([]);
    expect(find('  ')).toEqual(find(''));
  });

  it('includes merge prices in currency filters while reserving Ready for direct pickup', () => {
    const m = new GameModel();
    m.townhall!.level = 18;
    m.state.gold = 24_000_000;
    const filter = { ...defaultBuildFilter, payment: 'gold', order: 'cost' } as const;
    const results = buildCatalog(m, 'Defenses', filter);
    const merge = results.find((row) => row.k === 'superwizardtower')!;
    expect(merge).toMatchObject({ state: 'merge', canPurchase: false, canDrag: false });
    expect(merge.price).toEqual({ resource: 'gold', cost: 24_000_000 });
    expect(merge.d.build).toBe(864_000);
    for (const options of [{ ready: true }, { payment: 'dark' }] as const)
      expect(
        buildCatalog(m, 'Defenses', { ...filter, ...options }).some(
          (row) => row.k === 'superwizardtower',
        ),
      ).toBe(false);
  });

  it('sorts ready projects by price and uses the next hut quote for gems', () => {
    const m = new GameModel();
    m.townhall!.level = 8;
    m.state.gems = m.state.elixir = 500_000;
    for (const descending of [false, true]) {
      const rows = buildCatalog(m, 'All', {
        ...defaultBuildFilter,
        payment: 'elixir',
        ready: true,
        order: 'cost',
        descending,
      });
      expect(rows.length).toBeGreaterThan(1);
      expect(rows.every((r) => r.price.resource === 'elixir')).toBe(true);
      const costs = rows.map((r) => r.price.cost);
      expect(costs).toEqual([...costs].sort((a, b) => (descending ? b - a : a - b)));
    }
    const huts = buildCatalog(m, 'All', { ...defaultBuildFilter, ready: true, payment: 'gems' });
    expect(huts.map((row) => row.k)).toEqual(['builder']);
    expect(huts[0].price).toEqual(buildPrice('builder', m.countOf('builder')));
  });
});
