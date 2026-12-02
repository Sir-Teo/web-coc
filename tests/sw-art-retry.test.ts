import { afterAll, beforeAll, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const code = 'export const ready = true;';
let directory: string;
let worker: string;
let manifest: string;
beforeAll(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'art-retry-worker-'));
  await fs.mkdir(path.join(directory, '.vite'));
  const goblinArt = path.join(directory, 'assets/buildings/goblin-native');
  await fs.mkdir(goblinArt, { recursive: true });
  const hud = path.join(directory, 'assets/hud-native');
  await fs.mkdir(hud, { recursive: true });
  await fs.writeFile(path.join(hud, 'producer-purchase.webp'), 'purchase review');
  await fs.writeFile(path.join(hud, 'producer-boost-left.webp'), 'running boost');
  await fs.writeFile(path.join(hud, 'gem-purchase-dialog.webp'), 'gem confirmation');
  for (const face of ['info-cannons', 'info-barbarian', 'info-tombstone', 'info-grass', 'info-shell', 'info-header', 'info-field',
    'info-well', 'info-stat', 'info-price', 'info-item', 'info-hp', 'info-damage', 'info-sword', 'info-bars',
    'hall-close', 'shop-turf', 'shop-gems', 'producer-info-gain', 'info-burst', 'cannon-mode-normal', 'cannon-mode-burst', 'archer-tower-mode-long', 'archer-tower-mode-fast', 'shop-gold']) await fs.writeFile(path.join(hud, face + '.webp'), face);
  await fs.mkdir(path.join(hud, 'magic-inventory'));
  for (const face of ['battle-log', 'replay-play', 'replay-pause', 'replay-speed', 'advanced-setting-button', 'advanced-setting-off', 'advanced-setting-info', 'advanced-setting-row', 'match-clouds', 'raid-rail', 'raid-next', 'raid-fast-forward', 'raid-end',
    'deployment-ring', 'raid-hero', 'raid-pet-frame', 'hero-level', 'army-hero-level-boost', 'raid-hero-level-boost', 'magic-inventory/use-review',
    'deploy-popup-phone', 'deploy-popup-tablet', 'deploy-slider-track', 'deploy-slider-fill',
    'deploy-slider-knob', 'deploy-rows-on', 'deploy-rows-off', 'deploy-close', 'deploy-reset'])
    await fs.writeFile(path.join(hud, face + '.webp'), face);
  for (const face of ['cancel', 'finish', 'book', 'stop', 'book-dialog', 'progress', 'master-builder', 'gear-review'])
    await fs.writeFile(path.join(hud, 'job-' + face + '.webp'), face);
  for (const face of ['gold', 'elixir', 'dark', 'gems', 'plus'])
    await fs.writeFile(path.join(hud, 'wallet-' + face + '.webp'), face);
  await fs.writeFile(path.join(hud, 'match-clouds.json'), '{}');
  await fs.mkdir(path.join(hud, 'deployment-target'));
  for (const page of [1, 2, 3, 4])
    await fs.writeFile(path.join(hud, 'deployment-target', 'texture-' + page + '.webp'), 'target');
  const cardArt = path.join(directory, 'assets/payback');
  await fs.mkdir(cardArt);
  for (const face of ['card', 'badge']) await fs.writeFile(path.join(cardArt, face + '.webp'), face);
  const books = path.join(directory, 'assets/magic-items-native');
  await fs.mkdir(books);
  for (const book of ['book-of-building', 'book-of-everything', 'builder-potion', 'hammer-of-building', 'hero-potion'])
    await fs.writeFile(path.join(books, book + '.webp'), book);
  await fs.writeFile(path.join(goblinArt, 'texture-8.webp'), 'first atlas page');
  await fs.writeFile(path.join(goblinArt, 'texture-37.webp'), 'second atlas page');
  await fs.writeFile(path.join(directory, 'index.html'), '<html></html>');
  await fs.writeFile(path.join(directory, 'assets/main.js'), 'export {};');
  await fs.writeFile(path.join(directory, 'assets/late.js'), code);
  await fs.writeFile(
    path.join(directory, '.vite/manifest.json'),
    JSON.stringify({
      'main.ts': { file: 'assets/main.js', isEntry: true },
      'late.ts': { file: 'assets/late.js', isDynamicEntry: true },
    }),
  );
  await promisify(execFile)(process.execPath, ['scripts/build-sw.mjs', directory]);
  worker = await fs.readFile(path.join(directory, 'sw.js'), 'utf8');
  const name = (await fs.readdir(directory)).find((name) => name.startsWith('sw-manifest.'))!;
  manifest = await fs.readFile(path.join(directory, name), 'utf8');
});
afterAll(async () => {
  if (directory) await fs.rm(directory, { recursive: true, force: true });
});

function runtime(body = code) {
  const stored = new Map<string, Response>([['/__crown-sw-manifest', new Response(manifest)]]);
  const key = (request: string | { url: string }) => {
    const url = new URL(typeof request === 'string' ? request : request.url, 'https://game.test');
    return url.pathname + url.search;
  };
  const cache = {
    match: async (request: string | { url: string }) => stored.get(key(request))?.clone(),
    put: async (request: string, response: Response) => {
      stored.set(key(request), response.clone());
    },
  };
  const listeners = new Map<string, (event: unknown) => void>();
  let online = true;
  vm.runInNewContext(worker, {
    self: {
      location: new URL('https://game.test'),
      addEventListener: (type, handler) => listeners.set(type, handler),
    },
    caches: { open: async () => cache, match: cache.match },
    fetch: async () => {
      if (!online) throw Error('Offline');
      const response = new Response(body);
      Object.defineProperty(response, 'type', { value: 'basic' });
      return response;
    },
    URL,
    Response,
    Uint8Array,
    crypto: webcrypto,
  });
  return {
    stored,
    offline: () => {
      online = false;
    },
    async request(suffix: string) {
      let response: Promise<Response>;
      const pending: Promise<unknown>[] = [];
      listeners.get('fetch')!({
        request: {
          method: 'GET',
          url: 'https://game.test/assets/late.js' + suffix,
          mode: 'cors',
          headers: new Headers(),
        },
        respondWith: (value) => {
          response = value;
        },
        waitUntil: (value) => pending.push(value),
      });
      const result = await response!;
      await Promise.all(pending);
      return result;
    },
  };
}

it('stores a verified art retry under its canonical URL for the next offline visit', async () => {
  const worker = runtime();
  expect(await (await worker.request('?art-retry=1')).text()).toBe(code);
  expect(worker.stored.has('/assets/late.js')).toBe(true);
  worker.offline();
  expect(await (await worker.request('?art-retry=2')).text()).toBe(code);
  expect(await (await worker.request('')).text()).toBe(code);
});

it('never stores a retry response from another release or an HTML fallback', async () => {
  const worker = runtime('<html>New release</html>');
  await worker.request('?art-retry=2');
  expect(worker.stored.has('/assets/late.js')).toBe(false);
  worker.offline();
  await expect(worker.request('')).rejects.toThrow('Offline');
});

it.each(['?theme=dark', '?art-retry=1&variant=other', '?art-retry=invalid'])(
  'keeps unrelated or malformed query URLs out of the canonical cache (%s)',
  async (query) => {
    const worker = runtime();
    await worker.request(query);
    expect(worker.stored.has('/assets/late.js')).toBe(false);
  },
);
