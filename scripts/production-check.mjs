import { enableVillageShortcuts } from './enable-village-shortcuts.mjs';
import { openHomeArmyEditor } from './open-home-army-editor.mjs';
import { chromium, webkit, expect } from '@playwright/test';
import { createServer } from 'vite';
import fs from 'node:fs/promises';
const baseURL = process.env.PRODUCTION_BASE_URL ?? 'http://127.0.0.1:4173';
const nativeFonts = JSON.parse(await fs.readFile('reference/fonts/native.json', 'utf8')).fonts;
const nativeHud = JSON.parse(await fs.readFile('reference/hud/native.json', 'utf8'));
const { bounds: newsBounds } = JSON.parse(await fs.readFile('reference/hud/home-news.json', 'utf8'));
const newsFace = { width: newsBounds[2] - newsBounds[0], height: newsBounds[3] - newsBounds[1] };

// Seed the unlocked Research check in its own profile. The primary profile stays fresh
// for the onboarding lock, session handoff, replay and offline checks.
const modules = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
let researchSave;
try {
  const { developedSave } = await modules.ssrLoadModule('/tests/fixtures/developed-village.ts');
  const { validateSave } = await modules.ssrLoadModule('/src/game/save.ts');
  const save = developedSave();
  save.tutorial = true;
  expect(validateSave(save)).toBe(true);
  researchSave = JSON.stringify(save);
} finally {
  await modules.close();
}

