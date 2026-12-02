// Generates the offline service worker for a production build.
//
// The application shell, Payback landmark pages and paid producer boost states are precached.
// The previous complete cache keeps serving if a required download fails.
// The page sends the art it used during boot (see src/offline.ts) for best-effort
// caching before activation. Other files are cached the first time they are fetched. Every build file has
// a content hash in the manifest, so an update copies unchanged files from the
// previous cache instead of downloading them again.
//
// Usage: node scripts/build-sw.mjs [distDir]
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const dist = process.argv[2] ?? 'dist';

async function walk(dir) {
  const result = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    // Dotfiles (Vite's .vite/manifest.json) are build metadata; Hosting ignores them too.
    if (entry.name.startsWith('.')) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...(await walk(p)));
    else result.push(p);
  }
  return result;
}
const toUrl = (file) => '/' + path.relative(dist, file).split(path.sep).join('/');

// Vite's chunk graph (build.manifest): the files the entry imports statically, which is all a
// boot needs. Lazily imported chunks (the late campaign scene, the developer panel) are cached
// when first used instead of downloaded by every install. The manifest stays in dist/.vite,
// which firebase.json's dotfile rule keeps out of the deploy, so this script can run again.
const viteManifestPath = path.join(dist, '.vite', 'manifest.json');
const viteManifest = JSON.parse(await fs.readFile(viteManifestPath, 'utf8'));
const bootFiles = new Set();
{
  const seen = new Set();
  const visit = (key) => {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = viteManifest[key];
    if (!chunk) return;
    bootFiles.add('/' + chunk.file);
    for (const css of chunk.css ?? []) bootFiles.add('/' + css);
    for (const imported of chunk.imports ?? []) visit(imported);
  };
  for (const [key, chunk] of Object.entries(viteManifest)) if (chunk.isEntry) visit(key);
  if (!bootFiles.size) throw new Error('The Vite manifest lists no entry chunk.');
}

// Drop the output of an earlier run so it is neither hashed nor listed.
for (const file of await fs.readdir(dist))
  if (file === 'sw.js' || /^sw-manifest\.[0-9a-f]+\.json$/.test(file))
    await fs.rm(path.join(dist, file));

const hashes = {};
let totalBytes = 0;
for (const file of (await walk(dist)).sort()) {
  const bytes = await fs.readFile(file);
  totalBytes += bytes.length;
  hashes[toUrl(file)] = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16);
}
// Navigations to the root are served by index.html.
hashes['/'] = hashes['/index.html'];

// The shell: the page, the bundles the entry imports statically (fonts load at
// runtime and are warmed with the boot set) and root-level static files other
// than the developer asset catalog.
const shell = Object.keys(hashes)
  .filter(
    (url) =>
      url === '/' ||
      url === '/index.html' ||
      bootFiles.has(url) ||
      (/^\/[^/]+$/.test(url) && url !== '/asset-catalog.html'),
  )
  .sort();
for (const url of bootFiles)
  if (!hashes[url]) throw new Error(`Boot file ${url} is missing from ${dist}.`);
let shellBytes = 0;
for (const url of shell) if (url !== '/') shellBytes += (await fs.stat(path.join(dist, url))).size;
// Startup budget: everything a first visit must download and parse before the village draws.
// Render graphs belong with their art family (see src/game/lazy-graph.ts); a build that grows
// the shell past this fails here rather than slowing every player's boot unnoticed.
const STARTUP_BUDGET = 11 * 1048576;
if (shellBytes > STARTUP_BUDGET)
  throw new Error(
    `Startup shell is ${(shellBytes / 1048576).toFixed(1)} MB, over its ${STARTUP_BUDGET / 1048576} MB budget. ` +
      'Move data only some villages draw behind a dynamic import.',
  );

// Payback permits deployment on a first offline visit. These two pages cover
// both Goblin landmarks and their bases. Keep the rest of the raid art on demand.
const starterArt = [
  '/assets/buildings/goblin-native/texture-8.webp',
  '/assets/buildings/goblin-native/texture-37.webp',
];
let starterArtBytes = 0;
for (const url of starterArt) {
  if (!hashes[url]) throw new Error(`Starter raid art ${url} is missing from ${dist}.`);
  starterArtBytes += (await fs.stat(path.join(dist, url))).size;
}
if (starterArtBytes > 128 * 1024)
  throw new Error('Payback atlas pages exceed the 128 KiB offline budget.');

