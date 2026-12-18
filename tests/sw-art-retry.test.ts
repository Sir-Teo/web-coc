import { afterAll, beforeAll, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const code = 'export const ready = true;';
const hud = '/assets/hud-native/v19/';
const army = hud + 'army-';
const firstRaid = [
  'battle-mode-wide',
  'battle-mode-locked',
  'attack-footer-army',
  'goblin-attack',
  'log-row',
  'result-home',
  'score-panel',
  'replay-speed',
];
const onDemand = ['goblin-route-5', 'attack-footer-pack5', 'army-recipe'];
let directory: string;
let worker: string;
let manifest: string;
beforeAll(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'art-retry-worker-'));
  await fs.mkdir(path.join(directory, '.vite'));
  const wizard = 'assets/troops-native/wizard';
  await fs.mkdir(path.join(directory, wizard), { recursive: true });
  const textures = [1, 8].map(level => ({ path: wizard + '/' + level + '.webp', levels: [level] }));
  await fs.writeFile(path.join(directory, wizard, 'graph.json'),
    JSON.stringify({ scenes: { wizard: { textures } } }));
  for (const page of textures) await fs.writeFile(path.join(directory, page.path), code);
  const goblinArt = path.join(directory, 'assets/buildings/goblin-native');
  await fs.mkdir(goblinArt, { recursive: true });
  await fs.writeFile(path.join(goblinArt, 'texture-8.webp'), 'first atlas page');
  await fs.writeFile(path.join(goblinArt, 'texture-37.webp'), 'second atlas page');
  await fs.mkdir(path.join(directory, 'assets/hud-native/v19'), { recursive: true });
  for (const name of ['area-troops', 'area-troops-wide', 'title-heroes', 'summary-minus', 'recipe'])
    await fs.writeFile(path.join(directory, army + name + '.webp'), code);
  for (const name of [...firstRaid, ...onDemand])
    await fs.writeFile(path.join(directory, hud + name + '.webp'), code);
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
    async warm(opening = false) {
      const pending: Promise<unknown>[] = [];
      listeners.get('message')!({
        data: { type: 'warm', opening, urls: [] },
        waitUntil: (value) => pending.push(value),
      });
      await Promise.all(pending);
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

it('warms both Army layouts and verifies hashes without downloading recipe cards', async () => {
  const good = runtime();
  const stale = runtime('old version');
  await good.warm();
  await stale.warm();
  for (const name of ['area-troops', 'area-troops-wide', 'title-heroes', 'summary-minus']) {
    const url = army + name + '.webp';
    expect(good.stored.has(url)).toBe(true);
    expect(stale.stored.has(url)).toBe(false);
  }
  expect(good.stored.has(army + 'recipe.webp')).toBe(false);
});

it('warms verified Battle and first-raid controls without fetching the map or pack tips', async () => {
  const good = runtime();
  const stale = runtime('old version');
  await good.warm();
  await stale.warm();
  for (const name of firstRaid) {
    const path = hud + name + '.webp';
    expect(good.stored.has(path), name).toBe(true);
    expect(stale.stored.has(path), name).toBe(false);
  }
  for (const name of onDemand) expect(good.stored.has(hud + name + '.webp'), name).toBe(false);
});

it('only warms the level-one Wizard page for the unfinished opening defense', async () => {
  const worker = runtime();
  const path = '/assets/troops-native/wizard/';
  await worker.warm();
  expect(worker.stored.has(path + '1.webp')).toBe(false);
  await worker.warm(true);
  expect(worker.stored.has(path + '1.webp')).toBe(true);
  expect(worker.stored.has(path + '8.webp')).toBe(false);
});