async function checkNativeHud(page, cached = false) {
  return page.evaluate(
    async ({ expected, newsFace, cached }) => {
      const image = document.querySelector('.campaign-map-icon');
      if (!(image instanceof HTMLImageElement)) throw Error('Native campaign icon missing');
      const background = new Image();
      const style = getComputedStyle(image.closest('button'));
      const face = [style.backgroundImage, style.borderImageSource].find(value => value.startsWith('url('));
      const url = face?.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
      if (!url) throw Error('Native Attack background missing from CSS');
      background.src = url;
      const result = {};
      for (const [role, source, asset] of [
        ['icon', image, expected],
        ['background', background, expected.background],
        ['news', document.querySelector('.home-news img'), newsFace],
        ...expected.controls.map((asset) => [
          asset.role,
          document.querySelector(
            asset.role === 'shop' ? '.native-shop-icon' : '.native-settings-art',
          ),
          asset,
        ]),
      ]) {
        if (!(source instanceof HTMLImageElement)) throw Error(`Native HUD ${role} missing`);
        await source.decode();
        if (source.naturalWidth !== asset.width || source.naturalHeight !== asset.height)
          throw Error(`Native campaign ${role} dimensions changed`);
        if (cached && !(await caches.match(source.currentSrc || source.src))?.ok)
          throw Error(`Native campaign ${role} missing from offline cache`);
        const canvas = document.createElement('canvas');
        canvas.width = source.naturalWidth;
        canvas.height = source.naturalHeight;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(source, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', pixels))]
          .map((byte) => byte.toString(16).padStart(2, '0'))
          .join('');
        result[role] = { width: canvas.width, height: canvas.height, hash,
          path: new URL(source.currentSrc || source.src).pathname };
      }
      // Compare browser-decoded pixels before and after offline reload; canvas
      // premultiplication can round translucent RGB relative to the raw asset.
      return result;
    },
    { expected: nativeHud, newsFace, cached },
  );
}
const engines = { chromium, webkit };
const selectedBrowser = process.env.PRODUCTION_BROWSER;
if (selectedBrowser !== undefined && !Object.hasOwn(engines, selectedBrowser))
  throw new Error(`Unknown PRODUCTION_BROWSER: ${selectedBrowser}. Use chromium or webkit.`);
await fs.mkdir('output/playtest', { recursive: true });
const report = {};
const goblinNative = JSON.parse(
  await fs.readFile('reference/goblin-buildings/native.json', 'utf8'),
);
const darkStorageNative = JSON.parse(
  await fs.readFile('reference/dark-storage/native.json', 'utf8'),
);
const xbowNative = JSON.parse(await fs.readFile('reference/xbow/native.json', 'utf8'));
const teslaNative = JSON.parse(await fs.readFile('reference/tesla/native.json', 'utf8'));
const bombTowerNative = JSON.parse(await fs.readFile('reference/bombtower/native.json', 'utf8'));
const seekingMineNative = JSON.parse(
  await fs.readFile('reference/seeking-mine/native.json', 'utf8'),
);
const cannonNative = JSON.parse(await fs.readFile('reference/cannon/native.json', 'utf8'));
const mortarNative = JSON.parse(await fs.readFile('reference/mortar/native.json', 'utf8'));
const sweeperNative = JSON.parse(await fs.readFile('reference/air-sweeper/native.json', 'utf8'));
const wizardTowerNative = JSON.parse(
  await fs.readFile('reference/wizard-tower/native.json', 'utf8'),
);
const decorationTimelines = JSON.parse(
  await fs.readFile('reference/decorations/timelines.json', 'utf8'),
);
const rosterHeroPortraits = JSON.parse(
  await fs.readFile('reference/full-client/roster.json', 'utf8'),
).portraits.filter((row) => row.category === 'hero');
const craftedPortraits = Object.values(
  JSON.parse(await fs.readFile('reference/crafted-defenses/art.json', 'utf8')).defenses,
).flatMap((defense) => defense.portraits);

const spellTowerPortraits = JSON.parse(
  await fs.readFile('reference/spell-tower/catalog.json', 'utf8'),
).previews;
const multiGearPortraits = JSON.parse(
  await fs.readFile('reference/multi-gear/portraits.json', 'utf8'),
).portraits.flatMap((row) => [row.long, row.fast]);
const builderHutPortraits = Object.values(
  JSON.parse(await fs.readFile('reference/builder-hut/combat.json', 'utf8')).previews,
);

async function checkNativeFonts(page, cached = false) {
  return page.evaluate(
    async ({ fonts, cached }) => {
      await document.fonts.ready;
      for (const font of fonts) {
        const face = [...document.fonts].find(
          (entry) => entry.family.replaceAll('"', '') === font.family,
        );
        if (face?.status !== 'loaded') throw Error(`Native font did not load: ${font.family}`);
        if (cached) {
          const response = await caches.match('/' + font.path);
          if (!response?.ok) throw Error(`Native font missing from offline cache: ${font.path}`);
          const bytes = await response.arrayBuffer();
          const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
            .map((value) => value.toString(16).padStart(2, '0'))
            .join('');
          if (hash !== font.sha256) throw Error(`Cached native font differs: ${font.path}`);
        }
      }
      return fonts.length;
    },
    { fonts: nativeFonts, cached },
  );
}

async function checkRegisteredPortraits(page, portraits, label) {
  return page.evaluate(
    async ({ portraits, label }) => {
      for (const portrait of portraits) {
        const image = new Image();
        image.src = '/' + portrait.path.replace(/\.png$/, '.webp');
        await image.decode();
        if (image.naturalWidth !== portrait.width || image.naturalHeight !== portrait.height)
          throw Error(`Wrong ${label} portrait dimensions: ${portrait.path}`);
      }
      return portraits.length;
    },
    { portraits, label },
  );
}

async function checkRosterHeroPortraits(page) {
  return page.evaluate(
    async (expected) => {
      const response = await fetch('/assets/catalog-native/roster.json');
      if (!response.ok) throw Error('Missing roster catalog');
      const roster = await response.json();
      const heroes = roster.portraits.filter((row) => row.category === 'hero');
      if (heroes.length !== expected.length) throw Error('Wrong hero portrait count');
      for (const entry of expected) {
        const hero = heroes.find((row) => row.id === entry.id);
        if (!hero?.path.endsWith('.webp'))
          throw Error(`Missing converted hero portrait: ${entry.id}`);
        const image = new Image();
        image.src = '/' + hero.path;
        await image.decode();
        if (image.naturalWidth !== entry.width || image.naturalHeight !== entry.height)
          throw Error(`Wrong hero portrait dimensions: ${entry.id}`);
      }
      return heroes.length;
    },
    rosterHeroPortraits.map(({ id, width, height }) => ({ id, width, height })),
  );
}

async function checkDecorationTextures(page) {
  return page.evaluate(async (entries) => {
    for (const [kind, entry] of entries) {
      const response = await fetch('/' + entry.path);
      if (!response.ok) throw Error(`Missing decoration graph: ${kind}`);
      const pack = await response.json();
      if (pack.kind !== kind) throw Error(`Wrong decoration graph: ${kind}`);
      for (const texture of Object.values(pack.scenes.buildings.textures)) {
        if (!texture.path.endsWith('.webp')) throw Error(`Unconverted decoration texture: ${kind}`);
        const image = new Image();
        image.src = '/' + texture.path;
        await image.decode();
        if (image.naturalWidth !== texture.width || image.naturalHeight !== texture.height)
          throw Error(`Wrong decoration texture dimensions: ${kind}`);
      }
    }
    return entries.length;
  }, Object.entries(decorationTimelines.decorations));
}
for (const [name, engine] of Object.entries(engines)) {
  if (selectedBrowser !== undefined && name !== selectedBrowser) continue;
  const browser = await engine.launch({
    headless: true,
    ...(name === 'chromium' ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {}),
    ...(name === 'chromium' && process.platform === 'darwin'
      ? { args: ['--use-angle=metal'] }
      : {}),
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    deviceScaleFactor: 2,
  });
  let page = await context.newPage();
  const errors = [];
  const requiredArt = new Set([
    ...[
      ...Object.values(goblinNative.textures),
      ...Object.values(goblinNative.previews),
      ...Object.values(darkStorageNative.textures),
      ...Object.values(darkStorageNative.previews),
      ...Object.values(xbowNative.textures),
      ...Object.values(xbowNative.sounds),
      ...Object.values(xbowNative.previews),
      ...Object.values(teslaNative.textures),
      ...Object.values(teslaNative.previews),
      ...Object.values(bombTowerNative.body.textures),
      ...Object.values(bombTowerNative.defender.textures),
      ...Object.values(bombTowerNative.particleArt.textures),
      ...Object.values(bombTowerNative.sounds),
      ...Object.values(bombTowerNative.previews),
      ...Object.values(seekingMineNative.world.textures),
      ...Object.values(seekingMineNative.previews),
      ...Object.values(seekingMineNative.sounds),
      seekingMineNative.info,
      ...Object.values(wizardTowerNative.body.textures),
      ...Object.values(wizardTowerNative.defender.textures),
      ...Object.values(wizardTowerNative.effectArt.textures),
      ...Object.values(wizardTowerNative.previews),
      ...Object.values(wizardTowerNative.sounds),
      ...Object.values(sweeperNative.world.textures),
      ...Object.values(sweeperNative.previews),
      ...Object.values(sweeperNative.sounds),
      ...[
        'tesla_appear_01',
        'tesla_zap_01',
        'tesla_zap_03',
        'tesla_pickup_11',
        'tesla_drop_09',
      ].map((name) => teslaNative.sounds[`sfx/${name}.ogg`]),
    ].map((v) => '/' + v.path),
    ...['trap', 'sleigh', 'shadow', 'presents', 'particles'].map(
      (p) => `/assets/effects/santa-native/${p}-0.png`,
    ),
    ...['call', 'sleigh', 'drop', 'impact'].map((p) => `/assets/effects/santa-native/${p}.ogg`),
    ...['portrait', 'front-left', 'front-right', 'back-left', 'back-right'].map(
      (pose) => `/assets/characters/king-v1/${pose}.webp`,
    ),
    ...[1, 3].flatMap((tier) =>
      ['ground', 'air', 'spent', 'atlas'].map(
        (s) => `/assets/buildings/skeleton-trap-native/${tier}-${s}.png`,
      ),
    ),
    ...['ground', 'air'].map((s) => `/assets/characters/skeleton-v1/${s}.webp`),
    ...['healer', 'dragon', 'pekka'].flatMap((kind) => [
      `/assets/characters/${kind}-v1.webp`,
      `/assets/characters/walk/${kind}-v1.webp`,
    ]),
    ...['lightning', 'heal', 'rage'].map((kind) => `/assets/spells/${kind}-v2.webp`),
    ...Array.from({ length: 8 }, (_, i) => `/assets/buildings/camp-levels-v1/level-${i + 1}.webp`),
    '/assets/environment/classic-home.webp',
    ...[
      ...Object.values(cannonNative.world.textures),
      ...Object.values(cannonNative.previews),
      ...Object.values(cannonNative.sounds),
      ...Object.values(mortarNative.world.textures),
      ...Object.values(mortarNative.previews),
      ...Object.values(mortarNative.sounds),
    ].map((value) => '/' + value.path),
    '/assets/buildings/airdefense-v2.webp',
    '/assets/buildings/tier3/airdefense-v2.webp',
    '/assets/buildings/spellfactory-v2.webp',
    '/assets/buildings/tier3/spellfactory-v2.webp',
    '/assets/characters/balloon-v2.webp',
    '/assets/characters/barbarian-v1.webp',
    '/assets/characters/walk/barbarian-v1.webp',
    '/assets/characters/walk/balloon-v2.webp',
    '/assets/characters/walk/goblin-v1.webp',
    '/assets/characters/walk/wallbreaker-v1.webp',
    '/assets/environment/ruins-stone.webp',
    '/assets/environment/ruins-wood.webp',
  ]);
  const observe = (page) => {
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`);
      if (response.ok()) {
        const path = new URL(response.url()).pathname;
        requiredArt.delete(path);
        // The production build ships converted PNGs as WebP (scripts/webp-dist.mjs).
        if (path.endsWith('.webp')) requiredArt.delete(path.slice(0, -5) + '.png');
      }
    });
  };
  observe(page);
  console.log('Checking', name);
  // A damaged shared URL must still boot the shipping app and explain the bad layout.
  await page.goto(new URL('#layout=1.2.wall%ZZAB', baseURL).href);
  await page.waitForFunction(
    () => document.querySelector('#loading') === null && document.querySelector('.shop-btn'),
  );
  await page.waitForTimeout(1500);
  const bootCanvas = await page.locator('#game canvas').evaluate((canvas) => ({
    pixels: [canvas.width, canvas.height],
    css: [canvas.clientWidth, canvas.clientHeight],
    density: window.devicePixelRatio,
    antialias: canvas.getContext('webgl').getContextAttributes().antialias,
  }));
  expect(bootCanvas.css).toEqual([1440, 960]);
  // Native allocation is covered by display-density.spec.ts. A slow production boot can
  // already have adapted by the time deferred art settles; preserve its supported budget.
  expect(bootCanvas.pixels[0]).toBeGreaterThanOrEqual(1440 * 0.5);
  expect(bootCanvas.pixels[0]).toBeLessThanOrEqual(1440 * bootCanvas.density);
  expect(bootCanvas.pixels[1]).toBeGreaterThanOrEqual(960 * 0.5);
  expect(bootCanvas.pixels[1]).toBeLessThanOrEqual(960 * bootCanvas.density);
  expect(Math.abs(bootCanvas.pixels[0] / 1440 - bootCanvas.pixels[1] / 960)).toBeLessThanOrEqual(
    1 / 960,
  );
  expect(bootCanvas.antialias).toBe(false);
  await expect(page.locator('#modal-title')).toHaveText('Saved layouts');
  await expect(page.locator('.layout-import-summary')).toHaveText('This layout link is damaged.');
  expect(new URL(page.url()).hash).toBe('');
  await expect(page.locator('[data-action^="layout-import:"]')).toHaveCount(3);
  for (const button of await page.locator('[data-action^="layout-import:"]').all())
    await expect(button).toBeDisabled();
  await page.locator('.modal [data-action="close"]').click();
  // The economy and replay checks use the playable Town Hall 2 quick start.
  await page.locator('[data-action="skip-tutorial"]').click();
  await enableVillageShortcuts(page);
  const gold = page.locator('.resource-bar.gold .resource-amount');
  const beforeCollect = await gold.textContent();
  await page.locator('.collect-btn').click();
  await expect(gold).not.toHaveText(beforeCollect);
  await page.locator('.shop-btn').click();
  await page.locator('.drawer-sheet').waitFor();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `output/playtest/production-shop-${name}.png` });
  await page.locator('[data-action="close-drawer"]').click();
  const waiting = await context.newPage();
  observe(waiting);
  await waiting.goto(baseURL);
  await waiting.locator('#loading[data-session="waiting"]').waitFor();
  await page.close();
  page = waiting;
  await page.waitForFunction(
    () => document.querySelector('#loading') === null && document.querySelector('.shop-btn'),
  );
  await openHomeArmyEditor(page);
  await page.locator('[data-action="research"]').click();
  await expect(page.getByRole('heading', { name: 'Research unlocks at Town Hall 3' })).toBeVisible();
  await expect(page.locator('.research-banner')).toHaveCount(0);
  await page.locator('[data-action="close"]').click();
  // Exercise the shipping replay UI without development globals or state writes.
  await expect(page.locator('[data-action="research"]')).toBeFocused();
  await page.locator('[data-action="practice"]').click();
  // Record enough real scouting time to exercise Pause before this short raid ends.
  await expect
    .poll(
      async () => {
        const [minutes, seconds] = (await page.locator('#battle-timer').innerText())
          .split(':')
          .map(Number);
        return minutes * 60 + seconds;
      },
      { timeout: 15000 },
    )
    .toBeLessThanOrEqual(24);
  await page.locator('[data-action="troop:swordsman"]').click();
  let deployed = false;
  // Probe clear visible ground through real canvas input. Building footprints
  // can change between releases, so six fixed points may all be inside the boundary.
  const sites = [720, 640, 560, 480, 400, 320, 240].flatMap((y) =>
    [720, 560, 880, 400, 1040, 240, 1200, 80, 1360].map((x) => [x, y]),
  );
  for (const [x, y] of sites) {
    if (
      await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [x, y])
    ) {
      await page.mouse.click(x, y);
      await page.waitForTimeout(50); // Phaser consumes pointer input on a render frame.
      deployed = await page.evaluate(
        () => JSON.parse(window.render_game_to_text()).battle.units > 0,
      );
      if (deployed) break;
    }
  }
  if (!deployed) {
    await page.screenshot({ path: `output/playtest/production-deploy-failure-${name}.png` });
    throw Error('Production replay check could not deploy a troop through the canvas.');
  }
  await page.waitForTimeout(2000);
  await page.locator('[data-action="surrender"]').click();
  await page.locator('[data-action="end"]').click();
  await expect(page.locator('#result-title')).toHaveText('Defeat');
  await page.locator('[data-action="home"]').click();
  const home = await page.evaluate(() => {
    const s = JSON.parse(window.render_game_to_text());
    return { resources: s.resources, army: s.army };
  });
  await page.setViewportSize({ width: 844, height: 390 });
  // Sustained rendering pressure can lower density during boot or play.
  // A resize must preserve CSS size, uniform pixels and the adaptive-to-native density budget.
  await expect
    .poll(() =>
      page.locator('#game canvas').evaluate((canvas) => ({
        css: [canvas.clientWidth, canvas.clientHeight],
        inBudget:
          canvas.width >= 844 * 0.5 &&
          canvas.width <= 844 * window.devicePixelRatio &&
          canvas.height >= 390 * 0.5 &&
          canvas.height <= 390 * window.devicePixelRatio,
        proportional: Math.abs(canvas.width / 844 - canvas.height / 390) <= 1 / 390,
      })),
    )
    .toEqual({ css: [844, 390], inBudget: true, proportional: true });
  // At short phone widths, the base HUD can cover this button if the
  // packaged stylesheets lose the order of the compact overrides.
  await page.setViewportSize({ width: 568, height: 320 });
  await page.locator('[data-action="battle-log"]').click();
  await page.getByRole('button', { name: 'Watch replay', exact: true }).click();
  await expect(page.locator('#toast')).not.toHaveClass(/show/, { timeout: 500 });
  await page.locator('[data-action="replay-pause"]').click();
  await expect(page.locator('.replay-status')).toContainText('Replay paused');
  await page.screenshot({ path: `output/playtest/production-replay-${name}.png` });
  await page.getByRole('slider', { name: 'Replay position' }).press('End');
  await expect(page.locator('.replay-status')).toContainText('Replay complete');
  await page.locator('[data-action="replay-restart"]').click();
  await page.locator('[data-action="replay-exit"]').click();
  await page.locator('[data-action="close"]').click();
  const afterReplay = await page.evaluate(() => {
    const s = JSON.parse(window.render_game_to_text());
    return { resources: s.resources, army: s.army };
  });
  if (JSON.stringify(afterReplay) !== JSON.stringify(home))
    throw Error('Replay changed the production village.');
  await page.setViewportSize({ width: 1440, height: 960 });
  // Production loads each defense family the first time something draws it (ART_FAMILIES in
  // scene.ts), so this session never asks for the families its starter village and practice raid
  // do not draw. They must still be deployed: fetch whatever the session did not, accepting the
  // WebP that ships in place of a converted PNG. The host answers an unknown path with the page
  // itself (200, text/html), so only an image or audio response counts.
  for (const path of [...requiredArt]) {
    const shipped = path.endsWith('.png') ? [path.slice(0, -4) + '.webp', path] : [path];
    for (const candidate of shipped) {
      const response = await page.request.get(baseURL + candidate);
      if (response.ok() && /^(image|audio)\//.test(response.headers()['content-type'] ?? '')) {
        requiredArt.delete(path);
        break;
      }
    }
  }
  if (requiredArt.size) errors.push(`Missing production artwork: ${[...requiredArt].join(', ')}`);
  const nativeDecorations = await checkDecorationTextures(page);
  expect(nativeDecorations).toBe(4);
  const heroPortraits = await checkRosterHeroPortraits(page);
  expect(heroPortraits).toBe(rosterHeroPortraits.length);
  const nativeCraftedPortraits = await checkRegisteredPortraits(
    page,
    craftedPortraits,
    'crafted-defense',
  );
  expect(nativeCraftedPortraits).toBe(12);
  const nativeSpellTowerPortraits = await checkRegisteredPortraits(
    page,
    spellTowerPortraits,
    'Spell Tower',
  );
  expect(nativeSpellTowerPortraits).toBe(13);
  const nativeMultiGearPortraits = await checkRegisteredPortraits(
    page,
    multiGearPortraits,
    'Multi-Gear Tower',
  );
  expect(nativeMultiGearPortraits).toBe(6);
  const nativeBuilderHutPortraits = await checkRegisteredPortraits(
    page,
    builderHutPortraits,
    "Builder's Hut",
  );
  expect(nativeBuilderHutPortraits).toBe(8);
  report[name] = {
    nativeFonts: await checkNativeFonts(page),
    nativeHud: await checkNativeHud(page),
    nativeDecorations,
    heroPortraits,
    nativeCraftedPortraits,
    nativeSpellTowerPortraits,
    nativeMultiGearPortraits,
    nativeBuilderHutPortraits,
    displayDensity: 2,
    nativeBuffer: true,
    boot: true,
    layoutLinkRecovery: true,
    shop: true,
    research: true,
    collection: true,
    artwork: true,
    tabHandoff: true,
    replay: true,
    errors,
  };
  if (name === 'chromium') {
    // Poll resolved cache checks before disconnecting. waitForFunction sees a
    // returned Promise as truthy even when the asynchronous result is false.
    const shellAssets = [
      '/index.html',
      '/assets/hud-native/match-clouds.json', '/assets/hud-native/match-clouds.webp',
      '/assets/hud-native/advanced-setting-info.webp', '/assets/hud-native/advanced-setting-off.webp',
      ...Object.values(report[name].nativeHud).map(asset => asset.path),
      '/assets/hud-native/info-burst.webp', '/assets/hud-native/cannon-mode-normal.webp', '/assets/hud-native/cannon-mode-burst.webp',
      ...['info-cannons','info-barbarian','info-tombstone','info-grass','info-shell','info-header','info-field',
        'info-well','info-stat','info-price','info-item','info-hp','info-damage','info-sword','info-bars',
        'hall-close','shop-turf','shop-gems','producer-info-gain'].map(face => '/assets/hud-native/' + face + '.webp'), '/assets/hud-native/shop-gold.webp',
      ...['cancel', 'finish', 'book', 'stop', 'book-dialog', 'progress', 'master-builder', 'gear-review'].map(face => '/assets/hud-native/job-' + face + '.webp'),
      ...['gold', 'elixir', 'dark', 'gems', 'plus'].map(face => '/assets/hud-native/wallet-' + face + '.webp'),
      ...['book-of-building', 'book-of-everything', 'builder-potion', 'hammer-of-building'].map(book => '/assets/magic-items-native/' + book + '.webp'),
      ...nativeFonts.map(font => '/' + font.path),
    ];
    await expect
      .poll(
        () => page.evaluate(async urls => {
          if (!navigator.serviceWorker.controller) return false;
          const cached = await Promise.all(urls.map(async url => !!(await caches.match(url))?.ok));
          return cached.every(Boolean);
        }, shellAssets),
        { timeout: 30000, message: 'Wait for the service worker and offline shell assets' },
      )
      .toBe(true);
    const cachesState = await page.evaluate(async () => ({
      caches: await caches.keys(),
      requests: (await (await caches.open((await caches.keys())[0])).keys()).length,
    }));
    expect(await checkNativeFonts(page, true)).toBe(nativeFonts.length);
    expect(await checkNativeHud(page, true)).toEqual(report[name].nativeHud);
    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(
      () => document.querySelector('#loading') === null && document.querySelector('.shop-btn'),
    );
    for (const name of ['Settings', 'More Settings', 'Adjust'])
      await page.getByRole('button', { name, exact: true }).click();
    const preview = page.getByRole('group', { name: 'Deployment preview' });
    await preview.waitFor();
    const deploymentPortraits = await preview.locator('img').evaluateAll(async images => {
      await Promise.all(images.map(image => image.decode()));
      return images.length;
    });
    expect(deploymentPortraits).toBeGreaterThan(0);
    for (let i = 0; i < 3; i++)
      await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
    await page.locator('[data-action="battle-log"]').click();
    await page.getByRole('button', { name: 'Watch replay', exact: true }).click();
    await page.locator('.replay-controls').waitFor();
    await page.locator('[data-action="replay-exit"]').click();
    await page.locator('[data-action="close"]').click();
    await openHomeArmyEditor(page);
    await page.locator('.drawer-sheet').waitFor();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'output/playtest/offline-army.png' });
    expect(await checkDecorationTextures(page)).toBe(4);
    expect(await checkRosterHeroPortraits(page)).toBe(rosterHeroPortraits.length);
    expect(await checkRegisteredPortraits(page, craftedPortraits, 'crafted-defense')).toBe(12);
    expect(await checkRegisteredPortraits(page, spellTowerPortraits, 'Spell Tower')).toBe(13);
    expect(await checkRegisteredPortraits(page, multiGearPortraits, 'Multi-Gear Tower')).toBe(6);
    expect(await checkRegisteredPortraits(page, builderHutPortraits, "Builder's Hut")).toBe(8);
    report.offline = {
      nativeFonts: await checkNativeFonts(page, true),
      nativeHud: await checkNativeHud(page, true),
      nativeDecorations: 4,
      heroPortraits: rosterHeroPortraits.length,
      nativeCraftedPortraits: 12,
      nativeSpellTowerPortraits: 13,
      nativeMultiGearPortraits: 6,
      nativeBuilderHutPortraits: 8,
      reload: true,
      army: true,
      replay: true,
      deploymentPortraits,
      ...cachesState,
    };
    expect(report.offline.nativeHud).toEqual(report[name].nativeHud);
    await context.setOffline(false);
  }
  const researchContext = await browser.newContext();
  try {
    await researchContext.addInitScript((save) => {
      if (!localStorage.getItem('crown-clan-save-v1'))
        localStorage.setItem('crown-clan-save-v1', save);
    }, researchSave);
    const research = await researchContext.newPage();
    research.on('pageerror', (error) => errors.push(error.message));
    await research.goto(baseURL);
    await research.locator('#loading').waitFor({ state: 'hidden' });
    await openHomeArmyEditor(research);
    await research.locator('[data-action="research"]').click();
    await expect(research.getByRole('heading', { name: 'Choose what to upgrade' })).toBeVisible();
    await research.locator('[data-action="research-start:swordsman"]').click();
    await expect(research.getByRole('button', { name: 'Upgrade Barbarian to level 2 for 10,000 Elixir' })).toBeVisible();
    const portrait = research.locator('.research-big');
    await portrait.evaluate((image) => image.decode());
    expect(await portrait.evaluate((image) => [image.naturalWidth, image.naturalHeight])).toEqual([303, 450]);
    const badgeHeight = await research.evaluate(async () => {
      return Promise.all(['level-troop', 'level-maxed'].map(async (name) => {
        const image = new Image();
        image.src = '/assets/hud-native/research/' + name + '.webp';
        await image.decode();
        return image.naturalHeight;
      }));
    });
    expect(badgeHeight).toEqual([41, 46]);
    await research.getByRole('button', { name: 'Back to research choices' }).click();
    await research.screenshot({ path: `output/playtest/production-research-${name}.png` });
    await research.locator('[data-action="research-start:swordsman"]').click();
    await research.getByRole('button', { name: 'Upgrade Barbarian to level 2 for 10,000 Elixir' }).click();
    const finish = research.getByRole('button', { name: 'Finish research now' });
    await finish.click();
    await expect(research.getByRole('dialog')).toContainText('Do you want to finish the upgrade of Barbarian?');
    await research.getByRole('button', { name: 'Cancel' }).click();
    await expect(finish).toBeFocused();
    await research.locator('[data-action="research-start:archer"]').click();
    await research.locator('[data-action^="research-commit:archer"]').click();
    await expect(research.getByRole('heading', { name: 'Your Laboratory is busy!' })).toBeVisible();
    await research.getByRole('button', { name: 'Finish current research and start the selected upgrade' }).click();
    await expect(research.locator('.research-working-copy')).toContainText('Archer (Level 2)');
  } finally {
    await researchContext.close();
  }
  await browser.close();
  if (errors.length) throw new Error(`${name}: ${errors.join('; ')}`);
}
await fs.writeFile('output/playtest/production-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
