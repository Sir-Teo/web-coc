import { expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { hudAssets } from '../scripts/vite-hud-assets.mjs';

it('checks the source HUD files and preserves all runtime fields in bundled manifests', () => {
  const plugin = hudAssets();
  plugin.configResolved({ publicDir: 'public' });
  let count = 0;
  for (const name of readdirSync('reference/hud').filter((name) => name.endsWith('.json'))) {
    const source = readFileSync('reference/hud/' + name, 'utf8');
    const result = plugin.transform(source, '/repo/reference/hud/' + name)!;
    const expected = JSON.parse(source, (_, entry) => {
      if (entry?.path && entry.sha256) {
        count++;
        const { sha256, sourceSha256, rgbaSha256, ...runtime } = entry;
        if (
          runtime.source &&
          typeof runtime.source === 'object' &&
          !Array.isArray(runtime.source)
        ) {
          const { clip, frame, layer, layers, ...layout } = runtime.source;
          if (Object.keys(layout).length) runtime.source = layout;
          else delete runtime.source;
        }
        return runtime;
      }
      return entry;
    });
    expect(JSON.parse(result.code), name).toEqual(expected);
  }
  expect(count).toBeGreaterThanOrEqual(804);
});

it('rejects stale artwork and leaves unrelated integrity fields alone', () => {
  const plugin = hudAssets();
  plugin.configResolved({ publicDir: 'public' });
  const id = '/repo/reference/hud/test.json';
  const stale = JSON.stringify({ path: 'assets/hud-native/campaign.png', sha256: 'stale' });
  expect(() => plugin.transform(stale, id)).toThrow(/HUD checksum mismatch/);
  const sound = JSON.stringify({ path: 'assets/audio/hit.ogg', sha256: 'keep' });
  expect(plugin.transform(sound, id)?.code).toBe(sound);
  expect(plugin.transform(sound, '/repo/reference/troop-sounds/runtime.json')).toBeUndefined();
});

it('also verifies panel art outside the HUD folder and retains its sprite sheet coordinates', () => {
  const plugin = hudAssets();
  plugin.configResolved({ publicDir: 'public' });
  const id = '/reference/starter-challenges/ui-19.json';
  const source = readFileSync('.' + id, 'utf8');
  const before = JSON.parse(source);
  const after = JSON.parse(plugin.transform(source, id)!.code);
  expect(after.assets.tasks.source).toEqual(before.assets.tasks.source);
  expect(after.assets.tasks.path).toBe(before.assets.tasks.path);
  expect(after.assets.tasks.sha256).toBeUndefined();
  before.assets.tasks.sha256 = '0'.repeat(64);
  expect(() => plugin.transform(JSON.stringify(before), id)).toThrow(/HUD checksum mismatch/);
});
