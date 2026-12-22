import { chromium, webkit, expect } from '@playwright/test';
import { createServer } from 'vite';
import fs from 'node:fs/promises';
const baseURL = process.env.PRODUCTION_BASE_URL ?? 'http://127.0.0.1:4173';
const nativeFonts = JSON.parse(await fs.readFile('reference/fonts/native.json', 'utf8')).fonts;
const buttons = JSON.parse(await fs.readFile('reference/hud/buttons-19.json', 'utf8'));
const nativeHud = JSON.parse(await fs.readFile('reference/hud/v19.json', 'utf8'));

const hallBoosts = JSON.parse(await fs.readFile('reference/hud/townhall-boosts-19.json', 'utf8'));
const laboratory = JSON.parse(await fs.readFile('reference/hud/laboratory-19.json', 'utf8'));
const deployment = JSON.parse(await fs.readFile('reference/hud/deployment-19.json', 'utf8'));
const editor = JSON.parse(await fs.readFile('reference/hud/editor-views-19.json', 'utf8'));
const placementImages = ['placement', 'placement-arrows'].map(
  (name) => '/' + editor.assets[name].path.replace(/\.png$/, '.webp'),
);
const trayImages = [
  ...Object.values(deployment.assets).map(({ path }) => '/' + path),
  '/assets/hud-native/v19/siege-track.png',
  '/assets/hud-native/v19/siege-fill.png',
].map((url) => url.replace(/\.png$/, '.webp'));

// The new level packs are loaded on demand. Fresh onboarding never requests them.
const home = JSON.parse(await fs.readFile('reference/full-client/home-19.json', 'utf8'));
const pages = new Set();
const homeRows = [
  ...Object.entries(home.levels),
  ...Object.entries(home.families).flatMap(([kind, family]) =>
    family.levels.map((level) => [kind, level])),
];
for (const [kind, row] of homeRows) {
  const dir = 'dist/assets/home-19/' + kind;
  await fs.access(row.portrait ? 'dist/' + row.portrait.replace(/\.png$/, '.webp') : dir + '/portrait.webp');
  const family = kind === 'builder' ? 'builder-hut' : kind;
  const bundled = row.specialized || kind === 'builder';
  const file = bundled ? `reference/${family}/expansion-19.json` : dir + '/scene.json';
  const pack = JSON.parse(await fs.readFile(file, 'utf8'));
  const level = pack.levels.find((entry) => entry.level === row.level);
  expect(level.refs.ExportName.export).toBe(row.export);
  for (const ref of Object.values(level.refs)) {
    expect(pack.scenes[ref.scene].exports[ref.export]).toBeDefined();
  }
  if (level.refs.AlternateExportName) await fs.access(dir + '/alternate.webp');
  if (row.residents) {
    const residents = JSON.parse(await fs.readFile('dist/' + row.residents, 'utf8'));
    const states = residents.defenders[residents.levels[0].DefenderCharacter];
    for (const action of [states.idle, states.attack]) {
      expect(action.exports).toHaveLength(3);
      for (const root of action.exports) expect(residents.scenes[action.scene].exports[root]).toBeDefined();
    }
    collectPages(residents);
  }
  if (home.families[kind]?.battle) {
    const combat = JSON.parse(await fs.readFile('dist/' + home.families[kind].battle, 'utf8'));
    const ref = combat.levels.find((entry) => entry.level === row.level).refs.CombatExportName;
    expect(combat.scenes[ref.scene].exports[ref.export]).toBeDefined();
    collectPages(combat);
  }
  collectPages(pack, bundled);
}
await fs.access('dist/assets/home-19/skeletontrap/air.webp');
const squadData = JSON.parse(await fs.readFile('reference/full-client/squads-19.json', 'utf8'));
for (const { icon, portrait } of Object.values(squadData.squads)) {
  for (const path of [icon.replace(/\.png$/, '.webp'), portrait]) {
    const file = await fs.readFile('dist/' + path);
    expect(file.toString('ascii', 8, 12)).toBe('WEBP');
  }
}
for (const [name, path] of Object.entries(home.projectiles)) {
  const pack = JSON.parse(await fs.readFile('dist/' + path, 'utf8'));
  for (const root of pack.projectiles[name].exports)
    expect(pack.scenes[pack.projectiles[name].SWF.split('/').pop().split('.')[0]].exports[root]).toBeDefined();
  collectPages(pack);
}
function collectPages(pack, bundled = false) {
  for (const scene of Object.values(pack.scenes)) {
    for (const texture of Object.values(scene.textures)) {
      const path = bundled ? texture.path.replace(/\.png$/, '.webp') : texture.path;
      expect(path).toMatch(/\.webp$/);
      pages.add(path);
    }
  }
}
for (const path of pages) await fs.access('dist/' + path);
console.log(`Verified ${new Set(homeRows.map(([kind]) => kind)).size} Home Village packs and ${pages.size} texture pages`);

