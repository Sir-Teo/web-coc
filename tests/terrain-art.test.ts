import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each([
  ['the AVIF where the browser decodes it', true, /\.avif$/],
  ['the WebP elsewhere', false, /\.webp$/],
])('loads %s', async (_, supported, file) => {
  vi.stubGlobal(
    'Image',
    class {
      src = '';
      decode() {
        expect(this.src).toMatch(/^data:image\/avif;base64,/);
        return supported ? Promise.resolve() : Promise.reject(new Error('unsupported'));
      }
    },
  );
  const terrain = await import('../src/game/terrain-art');
  expect(terrain.terrainUrl).toMatch(/\.webp$/);
  await terrain.chooseTerrain();
  expect(terrain.terrainUrl).toMatch(file);
});
