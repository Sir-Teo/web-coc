import { chromium, webkit, expect } from '@playwright/test';
import { createServer, preview } from 'vite';
import fs from 'node:fs/promises';

await fs.mkdir('output/playtest', { recursive: true });
const modules = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});
let fixture, axeFixture;
try {
  const { GameModel, makeBuilding } = await modules.ssrLoadModule('/src/game/model.ts');
  const { emptyArmy, emptySpells } = await modules.ssrLoadModule('/src/game/army.ts');
  const { validateSave } = await modules.ssrLoadModule('/src/game/save.ts');
  const m = new GameModel();
  m.state.obstacles = [];
  m.state.buildings = [
    makeBuilding(1, 'townhall', 20, 20, 8),
    makeBuilding(2, 'herohall', 4, 4, 2),
    makeBuilding(3, 'builder', 30, 30),
    makeBuilding(4, 'blacksmith', 8, 4),
  ];
  m.state.king = { level: 20 };
  m.state.nextId = 10;
  m.state.tutorial = true;
  m.state.army = emptyArmy();
  m.state.spells = emptySpells();
  m.state.ores = { shiny: 120, glowy: 0, starry: 4 };
  m.state.gems = 1000;
  m.state.lastTick = Date.now();
  if (!validateSave(m.state)) throw Error('Invalid Blacksmith production fixture');
  fixture = JSON.stringify(m.state);
  m.state.gear = m.gear;
  m.state.gear.levels['blizzard-axe'] = 1;
  m.state.gear.loadouts.king = ['barbarian-puppet', 'blizzard-axe'];
  if (!validateSave(m.state)) throw Error('Invalid equipped axe fixture');
  axeFixture = JSON.stringify(m.state);
} finally {
  await modules.close();
}
const server = await preview({
  preview: { host: '127.0.0.1', port: 0, strictPort: true },
  logLevel: 'warn',
});
const report = {};
try {
  const baseURL = `http://127.0.0.1:${server.httpServer.address().port}`;
  for (const [name, engine] of [
    ['chromium', chromium],
    ['webkit', webkit],
  ]) {
    const browser = await engine.launch({
      headless: true,
      ...(name === 'chromium' && process.platform === 'darwin'
        ? { args: ['--use-angle=metal'] }
        : {}),
    });
    try {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 960 },
        deviceScaleFactor: 2,
      });
      const page = await context.newPage(),
        errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      const restore = async (save) => {
        await page.goto(baseURL);
        await expect(page.locator('.shop-btn')).toBeVisible();
        expect(await page.evaluate(() => window.__game)).toBeUndefined();
        await page.locator('#import-file').setInputFiles({
          name: 'blacksmith-village.json',
          mimeType: 'application/json',
          buffer: Buffer.from(save),
        });
        await page.locator('[data-action="import-confirm"]').click();
        await expect(page.locator('#toast')).toContainText('Village restored');
        await page.locator('.train-add').click();
        await page.locator('[data-action="heroes"]').click();
      };
      await restore(fixture);
      // The King card's items open the King's native gear in the Blacksmith.
      await page.locator('[data-hero="king"] [data-action="native-slot:barbarian-puppet"]').click();
      await page.locator('[data-action="native-upgrade:barbarian-puppet,1"]').click();
      await expect(page.locator('.equipment-detail-heading')).toContainText('Level 2');
      await page.locator('[data-action="native-upgrade:barbarian-puppet,2"]').click();
      await expect(page.locator('[data-action="native-ore-buy"]')).toContainText('180');
      await page.locator('[data-action="native-ore-buy"]').click();
      await expect(page.locator('.equipment-detail-heading')).toContainText('Level 3');
      expect(
        await page.evaluate(() => JSON.parse(window.render_game_to_text()).resources.gems),
      ).toBe(820);
      const watch = page.getByRole('button', { name: 'Watch Barbarian Puppet in action' });
      const previewPuppet = async () => {
        await watch.click();
        await expect(page.locator('.battle-enemy')).toContainText('Barbarian Puppet · Level 3');
        await expect(page.locator('[data-action=replay-export]')).toHaveCount(0);
        await page.getByRole('button', { name: 'Back to details' }).click();
        await expect(watch).toBeFocused();
        expect(
          await page.evaluate(() => JSON.parse(window.render_game_to_text()).resources.gems),
        ).toBe(820);
      };
      const previewAxe = async () => {
        await page.locator('.equipment-card[data-action="native-item:blizzard-axe"]').click();
        await expect(page.locator('[data-action="epic-buy:blizzard-axe"]')).toHaveCount(0);
        const axe = page.getByRole('button', { name: 'Watch Blizzard Axe in action' });
        const field = page.waitForResponse(r => r.url().endsWith('/hud-native/v19/blizzard-axe.webp'));
        await axe.click();
        await expect(page.locator('.battle-enemy')).toContainText('Blizzard Axe · Level 1');
        expect((await field).ok()).toBe(true);
        await expect(page.locator('[data-equipment-field]')).toBeInViewport({ ratio: 1 });
        await expect(page.locator('.gear-tier')).toHaveText('Legendary');
        await expect(page.locator('.battle-replay-top, .destruction')).toHaveCount(0);
        await page.evaluate(async () => {
          await Promise.all(['gear-info-border', 'gear-info-legendary', 'gear-info-ore', 'info-frame'].map((name) => {
            const img = new Image();
            img.src = '/assets/hud-native/v19/' + name + '.webp';
            return img.decode();
          }));
        });
        await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).replay?.time >= 4);
        await page.getByRole('button', { name: 'Back to details' }).click();
        await expect(axe).toBeFocused();
      };
      await previewPuppet();
      await previewAxe();
      await page.locator('.equipment-card[data-action="native-item:earthquake-boots"]').click();
      await page.locator('[data-action="native-equip:earthquake-boots,1"]').click();
      await expect(page.locator('.equipped-label')).toContainText('slot 2');
      await page.locator('.ore-wallet').scrollIntoViewIfNeeded();
      await expect(page.locator('#toast')).not.toHaveClass(/show/);
      await page.screenshot({
        animations: 'disabled',
        path: `output/playtest/production-blacksmith-${name}.png`,
      });
      if (name === 'chromium') {
        await page.evaluate(async () => {
          await navigator.serviceWorker.ready;
          if (!navigator.serviceWorker.controller)
            await new Promise((r) =>
              navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }),
            );
        });
        await context.setOffline(true);
      }
      await page.reload();
      await expect(page.locator('.shop-btn')).toBeVisible();
      await page.locator('.train-add').click();
      await page.locator('[data-action="heroes"]').click();
      await expect(page.locator('[data-hero="king"] .hero-equipment')).toContainText(
        'Earthquake Boots',
      );
      await expect(page.locator('[data-hero="king"] .hero-equipment')).toContainText('LEVEL 3');
      await page.locator('[data-hero="king"] [data-action="native-slot:barbarian-puppet"]').click();
      await previewPuppet();
      await previewAxe();
      await page.locator('[data-action="panel-back"]').click();
      await page.locator('[data-action="practice"]').click();
      await page.getByRole('button', { name: 'Barbarian King, Deploy King', exact: true }).click();
      // Native battles carry the roster in `heroes`; the King is found by kind.
      const kingId = () =>
        page.evaluate(
          () =>
            JSON.parse(window.render_game_to_text()).battle.heroes.find((h) => h.kind === 'king')
              .unitId,
        );
      const summoned = () =>
        page.evaluate(
          () =>
            JSON.parse(window.render_game_to_text()).battle.troops.filter((u) => u.summoned).length,
        );
      for (const [x, y] of [480, 400, 320, 240, 560].flatMap((y) =>
        [720, 560, 880, 400, 1040, 240, 1200].map((x) => [x, y]),
      )) {
        if (
          await page.evaluate(
            ([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS',
            [x, y],
          )
        ) {
          await page.mouse.click(x, y);
          await page.waitForTimeout(50);
          if ((await kingId()) !== null) break;
        }
      }
      await expect(
        page.getByRole('button', { name: 'Barbarian King, Activate ability', exact: true }),
      ).toBeEnabled();
      await page.keyboard.press('h');
      // Level-3 Barbarian Puppet uses ability level 2: sixteen Barbarians.
      await expect.poll(summoned).toBe(16);
      const hero = await page.evaluate(() =>
        JSON.parse(window.render_game_to_text()).battle.heroes.find((h) => h.kind === 'king'),
      );
      expect(hero.items).toEqual([
        { slug: 'barbarian-puppet', level: 3 },
        { slug: 'earthquake-boots', level: 1 },
      ]);
      expect(hero.abilityUsed).toBe(true);
      await page.waitForTimeout(1000);
      await page.locator('[data-action="surrender"]').click();
      await page.locator('[data-action="end"]').click();
      await page.locator('[data-action="home"]').click();
      await page.locator('[data-action="battle-log"]').click();
      await page.getByRole('button', { name: 'Watch replay', exact: true }).click();
      await page.getByRole('slider', { name: 'Replay position' }).press('End');
      await expect(page.locator('.replay-status')).toContainText('Replay complete');
      const replayHero = await page.evaluate(() =>
        JSON.parse(window.render_game_to_text()).battle.heroes.find((h) => h.kind === 'king'),
      );
      expect(replayHero.items).toEqual(hero.items);
      expect(replayHero.abilityUsed).toBe(true);
      expect(
        await page.evaluate(() => JSON.parse(window.render_game_to_text()).resources.gems),
      ).toBe(820);
      await restore(axeFixture);
      await expect(page.locator('[data-hero="king"] .hero-activation')).toContainText('Blizzard Axe up to 3 times');
      await page.locator('[data-action="practice"]').click();
      const gear = page.locator('[data-action="hero-select:king"] .deployment-gear');
      await expect(gear).toHaveAttribute('data-charges', '3');
      await gear.evaluate(async (slot) => {
        await slot.querySelector('img').decode();
        for (const pseudo of ['::before', '::after']) {
          const url = getComputedStyle(slot, pseudo).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
          if (!url?.endsWith('.webp')) throw Error('Missing deployment artwork for ' + pseudo);
          const image = new Image();
          image.src = url;
          await image.decode();
        }
      });
      expect(errors).toEqual([]);
      report[name] = {
        density: 2,
        import: true,
        oreUpgrade: true,
        gemUpgrade: true,
        equipmentPreview: true,
        blizzardPreview: true,
        equippedAxe: true,
        savedLoadout: true,
        timedSummons: 16,
        replay: true,
        offline: name === 'chromium',
        errors,
      };
    } finally {
      await browser.close();
    }
  }
  await fs.writeFile(
    'output/playtest/blacksmith-production-report.json',
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report, null, 2));
} finally {
  await server.close();
}