// The Battle Log button uses the queue export alongside the seven village controls.
const queue = JSON.parse(await fs.readFile('reference/builder-menu/queue-19.json', 'utf8'));
const [width, height] = queue.assets.log.size;
nativeHud.controls.push({ role: 'log', path: queue.assets.log.path, width, height });

// Seed the unlocked Research check in its own profile. The primary profile stays fresh
// for the onboarding lock, session handoff, replay and offline checks.
const modules = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
let researchSave, towerSave, catalogSize;
try {
  const { developedSave } = await modules.ssrLoadModule('/tests/fixtures/developed-village.ts');
  const { validateSave } = await modules.ssrLoadModule('/src/game/save.ts');
  const { TROOP_KEYS, SPELL_KEYS } = await modules.ssrLoadModule('/src/game/data.ts');
  const { isSiege } = await modules.ssrLoadModule('/src/game/special-troops.ts');
  const { unitPortrait, rosterIcon, siegeIcon } =
    await modules.ssrLoadModule('/src/ui/roster-art.ts');
  const kinds = [...TROOP_KEYS, ...SPELL_KEYS];
  catalogSize = kinds.length;
  const pictures = new Set([
    ...kinds.map(unitPortrait),
    ...kinds.map(rosterIcon),
    ...TROOP_KEYS.filter(isSiege).flatMap((kind) => [
      siegeIcon(kind, 'train'),
      siegeIcon(kind, 'release'),
    ]),
  ]);
  const { default: roster } = await modules.ssrLoadModule('/reference/hud/roster-info-19.json');
  const { default: defense } = await modules.ssrLoadModule('/reference/hud/guardians-19.json');
  const details = [...Object.values(roster), ...Object.values(defense.guardians)];
  for (const { path } of [...details, ...Object.values(laboratory.assets)]) pictures.add('/' + path);
  // Inventory icon URLs are assembled by slug, outside the static roster table.
  const { HERO_KINDS, heroItems } = await modules.ssrLoadModule('/src/game/native-hero-data.ts');
  const { default: smith } = await modules.ssrLoadModule('/reference/hud/blacksmith-19.json');
  const { default: brooch } = await modules.ssrLoadModule('/reference/equipment/shield-brooch-19.json');
  const equipment = HERO_KINDS.flatMap(heroItems);
  for (const slug of equipment) pictures.add(`/assets/catalog-native/roster/equipment-${slug}.png`);
  for (const { path } of Object.values(smith.assets)) pictures.add('/' + path);
  pictures.add('/' + brooch.dome.path);
  const { default: axe } = await modules.ssrLoadModule('/reference/equipment/blizzard-axe-19.json');
  pictures.add('/' + axe.storm.path);
  const { default: pendant } = await modules.ssrLoadModule('/reference/equipment/portal-pendant-19.json');
  pictures.add('/' + pendant.ring.path);
  const { default: heroic } = await modules.ssrLoadModule('/reference/troops/heroic-19.json');
  pictures.add('/' + heroic.field.path);
  for (const url of trayImages) pictures.add(url);
  const { default: menus } = await modules.ssrLoadModule('/reference/full-client/menu-portraits.json');
  for (const [family, levels] of Object.entries(menus.levels))
    for (let level = 1; level <= levels; level++)
      pictures.add(`/assets/menu-portraits/${family}/level-${level}.webp`);
  for (const [folder, names] of Object.entries(menus.pictures))
    for (const name of names) pictures.add(`/assets/menu-portraits/${folder}/${name}.webp`);
  for (const path of pictures) await fs.access('dist' + path.replace(/\.png$/, '.webp'));
  console.log(
    `Verified ${pictures.size} production images for ${kinds.length + details.length} roster entries and ${equipment.length} equipment items`,
  );
  const save = developedSave();
  save.tutorial = true;
  expect(validateSave(save)).toBe(true);
  researchSave = JSON.stringify(save);
  const { towerVillage } = await modules.ssrLoadModule('/tests/fixtures/towers19.ts');
  towerSave = towerVillage();
  const { makeBuilding } = await modules.ssrLoadModule('/src/game/model.ts');
  towerSave.buildings.push(
    makeBuilding(towerSave.nextId++, 'firecrackertower', 15, 22, 2),
    makeBuilding(towerSave.nextId++, 'clancastle', 22, 14, 15),
    makeBuilding(towerSave.nextId++, 'spellfactory', 26, 13, 10),
    makeBuilding(towerSave.nextId++, 'goldmine', 14, 13, 18),
    makeBuilding(towerSave.nextId++, 'collector', 18, 13, 18),
    makeBuilding(towerSave.nextId++, 'darkdrill', 30, 13, 12),
    makeBuilding(towerSave.nextId++, 'blacksmith', 30, 18, 11),
    makeBuilding(towerSave.nextId++, 'laboratory', 14, 17, 17),
    makeBuilding(towerSave.nextId++, 'herohall', 22, 26, 13),
    makeBuilding(towerSave.nextId++, 'spikytower', 14, 26, 1),
    makeBuilding(towerSave.nextId++, 'squadbarracks', 26, 26, 12),
    {
      ...makeBuilding(towerSave.nextId++, 'guardianshrine', 30, 24, 1),
      guardian: 'smasher',
      guardianLevel: 10,
      guardianRoster: { longshot: 5, smasher: 10, logger: 5 },
    },
  );
  towerSave.king = { level: 115 };
  towerSave.heroes = {
    queen: { level: 115 }, prince: { level: 100 }, warden: { level: 90 },
    champion: { level: 60 }, duke: { level: 30 },
  };
  towerSave.heroLineup = ['king', 'queen', 'prince', 'warden'];
  towerSave.squadLevels = { barchersquad: 2 };
  expect(validateSave(towerSave)).toBe(true);
} finally {
  await modules.close();
}

