// Generates the offline service worker for a production build.
//
// The application shell and the two Payback landmark atlas pages are precached.
// The previous complete cache keeps serving if a required download fails.
// The page sends the art it used during boot (see src/offline.ts) for best-effort
// caching alongside Battle, the Army overview and deployment controls before activation.
// Other files are cached on first use. Every build file has a content hash in
// the manifest, so updates can copy unchanged files from the previous cache.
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
  // Every menu needs the panel chunk, so an offline copy of the game always holds it.
  if (viteManifest['src/ui/panels.ts']) visit('src/ui/panels.ts');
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

// A first raid can start before the player has opened any of these screens.
// Keep this warm-up optional. Later villages, map strips and recipes stay on demand.
// Vite fingerprints the Town Hall atlas directory on every art revision.
const hallGraph = '/assets/village-native/townhall/graph.json';
const starterHall = hashes[hallGraph]
  ? '/' + JSON.parse(await fs.readFile(path.join(dist, hallGraph), 'utf8')).scenes.buildings.textures[0].path
  : null;
const firstRaidArt = [
  /^\/assets\/hud-native\/v19\/(?:battle-guide-(?:window|content|selected|deselected|row|close)|battle-mode-(?!leagues).+|attack-footer-(?:army|panel|locked|info|empty|earned|highlights|stack|snack))\.webp$/,
  /^\/assets\/hud-native\/v19\/(?:attack-menu-(?:header|wood|active|inactive|battle|battle-small|single-small|practice|practice-small|check)|goblin-(?:tab|star|gold|elixir|dark|empty|attack))\.webp$/,
  /^\/assets\/hud-native\/v19\/(?:(?:combat|decision|log|raid|replay|score)-.+|result-(?!spin|glint).+|settings-info|upgrade-buy|upgrade-close|button-(?:blue|disabled|orange))\.webp$/,
  /^\/assets\/hud-native\/campaign\.webp$/,
  /^\/assets\/buildings\/goblin-native\/goblin_(?:townhall|hut)_(?:base|lvl1)\.webp$/,
  /^\/assets\/environment\/(?:ruins-(?:stone|wood)|campaign\/(?:pine|sharp-rock|torch)-v1)\.webp$/,
  /^\/assets\/(?:decorations-native\/torch|obstacles-native\/(?:sharp-stone-[1-5]|pine-tree))\.webp$/,
  /^\/assets\/(?:effects-native\/rage-deploy-top|field-spells-native\/(?:heal|rage))\/.+\.(?:webp|json)$/,
];
const warmArt = Object.keys(hashes).filter((url) =>
  url === starterHall || firstRaidArt.some((pattern) => pattern.test(url)) ||
  // A player can start the first project offline after browsing the idle Laboratory.
  url === '/assets/hud-native/v19/lab-project.webp' ||
  url === '/assets/hud-native/v19/lab-timer.webp' ||
  // Finish can switch between affordable and short on gems after the first start.
  url === '/assets/hud-native/v19/button-green.webp' ||
  url === '/assets/hud-native/v19/button-stone.webp' ||
  /^\/assets\/hud-native\/v19\/(?:collection-flight|editor-placement(?:-arrows)?|deployment-.+|siege-track|siege-fill|defender-health|troop-health)\.webp$/.test(url) ||
  /^\/assets\/hud-native\/v19\/army-(?:area-.+|summary-.+|title-.+|attack|lane|castle|troops|spells|clear|level|hero-level|save|close|header|tab-active|recipes-inactive)\.webp$/.test(url),
);

// The opening's first project is a Cannon. Its mesh loads after the village appears, possibly
// after the page listed what it had fetched, so name the chunk here.
const cannonMesh = viteManifest['reference/cannon/runtime.json']?.file;
if (cannonMesh) warmArt.push('/' + cannonMesh);
else console.warn('The Vite manifest lists no Cannon mesh chunk; it will not be warmed.');

// Only unfinished openings need the defense and reward before first use.
// Follow the same level filter as TroopNativePresentation.loadLevel.
const openingArt = [
  '/assets/catalog-native/roster/troop-wizard.webp',
  '/assets/camp-troops/wizard.webp',
  '/assets/camp-troops/goblin.webp',
];
for (const pack of ['troops-native/goblin', 'troops-native/wizard',
  'projectiles-native/ps-chr-wizardattack-projectile']) {
  const graph = '/assets/' + pack + '/graph.json';
  if (!hashes[graph]) continue;
  openingArt.push(graph);
  const { scenes } = JSON.parse(await fs.readFile(path.join(dist, graph), 'utf8'));
  for (const scene of Object.values(scenes))
    for (const page of Object.values(scene.textures))
      if (!page.levels || page.levels.includes(1)) openingArt.push('/' + page.path);
}

// A policy-only change must install beside the active cache, even with identical assets.
const required = [...shell, ...starterArt];
const version = crypto
  .createHash('sha256')
  .update(JSON.stringify({ hashes, required, warmArt, openingArt }))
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
const WARM_ART = ${JSON.stringify(warmArt)};
const OPENING_ART = ${JSON.stringify(openingArt)};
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
/** Warm requested assets, Army layouts and first-raid controls, skipping files already cached. */
async function warm(cache, hashes, urls) {
  const wanted = [...new Set([...urls, ...WARM_ART])].filter((url) => hashes[url]);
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
  if (data.opening) urls.push(...OPENING_ART);
  // During (or just before) this worker's install, the list feeds the install's warm-up.
  receiveBootList(urls);
  if (installing) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const { added, failed } = await warm(cache, await loadManifest(), urls);
      // The shell is complete by construction (the install requires it); failed counts the
      // optional art that could not be stored, so the page can offer a retry.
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
