import { expect, it } from 'vitest';
import { gzipSync } from 'node:zlib';
import original from '../reference/campaign/runtime.json';
import forged from '../reference/campaign/generated.json';
import { packCampaign, campaignTables } from '../scripts/vite-campaign.mjs';
import { readCampaignStages } from '../src/game/campaign-placements';

for (const [name, input] of [
  ['runtime', original],
  ['generated', forged],
] as const) {
  it(`keeps every ${name} board identical while deferring placements`, () => {
    const plugin = campaignTables();
    const json = JSON.stringify(input);
    const built = plugin.transform(json, `/repo/reference/campaign/${name}.json`)!;
    expect(built.code.length).toBeLessThan(json.length / 2);
    expect(gzipSync(built.code).length).toBeLessThan(gzipSync(json).length);
    const packed = JSON.parse(built.code);
    const stages = readCampaignStages(packed);
    expect(stages.map((stage) => stage.name)).toEqual(input.stages.map((stage) => stage.name));
    const lazy = (index: number) =>
      Object.getOwnPropertyDescriptor(stages[index], 'buildings')!.get;
    expect(stages.every((_, i) => lazy(i))).toBe(true);
    expect(readCampaignStages(packed)).toBe(stages);
    expect(lazy(0)).toBeDefined();
    const buildings = stages[0].buildings;
    expect(lazy(0)).toBeUndefined();
    expect(stages[0].buildings).toBe(buildings);
    expect(lazy(1)).toBeDefined();
    for (const key of ['activeModes', 'infernoStates', 'lateStates'] as const) {
      const index = stages.findIndex((stage) => Object.getOwnPropertyDescriptor(stage, key)?.get);
      if (index === -1) {
        expect(stages.every((stage) => !stage[key]?.length)).toBe(true);
        continue;
      }
      const stage = stages[index];
      const rows = stage[key];
      expect(Object.getOwnPropertyDescriptor(stage, key)?.get).toBeUndefined();
      expect(stage[key]).toBe(rows);
      readCampaignStages(packed);
      expect(stage[key]).toBe(rows);
    }
    expect(stages).toEqual(input.stages);
    expect(readCampaignStages(input)).toBe(input.stages);
  });
}

it('refuses to truncate a placement when the input format changes', () => {
  const pack = (buildings: number[][]) =>
    packCampaign({ stages: [{ ...original.stages[0], buildings }] });
  for (const row of [
    [1, -2, 1, 1],
    [1, 1, 255, 1],
    [1, 1, 1, 256],
    [1, 1.5, 1, 1],
    [1, 1, 1, 1, 1],
  ])
    expect(() => pack([row])).toThrow(/Unsupported campaign placement/);
  expect(() => pack(Array.from({ length: 257 }, (_, id) => [id, 1, 1, 1]))).toThrow(
    /Unsupported campaign placement/,
  );
});