// A cold village must request the shipped textures through the game's own loaders.
// Keep this profile separate so neither onboarding nor an earlier cache can help.
async function checkTowerLoad(browser, save) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 720 } });
  try {
    const errors = [];
    const loaded = new Set();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (response) => {
      const path = new URL(response.url()).pathname;
      if (!path.startsWith('/assets/home-19/')) return;
      if (!response.ok()) errors.push(path);
      if (response.headers()['content-type']?.startsWith('image/webp')) loaded.add(path);
    });
    await page.addInitScript((seed) => localStorage.setItem('crown-clan-save-v1', seed), JSON.stringify(save));
    await page.goto(baseURL + '/?lazyart');
    await page.waitForFunction(() => typeof window.render_game_to_text === 'function');
    const village = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
    const families = save.buildings.map((b) => b.kind);
    for (const { kind, level } of save.buildings)
      expect(village.buildings).toContainEqual(expect.objectContaining({ type: kind, level }));
    const paths = families.map((kind) => `/assets/home-19/${kind}/buildings/`);
    paths.push('/assets/home-19/multiarchertower/residents/');
    await expect.poll(() => paths.filter((prefix) => ![...loaded].some((url) => url.startsWith(prefix))),
      { timeout: 20000 }).toEqual([]);
    await page.locator('.village-profile').click();
    const smasher = page.locator('.profile-overview [data-action="roster-info:smasher"]');
    await expect(smasher.locator('b')).toHaveText('10');
    await smasher.click();
    await expect(page.locator('.troop-stats')).toContainText('6 tiles');
    await page.locator('[data-action="panel-back"]').click();
    await page.locator('.modal [data-action="close"]').click();
    await page.locator('.train-add').click();
    await page.locator('[data-action="heroes"]').first().click();
    const hall = page.locator('.hall-gallery');
    await expect(hall.locator('[data-level-state=max]')).toHaveText(['115', '115', '100', '90', '60', '30']);
    const sword = hall.locator('[data-action="hall-swap:duke"]');
    await sword.click();
    await hall.evaluate(async (root) => {
      const pictures = [...root.querySelectorAll('img')];
      for (const selector of ['#hall-swap', '.hall-attacking', '.hall-level', '.hall-cap']) {
        const sprite = new Image();
        sprite.src = getComputedStyle(root.querySelector(selector)).backgroundImage.slice(5, -2);
        pictures.push(sprite);
      }
      await Promise.all(pictures.map((image) => image.decode()));
    });
    await hall.getByRole('button', { name: 'Replace Archer Queen with Dragon Duke' }).click();
    await expect(sword).toHaveAttribute('aria-pressed', 'true');
    await expect(hall.locator('[data-action="hall-swap:queen"]')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('[data-panel="heroes"] [data-action="close"]').click();
    // The lower-tier research fixture cannot exercise the squad shelf.
    await page.locator('#army-family').selectOption('squads');
    await expect(page.locator('.army-tile')).toHaveCount(12);
    await page.locator('[data-action="squad-info:barchersquad"]').click();
    await page.locator('.troop-info-hero img').evaluate(image => image.decode());
    await expect(page.locator('.troop-stats')).toContainText('6 troops per blast');
    await page.locator('[data-action="research-view:barchersquad"]').click();
    await expect(page.locator('[data-research-family="squads"]')).toHaveCount(12);
    await page.locator('[data-action="research-review:barchersquad"]').click();
    await expect(page.locator('.lab-benefits')).toContainText('6 per blast → 5 per blast');
    await expect(page.locator('.lab-controls')).toContainText('32,500,000');
    expect(errors).toEqual([]);
    return families;
  } finally {
    await page.close();
  }
}