// A payment can redraw Home before its first runtime cache warm-up finishes. Keep the wallet
// and the unopened job and boost controls available together when the shell becomes ready.
const purchaseArt = ['producer-purchase', 'producer-boost-left', 'gem-purchase-dialog',
  'job-cancel', 'job-finish', 'job-book', 'job-stop', 'job-book-dialog', 'job-progress', 'job-master-builder', 'job-gear-review',
  'info-cannons', 'info-barbarian', 'info-tombstone', 'info-grass', 'info-shell', 'info-header', 'info-field',
  'info-well', 'info-stat', 'info-price', 'info-item', 'info-hp', 'info-damage', 'info-sword', 'info-bars',
  'hall-close', 'shop-turf', 'shop-gems', 'producer-info-gain', 'info-burst', 'cannon-mode-normal', 'cannon-mode-burst', 'archer-tower-mode-long', 'archer-tower-mode-fast', 'shop-gold', 'wallet-gold', 'wallet-elixir', 'wallet-dark', 'wallet-gems', 'wallet-plus']
  .map(name => '/assets/hud-native/' + name + '.webp')
  .concat(['book-of-building', 'book-of-everything', 'builder-potion', 'hammer-of-building'].map(name => '/assets/magic-items-native/' + name + '.webp'));
for (const url of purchaseArt)
  if (!hashes[url]) throw new Error(`Purchase art ${url} is missing from ${dist}.`);
// The deployment settings and replay controls can first open after the village goes offline.
const battleControls = ['battle-log', 'replay-play', 'replay-pause', 'replay-speed',
  'advanced-setting-button', 'advanced-setting-off', 'advanced-setting-info', 'advanced-setting-row', 'match-clouds', 'raid-rail', 'raid-next', 'raid-fast-forward', 'raid-end',
  'deployment-ring', 'raid-hero', 'raid-pet-frame', 'hero-level', 'army-hero-level-boost', 'raid-hero-level-boost', 'magic-inventory/use-review',
  'deploy-popup-phone', 'deploy-popup-tablet', 'deploy-slider-track', 'deploy-slider-fill',
  'deploy-slider-knob', 'deploy-rows-on', 'deploy-rows-off', 'deploy-close', 'deploy-reset']
  .map(name => '/assets/hud-native/' + name + '.webp')
  .concat([1, 2, 3, 4].map(page => '/assets/hud-native/deployment-target/texture-' + page + '.webp'))
  .concat(['/assets/hud-native/match-clouds.json', '/assets/payback/card.webp', '/assets/payback/badge.webp', '/assets/magic-items-native/hero-potion.webp']);
for (const url of battleControls)
  if (!hashes[url]) throw new Error(`Battle control ${url} is missing from ${dist}.`);
const required = [...new Set([...shell, ...starterArt, ...purchaseArt, ...battleControls])];
const version = crypto
  .createHash('sha256')
  .update(JSON.stringify({ hashes, required }))
  .digest('hex')
  .slice(0, 12);
const manifestUrl = `/sw-manifest.${version}.json`;
await fs.writeFile(path.join(dist, manifestUrl.slice(1)), JSON.stringify(hashes));

