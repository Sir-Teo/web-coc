import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { pageDensities, phonePages, phoneScale } from '../scripts/phone-pages.mjs';
import { nativePages } from '../scripts/vite-native-pages.mjs';

/** One square drawn `size` source units wide from a whole square page. */
const pack = (page: number, size: number, scale = 1) => ({
  levels: [{ level: 1, states: { walk: { scene: 'body', exports: ['walk'], scale } } }],
  scenes: {
    body: {
      exports: { walk: 1 },
      shapes: {
        2: [[0, [0, 0, 0, 0, size, 0, 1, 0, 0, size, 0, 1]]],
      },
      clips: { 1: { children: [2], frames: [[[0, 0, 0]]], timeline: [0] } },
      matrices: [[2, 0, 5, 0, 2, 5]],
      textures: { 0: { path: 'assets/troops-native/x/page.webp', width: page, height: page } },
    },
  },
});

it('measures texels per world pixel through clip, state and world scale', () => {
  // 1024 texels over 100 source units, doubled by the clip, halved by the state, 1.2 by the world.
  const [density] = pageDensities(pack(1024, 100, 0.5)).values();
  expect(density).toBeCloseTo(1024 / 120, 5);
});

it('never leaves a copy with fewer texels than the opening view of a phone draws', () => {
  for (let density = 1; density < 6; density += 0.05) {
    const scale = phoneScale(density);
    if (scale !== undefined) expect(density * scale).toBeGreaterThanOrEqual(1.25 - 1e-9);
  }
  // Too little to spare for a second file, some, and more than enough.
  expect(phoneScale(1.35)).toBeUndefined();
  expect(phoneScale(1.45)).toBeCloseTo(0.862, 3);
  expect(phoneScale(3)).toBe(0.75);
});

it('copies only large pages that a phone shrinks', () => {
  expect(phonePages(pack(2048, 500))).toHaveLength(1);
  // Small enough to load whole.
  expect(phonePages(pack(512, 100))).toEqual([]);
  // Already stretched on screen.
  expect(phonePages(pack(2048, 2000))).toEqual([]);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});
it.each([
  ['a phone', true, 390, 844, true],
  ['a phone on its side', true, 844, 390, true],
  ['a tablet', true, 820, 1180, false],
  ['a desktop', false, 1440, 960, false],
])('draws the smaller pages on %s: %s', async (_, coarse, width, height, expected) => {
  vi.stubGlobal('matchMedia', () => ({ matches: coarse }));
  vi.stubGlobal('screen', { width, height });
  vi.resetModules();
  const { runtimeBudget } = await import('../src/game/runtime-budget');
  expect(runtimeBudget.phonePages).toBe(expected);
});

it('removes a paged atlas from the build unless something still names it', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'paged-atlas-'));
  try {
    const source = 'assets/troops-native/giant';
    const dist = path.join(root, 'dist');
    await fs.cp(path.join('public', source), path.join(dist, source), { recursive: true });
    const before = JSON.parse(await fs.readFile(path.join(dist, source, 'graph.json'), 'utf8'));
    const atlases = Object.values<{ textures: Record<string, { path: string }> }>(before.scenes)
      .flatMap((scene) => Object.values(scene.textures))
      .map((texture) => texture.path);
    const [kept, ...rest] = [...new Set(atlases)];
    // The pack also draws from atlases it shares with other families.
    for (const atlas of atlases)
      await fs.cp(path.join('public', atlas), path.join(dist, atlas), { recursive: true });
    await fs.writeFile(path.join(dist, 'assets/main.js'), `load("/${kept}")`);
    const plugin = nativePages();
    plugin.configResolved({ command: 'build', root, publicDir: '', build: { outDir: 'dist' } });
    await plugin.closeBundle();
    const exists = (file: string) =>
      fs.access(path.join(dist, file)).then(
        () => true,
        () => false,
      );
    expect(await exists(kept)).toBe(true);
    for (const atlas of rest) expect(await exists(atlas)).toBe(false);
    const after = JSON.parse(await fs.readFile(path.join(dist, source, 'graph.json'), 'utf8'));
    for (const scene of Object.values<{ textures: Record<string, { path: string }> }>(after.scenes))
      for (const { path: page } of Object.values(scene.textures))
        expect(await exists(page)).toBe(true);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}, 60_000);