// Exercise the three ways unit pictures are assembled in the shipping bundle.
// A successful HTTP status alone can be the host's fallback HTML page.
/** A tap before the panel code arrives waits for it; a failed download reports and can be retried. */
async function checkPanelLoading(browser) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    let requests = 0;
    let release;
    const held = new Promise((resolve) => (release = resolve));
    await page.route(/\/assets\/panels-[\w-]+\.js/, async (route) => {
      // The importer asks whether a failed file still exists before it retries.
      if (route.request().method() === 'HEAD') return route.continue();
      requests++;
      await held;
      if (requests === 1) await route.abort();
      else await route.continue();
    });
    await page.goto(baseURL);
    const skip = page.locator('[data-action="skip-tutorial"]');
    await page.waitForFunction(() => document.querySelector('#loading') === null);
    await skip.click();
    await expect.poll(() => requests).toBe(1);
    await expect(skip).toBeVisible();
    release();
    await expect(page.locator('#toast')).toContainText('could not load');
    await skip.click();
    await expect(skip).toBeHidden();
    await page.locator('[data-action="settings"]').click();
    await expect(page.locator('#modal-title')).toHaveText('Settings');
    expect(requests).toBe(2);
    return requests;
  } finally {
    await context.close();
  }
}
async function checkUnitPortraits(page) {
  await page.locator('.village-profile').click();
  const profile = page.locator('.profile-overview');
  const portraits = {
    'troop-info:archer': '/assets/hud-native/v19/result-archer.webp',
    'troop-info:wizard': '/assets/hud-native/v19/result-wizard.webp',
    'troop-info:skywagon': '/assets/hud-native/v19/units/air-troop-launcher.webp',
    'roster-info:duke': '/assets/hud-native/v19/roster/dragon-duke.webp',
    'roster-info:logger': '/assets/hud-native/v19/roster/logger.webp',
    'roster-info:unicorn': '/assets/hud-native/v19/roster/unicorn.webp',
    'spell-info:lightning': '/assets/catalog-native/roster/spell-lightning.webp',
  };
  for (const [action, path] of Object.entries(portraits)) {
    const opener = profile.locator(`[data-action="${action}"]`);
    await opener.click();
    const picture = page.locator('.troop-info-hero img');
    await expect(picture).toHaveAttribute('src', path);
    await picture.evaluate((image) => image.decode());
    // Exercise one preview per family on the shipping bundle. Portraits are
    // checked separately so a missing battle asset cannot hide a missing image.
    if (action !== 'troop-info:archer' && action !== 'troop-info:wizard') {
      const name = await picture.getAttribute('alt');
      const verb = action === 'roster-info:logger' ? 'defend' : 'in action';
      const launch = page.getByRole('button', { name: `Watch ${name} ${verb}` });
      await launch.click();
      await expect(page.locator('.battle-enemy')).toContainText(`${name} · Level `);
      await page.waitForFunction(() => Number(document.querySelector('#replay-progress')?.value) > 0,
        undefined, { timeout: 30000 });
      await page.getByRole('button', { name: 'Back to details' }).click();
      await expect(launch).toBeFocused();
    }
    await page.locator('[data-action="panel-back"]').click();
    await expect(opener).toBeFocused();
  }
  await page.locator('.modal [data-action="close"]').click();
  return Object.keys(portraits).length;
}