const worker = `// Generated by scripts/build-sw.mjs; do not edit.
const VERSION = ${JSON.stringify(version)};
const CACHE = 'crown-clan-' + VERSION;
const MANIFEST_URL = ${JSON.stringify(manifestUrl)};
const MANIFEST_KEY = '/__crown-sw-manifest';
const REQUIRED = ${JSON.stringify(required)};
const BOOT_LIST_WAIT = 3000;

let manifest;
/** url -> content hash for every build file; stored in the cache by a completed install. */
async function loadManifest() {
  if (manifest) return manifest;
  const hit = await caches.match(MANIFEST_KEY, { cacheName: CACHE }).catch(() => undefined);
  if (hit) manifest = await hit.json();
  return manifest ?? {};
}
/** True only while this worker's install runs (a restarted worker starts false). */
let installing = false;

const hex = (buffer) =>
  Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
/**
 * Fetches a build file and, given its manifest hash, checks the bytes: a host
 * rewrite (index.html for a missing path) or a half-finished deploy must not be
 * stored under this version.
 */
async function download(url, expected) {
  // Revalidate: unhashed art may sit in the HTTP cache from before the deploy.
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok || response.type !== 'basic') throw new Error(url + ': ' + response.status);
  if (!expected) return response;
  const bytes = await response.arrayBuffer();
  const actual = hex(await crypto.subtle.digest('SHA-256', bytes)).slice(0, expected.length);
  if (actual !== expected) throw new Error(url + ': content does not match this version');
  return new Response(bytes, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}
/**
 * Stores a runtime fetch only when its bytes are this version's: an asset path the host answered
 * with index.html, or a file already replaced by a newer deploy, is served but never cached.
 */
async function putVerified(cache, url, response, expected) {
  const bytes = await response.arrayBuffer();
  const actual = hex(await crypto.subtle.digest('SHA-256', bytes)).slice(0, expected.length);
  if (actual !== expected) return;
  await cache.put(
    url,
    new Response(bytes, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    }),
  );
}
async function inBatches(items, size, task) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(task));
}
/** Best-effort: files the page already loaded, limited to build files not cached yet. */
async function warm(cache, hashes, urls) {
  const wanted = [...new Set(urls)].filter((url) => hashes[url]);
  let added = 0,
    failed = 0;
  await inBatches(wanted, 4, async (url) => {
    if (await cache.match(url)) return;
    try {
      await cache.put(url, await download(url, hashes[url]));
      added++;
    } catch {
      /* Fetched again (and cached) the next time the game asks for it. */
      failed++;
    }
  });
  return { added, failed };
}

// The registering page posts the files its boot used; the install waits briefly for them
// so the first offline reload has its art even if the network drops right after install.
let receiveBootList;
const bootList = new Promise((resolve) => (receiveBootList = resolve));

self.addEventListener('install', (event) => {
  installing = true;
  event.waitUntil(
    (async () => {
      const hashes = await (await download(MANIFEST_URL)).json();
      const cache = await caches.open(CACHE);
      // Copy every file whose content is unchanged from earlier versions' caches.
      for (const name of await caches.keys()) {
        if (name === CACHE || !name.startsWith('crown-clan-')) continue;
        const old = await caches.open(name);
        const previous = await old.match(MANIFEST_KEY);
        if (!previous) continue;
        const oldHashes = await previous.json();
        for (const request of await old.keys()) {
          const url = new URL(request.url).pathname;
          if (!hashes[url] || oldHashes[url] !== hashes[url] || (await cache.match(url))) continue;
          const response = await old.match(request);
          if (response) await cache.put(url, response);
        }
      }
      // The shell and starter art are required: a failure rejects the install and the previous
      // worker and its complete cache stay in charge.
      await inBatches(REQUIRED, 6, async (url) => {
        if (!(await cache.match(url))) await cache.put(url, await download(url, hashes[url]));
      });
      const urls = await Promise.race([
        bootList,
        new Promise((resolve) => setTimeout(() => resolve([]), BOOT_LIST_WAIT)),
      ]);
      await warm(cache, hashes, urls);
      await cache.put(
        MANIFEST_KEY,
        new Response(JSON.stringify(hashes), { headers: { 'content-type': 'application/json' } }),
      );
      manifest = hashes;
    })()
      .catch(async (error) => {
        // Leave no half-filled cache behind; the previous version keeps serving.
        await caches.delete(CACHE);
        throw error;
      })
      .finally(() => {
        installing = false;
      }),
  );
  // No skipWaiting: the new worker activates once every tab of the old version has closed.
  // Activating under an open tab deleted that tab's cache while the host had already dropped
  // its old hashed files, so the tab's first lazy chunk (the late campaign scene) came back
  // as index.html and the battle stalled on "Village art could not load".
});

self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('crown-clan-') && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener('message', (event) => {
  const data = event.data;
  // The page asks a waiting update to take over only when it is about to reload onto it.
  if (data?.type === 'activate-update') {
    self.skipWaiting();
    return;
  }
  if (!data || data.type !== 'warm' || !Array.isArray(data.urls)) return;
  const urls = data.urls.filter((url) => typeof url === 'string');
  // During (or just before) this worker's install, the list feeds the install's warm-up.
  receiveBootList(urls);
  if (installing) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const { added, failed } = await warm(cache, await loadManifest(), urls);
      // The shell is complete by construction (the install requires it); failed counts the
      // boot art that could not be stored, so the page can say what offline play lacks.
      event.source?.postMessage({ type: 'warmed', version: VERSION, added, failed });
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    // The page comes from this worker's own release, so it always pairs with the assets this
    // cache holds; a newer deploy installs beside it and the page offers to reload onto it.
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const page = await cache.match('/index.html', { ignoreVary: true });
        if (page) return page;
        return fetch(request).catch(
          async () => (await caches.match('/index.html', { ignoreVary: true })) ?? Response.error(),
        );
      })(),
    );
    return;
  }
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // Failed ESM imports need a fresh URL. Verified retry bytes also belong to the
      // canonical chunk, so the next offline visit can import its ordinary URL.
      const artRetry =
        url.pathname.endsWith('.js') &&
        url.searchParams.size === 1 &&
        /^[1-9][0-9]*$/.test(url.searchParams.get('art-retry') ?? '');
      const hit = await cache.match(artRetry ? url.pathname : request, { ignoreVary: true });
      if (hit) return hit;
      const response = await fetch(request);
      // Cache-first for build files: fetched once, then served offline. Only bytes matching
      // this version's manifest are stored, so the cache never mixes releases.
      const expected = (await loadManifest())[url.pathname];
      if (
        response.status === 200 &&
        response.type === 'basic' &&
        !request.headers.has('range') &&
        (!url.search || artRetry) &&
        expected
      )
        event.waitUntil(putVerified(cache, url.pathname, response.clone(), expected).catch(() => {}));
      return response;
    })(),
  );
});
`;
await fs.writeFile(path.join(dist, 'sw.js'), worker);
const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;
console.log(
  `Offline shell: ${shell.length} files, ${mb(shellBytes)}; Payback art: ${starterArtBytes} bytes precached; ` +
    `${Object.keys(hashes).length - 1} files (${mb(totalBytes)}) hashed for runtime caching; cache crown-clan-${version}`,
);
