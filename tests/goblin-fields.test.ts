import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { goblinField } from '../src/game/native-campaign';
import type { Battle } from '../src/game/model';
import catalog from '../reference/campaign/catalog.json';

it('selects the field and base atlas from every pinned Goblin village row', () => {
  const fields = new Map<string, number>();
  for (const { stage, family, nativeRows } of catalog.stages) {
    const battle = { catalog: 'goblin-v1', index: stage - 1 } as Battle;
    const field = goblinField(battle);
    if (family !== 'goblin') {
      expect(field).toBeUndefined();
      continue;
    }
    const background = (nativeRows[0] as { VillageBackground?: string }).VillageBackground;
    const key =
      background === '60000050'
        ? 'goblin-field-2'
        : background === '60000051'
          ? 'goblin-field-3'
          : 'payback-field';
    expect(field?.key, 'stage ' + stage).toBe(key);
    const dir = background === '60000051' ? '/assets/environment/campaign/npc3' : '/assets/payback';
    expect(field?.bases).toBe(dir);
    if (!fields.has(key)) {
      for (const path of [
        field!.path,
        ...[2, 3, 4, 5].map((n) => dir + '/base_' + n + 'x' + n + '.webp'),
      ])
        expect(readFileSync('public' + path).toString('ascii', 8, 12)).toBe('WEBP');
    }
    fields.set(key, (fields.get(key) ?? 0) + 1);
  }
  expect(Object.fromEntries(fields)).toEqual({
    'payback-field': 64,
    'goblin-field-2': 23,
    'goblin-field-3': 3,
  });
  expect(goblinField(null)).toBeUndefined();
  for (const mode of [
    { regularMatch: true },
    { ladder: {} },
    { practice: true },
    { catalog: 'valley-v1' },
    { index: 103 },
  ])
    expect(goblinField({ catalog: 'goblin-v1', index: 10, ...mode } as Battle)).toBeUndefined();
});