async function checkArmyArtwork(surface, assets, selector) {
  return surface.evaluate(async (root, { assets, selector }) => {
    const seen = new Set();
    for (const element of root.querySelectorAll(selector)) {
      const background = getComputedStyle(element).backgroundImage;
      const url = new URL(background.slice(5, -2));
      if (seen.has(url.pathname)) continue;
      const expected = Object.values(assets).find(({ path }) =>
        url.pathname === '/' + path.replace(/\.png$/, '.webp'));
      if (!expected) throw Error(`Unexpected Army artwork ${url.pathname}`);
      const image = new Image();
      image.src = url.href;
      await image.decode();
      if (image.naturalWidth !== expected.size[0] || image.naturalHeight !== expected.size[1])
        throw Error(`Changed Army dimensions for ${url.pathname}`);
      seen.add(url.pathname);
    }
    return seen.size;
  }, { assets, selector });
}

async function checkLaboratory(page, name) {
  const catalog = page.locator('[data-panel="research"]');
  await expect(catalog.locator('[data-research-kind]')).toHaveCount(catalogSize);
  const artwork = await checkArmyArtwork(
    catalog, laboratory.assets, '.research-banner, .lab-shelf, .lab-arrow, .training-card, .lab-inspect b',
  );
  // Guide backing, shelf, arrow, badge and two different card frames.
  expect(artwork).toBe(6);
  await catalog.locator('.lab-illustration').evaluate((image) => image.decode());
  const review = catalog.locator('[data-action="research-review:swordsman"]');
  await review.locator('.lab-unit').evaluate((image) => image.decode());
  // The Playground exit notice is dismissed on the way to the Laboratory.
  // Never paint an empty message box on top of the new panel.
  expect(await page.locator('#toast').evaluate((el) =>
    el.textContent !== '' || getComputedStyle(el).opacity === '0',
  )).toBe(true);
  await page.screenshot({ path: `output/playtest/production-research-${name}.png` });
  await review.click();
  const benefits = page.locator('[data-panel="research-review"]');
  await expect(benefits.locator('.lab-stats')).toContainText('45 → 54');
  const info = JSON.parse(await fs.readFile('reference/hud/building-info-19.json', 'utf8'));
  const reviewArt = await checkArmyArtwork(
    benefits, [...Object.values(queue.assets), ...Object.values(info.assets)],
    '.lab-portrait, .lab-dial, .lab-price, .lab-stat, .stat-bar, .stat-now, .stat-gain',
  );
  expect(reviewArt).toBe(7);
  await expect(benefits.locator('.lab-stat img')).toHaveCount(2);
  await benefits.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
  await page.screenshot({ path: `output/playtest/production-benefits-${name}.png` });
  await benefits.locator('[data-action="research-start:swordsman"]').click();
  await expect(benefits.locator('[data-action="research-finish"]')).toBeVisible();
  await benefits.locator('[data-action="panel-back"]').click();
  await expect(review).toBeFocused();
  await expect(catalog.locator('[data-research-kind="swordsman"]')).toHaveAttribute(
    'data-research-state',
    'active',
  );
  await expect(catalog.locator('[data-action="research-start:archer"]')).toBeDisabled();
  await catalog.locator('.lab-illustration').evaluate((image) => image.decode());
  return { entries: catalogSize, artwork };
}

async function checkArmyOverview(page) {
  const { assets } = JSON.parse(await fs.readFile('reference/hud/army-19.json', 'utf8'));
  await page.locator('[data-action="army-overview"]').click();
  const summary = page.locator('.army-summary');
  await expect(summary.locator('.summary-lane')).toHaveCount(5);
  const count = await checkArmyArtwork(
    summary, assets, '.summary-lane:not([data-heroes]), [data-heroes="0"], .summary-hero, .summary-attack, .army-chip, .army-chip-minus, .summary-portrait, .summary-gear, .summary-pet',
  );
  expect(count).toBeGreaterThanOrEqual(6);
  await summary.locator('img').evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
  await summary.locator('[data-action="army-catalog"]').click();
  await expect(page.locator('#army-search')).toBeVisible();
}

async function checkTrainingCards(page) {
  const { assets } = JSON.parse(await fs.readFile('reference/hud/training-cards-19.json', 'utf8'));
  const strip = page.locator('.army-strip');
  await expect(strip.locator('.training-face')).toHaveCount(catalogSize);
  const count = await checkArmyArtwork(
    strip, assets, '.training-face, .training-cost, .troop-info-button',
  );
  // The developed save has regular, locked and spell cards, three cost strips and info.
  expect(count).toBeGreaterThanOrEqual(7);
  const portrait = strip.locator('[data-action="train:swordsman"]');
  const prepared = strip.locator('[data-army-count="troop:swordsman"]');
  const before = Number(await prepared.textContent());
  await portrait.click();
  await expect(prepared).toHaveText(String(before + 1));
  await strip.locator('[data-action="remove-troop:swordsman"]').click();
  await expect(prepared).toHaveText(String(before));
  return count;
}

async function checkNativeHud(page, cached = false) {
  return page.evaluate(
    async ({ expected, cached }) => {
      const result = {};
      for (const asset of expected.controls) {
        const role = asset.role;
        const source = document.querySelector(`[data-hud-face="${role}"]`);
        if (!(source instanceof HTMLImageElement)) throw Error(`Native HUD ${role} missing`);
        await source.decode();
        if (new URL(source.currentSrc).pathname !== '/' + asset.path.replace(/\.png$/, '.webp'))
          throw Error(`Wrong production image for HUD ${role}: ${source.currentSrc}`);
        if (source.naturalWidth !== asset.width || source.naturalHeight !== asset.height)
          throw Error(`Native HUD ${role} dimensions changed`);
        if (cached && !(await caches.match(source.currentSrc || source.src))?.ok)
          throw Error(`Native HUD ${role} missing from offline cache`);
        const canvas = document.createElement('canvas');
        canvas.width = source.naturalWidth;
        canvas.height = source.naturalHeight;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        context.drawImage(source, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', pixels))]
          .map((byte) => byte.toString(16).padStart(2, '0'))
          .join('');
        result[role] = { width: canvas.width, height: canvas.height, hash };
      }
      // Compare browser-decoded pixels before and after offline reload; canvas
      // premultiplication can round translucent RGB relative to the raw asset.
      return result;
    },
    { expected: nativeHud, cached },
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
    ...['healer', 'dragon', 'pekka'].map((kind) => `/assets/characters/${kind}-v1.webp`),
    ...['swordsman', 'goblin', 'hogrider-5', 'electrodragon'].map(
      (name) => `/assets/camp-troops/${name}.webp`,
    ),
    ...['lightning', 'heal', 'rage'].map((kind) => `/assets/spells/${kind}-v2.webp`),
    ...Array.from({ length: 14 }, (_, i) => `/assets/catalog-native/army-camp/level-${i + 1}.png`),
    ...Array.from({ length: 20 }, (_, i) => `/assets/catalog-native/wall/level-${i + 1}.png`),
    '/assets/environment/terrain-field-v4.avif',
    ...[
      // The Cannon's atlases are absent: it draws from level pages (scripts/native-pages.mjs).
      ...Object.values(cannonNative.previews),
      ...Object.values(cannonNative.sounds),
      ...Object.values(mortarNative.world.textures),
      ...Object.values(mortarNative.previews),
      ...Object.values(mortarNative.sounds),
    ].map((value) => '/' + value.path),
    ...Object.values(buttons.assets).map((image) => '/' + image.path),
    ...['air-defense', 'spell-factory', 'gold-storage'].flatMap((slug) =>
      [1, 5].map((level) => `/assets/catalog-native/${slug}/level-${level}.png`),
    ),
    '/assets/characters/balloon-v2.webp',
    '/assets/characters/barbarian-v1.webp',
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
  // The guided village has no stored production or practice army yet. Exercise
  // the compact Skip control before collecting from the established starter.
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.setViewportSize({ width: 1440, height: 960 });
  const collect = page.locator('[data-action="collect"]').last();
  await expect(collect).toHaveAttribute('data-collect-state', 'ready');
  await collect.click();
  await page.locator('.resource-flight').first().waitFor({ state: 'attached' });
  await page.locator('.resource-flight').last().waitFor({ state: 'detached' });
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
  await page.locator('.train-add').click();
  await page.locator('[data-action="research"]').click();
  await expect(
    page.getByRole('heading', { name: 'Research unlocks at Town Hall 3' }),
  ).toBeVisible();
  await expect(page.locator('.research-banner')).toHaveCount(0);
  await page.locator('[data-action="close"]').click();
  // Exercise the shipping replay UI without development globals or state writes.
  await expect(page.locator('[data-action="research"]')).toBeFocused();
  await page.locator('[data-action="practice"]').click();
  // Record enough real scouting time to exercise Pause before this short raid ends.
  await expect
    .poll(
      async () => {
        const text = await page.locator('#battle-timer').innerText();
        const match = /^(?:(\d+)m )?(\d+)s$/.exec(text);
        return match ? Number(match[1] ?? 0) * 60 + Number(match[2]) : Infinity;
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
  await expect(page.locator('#result-title')).toHaveText('Practice complete');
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
    await expect
      .poll(
        () =>
          page.evaluate(
            async ({ fonts, controlCount }) => {
              if (!navigator.serviceWorker.controller) return false;
              const images = [...document.querySelectorAll('[data-hud-face]')];
              if (images.length !== controlCount || images.some((image) => !image.currentSrc))
                return false;
              const urls = [
                '/index.html',
                ...images.map((image) => image.currentSrc),
                ...fonts.map((font) => '/' + font.path),
              ];
              return (
                await Promise.all(urls.map(async (url) => !!(await caches.match(url))?.ok))
              ).every(Boolean);
            },
            { fonts: nativeFonts, controlCount: nativeHud.controls.length },
          ),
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
    await page.locator('[data-action="battle-log"]').click();
    await page.getByRole('button', { name: 'Watch replay', exact: true }).click();
    await page.locator('.replay-controls').waitFor();
    await page.locator('[data-action="replay-exit"]').click();
    await page.locator('[data-action="close"]').click();
    await page.locator('.train-add').click();
    await page.locator('.drawer-sheet').waitFor();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'output/playtest/offline-army.png' });
    await checkArmyOverview(page);
    expect(await checkDecorationTextures(page)).toBe(4);
    expect(await checkRosterHeroPortraits(page)).toBe(rosterHeroPortraits.length);
    expect(await checkRegisteredPortraits(page, craftedPortraits, 'crafted-defense')).toBe(12);
    expect(await checkRegisteredPortraits(page, spellTowerPortraits, 'Spell Tower')).toBe(13);
    expect(await checkRegisteredPortraits(page, multiGearPortraits, 'Multi-Gear Tower')).toBe(6);
    expect(await checkRegisteredPortraits(page, builderHutPortraits, "Builder's Hut")).toBe(8);
    // Decode each face offline even when onboarding has not unlocked that unit.
    await page.evaluate(async (urls) => {
      for (const url of urls) {
        if (!(await caches.match(url))?.ok) throw Error(`Missing offline control art ${url}`);
        const img = new Image();
        img.src = url;
        await img.decode();
      }
    }, [...trayImages, ...placementImages]);
    report.offline = {
      placementImages: placementImages.length,
      deploymentImages: trayImages.length,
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
    report[name].hallBoostArt = await research.evaluate(async (assets) => {
      for (const { path, size } of assets) {
        const image = new Image();
        image.src = '/' + path.replace(/\.png$/, '.webp');
        await image.decode();
        if (image.naturalWidth !== size[0] || image.naturalHeight !== size[1])
          throw Error(`Changed Town Hall boost sprite ${path}`);
      }
      return assets.length;
    }, Object.values(hallBoosts.assets));
    report[name].unitPortraits = await checkUnitPortraits(research);
    await research.locator('.train-add').click();
    report[name].trainingArtwork = await checkTrainingCards(research);
    await checkArmyOverview(research);
    // Super Troops are reached through the Army catalog, including before unlock.
    await research.locator('#army-search').fill('Super Barbarian');
    await research.locator('[data-action="troop-info:superbarbarian"]').click();
    const trial = research.getByRole('button', { name: 'Try Super Barbarian', exact: true });
    const comparison = research.locator('.super-comparison');
    await expect(comparison.locator('.super-tile')).toHaveCount(2);
    await comparison.evaluate(async (block) => {
      const panel = new Image();
      panel.src = getComputedStyle(block).backgroundImage.slice(5, -2);
      await Promise.all([panel, ...block.querySelectorAll('img')].map((pic) => pic.decode()));
    });
    await trial.click();
    await expect(research.locator('.battle-enemy')).toContainText('PLAYGROUND');
    await expect(research.locator('[data-action="troop:superbarbarian"]')).toContainText('56');
    await research.locator('#battle-exit').click();
    await expect(trial).toBeFocused();
    await research.locator('[data-panel=troop-info] [data-action=close]').click();
    await expect(research.locator('#army-search')).toHaveValue('Super Barbarian');
    report[name].superTrial = true;
    await research.locator('[data-action="research"]').click();
    await expect(research.locator('.research-banner')).toContainText('LABORATORY LEVEL 1');
    report[name].researchCatalog = await checkLaboratory(research, name);
  } finally {
    await researchContext.close();
  }
  report[name].towerVillage = await checkTowerLoad(browser, towerSave);
  report[name].panelRequests = await checkPanelLoading(browser);
  await browser.close();
  if (errors.length) throw new Error(`${name}: ${errors.join('; ')}`);
}
await fs.writeFile('output/playtest/production-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
