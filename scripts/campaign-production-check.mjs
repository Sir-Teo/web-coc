import { chromium, webkit, expect } from '@playwright/test';
import { createServer, preview } from 'vite';
import fs from 'node:fs/promises';

async function openCampaign(page) {
  await page.locator('.attack-btn').click();
  await expect(page.getByRole('tab', { name: 'Multiplayer' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.campaign-card')).toHaveCount(0);
  await expect(page.locator('[data-mode="ranked"]')).toBeVisible();
  await expect(page.locator('.attack-footer')).toHaveAttribute('data-pose', 'locked');
  await expect(page.locator('[data-action="campaign-army"]')).toHaveText('Edit Army');
  await page.locator('#attack-content').evaluate(async (bar) => {
    const sources = [
      '.attack-army', '.attack-bonus', '[data-mode="casual"]', '[data-mode="ranked"]',
      '.mode-log', '.mode-find', '.mode-signup',
    ].map((selector) => {
      const css = getComputedStyle(bar.querySelector(selector)).backgroundImage;
      const url = css.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
      if (!url?.endsWith('.webp')) throw Error('Missing Attack image ' + css);
      const image = new Image();
      image.src = url;
      return image;
    });
    await Promise.all([...sources, ...bar.querySelectorAll('img')].map((img) => img.decode()));
  });
  for (const mode of ['battle', 'ranked']) {
    await page.locator(`[data-action="${mode}-info"]`).click();
    await page.locator('.guide-page').last().click();
    await page.locator('.guide-sheet').evaluate(async (panel) => {
      const images = [...panel.querySelectorAll('img')];
      for (const selector of ['.guide-page', '.guide-content', '.guide-row', '.close-btn']) {
        const css = getComputedStyle(panel.querySelector(selector)).backgroundImage;
        const img = new Image();
        img.src = css.match(/url\(["']?([^"')]+)["']?\)/)?.[1] ?? '';
        images.push(img);
      }
      await Promise.all(images.map(async (img) => {
        if (!img.src.endsWith('.webp')) throw Error('Missing guide image ' + img.src);
        await img.decode();
      }));
    });
    await page.locator('[data-action="panel-back"]').click();
  }
  await page.locator('.mode-signup').click();
  await expect(page.locator('.league-icon')).toHaveCount(36);
  await page.locator('.league-icon').first().evaluate(async (badge) => {
    const image = new Image();
    image.src = getComputedStyle(badge).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1] ?? '';
    if (!image.src.endsWith('.webp')) throw Error('Missing league sheet');
    await image.decode();
  });
  await page.locator('[data-action="panel-back"]').click();
  await page.locator('.attack-bonus').click();
  await expect(page.locator('[data-panel="castle-repair"]')).toBeVisible();
  await page.locator('[data-action="panel-back"]').click();
  await expect(page.locator('.attack-bonus')).toBeFocused();
  await page.getByRole('button', { name: 'Open campaign list' }).click();
  await expect(page.locator('.campaign-loot').first()).toContainText(
    String(expected.loot.remaining[0].gold),
  );
}

const selectedBrowser = process.env.PRODUCTION_BROWSER;
if (selectedBrowser && !['chromium', 'webkit'].includes(selectedBrowser))
  throw Error(`Unknown PRODUCTION_BROWSER: ${selectedBrowser}`);

await fs.mkdir('output/playtest', { recursive: true });
const modules = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});
let fixture,
  expected,
  pumpkinFile,
  pumpkinExpected,
  obsidianFile,
  obsidianExpected,
  santaFile,
  santaExpected;
try {
  const { GameModel } = await modules.ssrLoadModule('/src/game/model.ts');
  const { developedSave } = await modules.ssrLoadModule('/tests/fixtures/developed-village.ts');
  const { freshNativeCampaign } = await modules.ssrLoadModule('/src/game/native-campaign.ts');
  const { validateSave } = await modules.ssrLoadModule('/src/game/save.ts');
  const m = new GameModel(developedSave());
  m.state.tutorial = true;
  m.state.settings.sound = false;
  const { emptySpells } = await modules.ssrLoadModule('/src/game/army.ts');
  m.state.spells = emptySpells();
  m.state.nativeCampaign = freshNativeCampaign();
  m.state.nativeCampaign.remaining[0] = { gold: 400, elixir: 300, dark: 0 };
  m.state.gold = m.resourceCap('gold');
  m.state.elixir = m.resourceCap('elixir');
  m.startCampaign(0);
  m.activeTroop = 'swordsman';
  if (!m.deploy(32, 26)) throw Error('Fixture deployment failed');
  for (let i = 0; i < 6400; i++) m.step(0.05);
  if (m.battle.finished) throw Error('Campaign ended at a time limit');
  m.finishBattle();
  expected = { loot: m.state.nativeCampaign, result: m.battle.result, trophies: m.state.trophies };
  if (!m.state.raidLog[0].replay || !m.battle.result.lostLoot?.gold)
    throw Error('Missing fixture recording or overflow');
  m.returnHome();
  if (!validateSave(m.state)) throw Error('Invalid campaign production fixture');
  fixture = JSON.stringify(m.state);
  const { pumpkinBattle } = await modules.ssrLoadModule('/tests/fixtures/pumpkin-battle.ts');
  const { makeReplayFile } = await modules.ssrLoadModule('/src/game/replay-file.ts');
  const pumpkin = pumpkinBattle();
  for (let i = 0; i < 80; i++) pumpkin.step(0.05);
  pumpkin.finishBattle();
  pumpkinExpected = {
    result: pumpkin.battle.result,
    hp: pumpkin.battle.units[0].hp,
    npc: pumpkin.battle.buildings.find((b) => b.npc === 'pumpkin-bomb'),
  };
  pumpkinFile = JSON.stringify(makeReplayFile(pumpkin.state.raidLog[0].replay));
  const { obsidianBattle } = await modules.ssrLoadModule('/tests/fixtures/obsidian-battle.ts');
  const obsidian = obsidianBattle();
  for (let i = 0; i < 80; i++) obsidian.step(0.05);
  obsidian.finishBattle();
  obsidianExpected = {
    result: obsidian.battle.result,
    defenders: obsidian.battle.defenders
      .filter((d) => d.hp > 0)
      .map(({ id, mode, x, y, hp, target }) => ({ id, mode, x, y, hp, target })),
  };
  if (obsidianExpected.defenders.length !== 20)
    throw Error('Obsidian fixture did not spawn twenty defenders');
  obsidianFile = JSON.stringify(makeReplayFile(obsidian.state.raidLog[0].replay));
  const { santaBattle } = await modules.ssrLoadModule('/tests/fixtures/santa-battle.ts');
  const santa = santaBattle();
  for (let i = 0; i < 260; i++) santa.step(0.05);
  santa.finishBattle();
  santaExpected = { result: santa.battle.result, hp: santa.battle.units[0].hp };
  if (santaExpected.hp !== 2100) throw Error('Santa fixture did not land five 180-damage hits');
  santaFile = JSON.stringify(makeReplayFile(santa.state.raidLog[0].replay));
} finally {
  await modules.close();
}
const server = await preview({
  preview: { host: '127.0.0.1', port: 0, strictPort: true },
  logLevel: 'warn',
});
const report = {};
try {
  const url = `http://127.0.0.1:${server.httpServer.address().port}`;
  for (const [name, engine] of [
    ['chromium', chromium],
    ['webkit', webkit],
  ]) {
    if (selectedBrowser && selectedBrowser !== name) continue;
    const browser = await engine.launch({
      headless: true,
      ...(name === 'chromium' && process.platform === 'darwin'
        ? { args: ['--use-angle=metal'] }
        : {}),
    });
    try {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      });
      const page = await context.newPage(),
        errors = [],
        assetRequests = [],
        santaAssets = new Set();
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url());
        if (r.url().endsWith('/assets/buildings/pumpkin-bomb-native.webp') && r.ok())
          assetRequests.push(r.url());
        if (r.url().includes('/assets/effects/santa-native/') && r.ok())
          santaAssets.add(new URL(r.url()).pathname);
      });
      await page.goto(url);
      await expect(page.locator('.shop-btn')).toBeVisible();
      expect(await page.evaluate(() => window.__game)).toBeUndefined();
      await page.locator('#import-file').setInputFiles({
        name: 'campaign-village.json',
        mimeType: 'application/json',
        buffer: Buffer.from(fixture),
      });
      // Imports are reviewed before they replace the village.
      await page.locator('[data-action="import-confirm"]').click();
      await expect(page.locator('#toast')).toContainText('Village restored');
      await openCampaign(page);
      await expect(page.locator('.campaign-rules')).toContainText(/loot does not replenish/i);
      await page.getByRole('tab', { name: 'Single Player' }).click();
      await page.locator('[data-action="campaign-scout:0"]').click({ timeout: 5000 });
      await expect(page.locator('.goblin-total b')).toHaveText(
        `${expected.loot.stars.slice(0, 90).reduce((sum, stars) => sum + stars, 0)} / 270`,
      );
      await expect(page.locator('[data-route-loot="gold"]')).toHaveText(
        String(expected.loot.remaining[0].gold),
      );
      await expect(page.locator('.goblin-warning')).toHaveCount(0);
      await page.locator('[data-action="attack:0"]').click({ trial: true, timeout: 5000 });
      await page.screenshot({ path: `output/playtest/campaign-map-production-${name}.png` });
      await page.getByRole('button', { name: 'Open campaign list' }).click();
      await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
      await page.locator('[data-action="battle-log"]').click();
      await page.getByRole('button', { name: 'Watch replay', exact: true }).click();
      const slider = page.getByRole('slider', { name: 'Replay position' });
      await slider.focus();
      await slider.press('End');
      await expect(page.locator('.replay-status')).toContainText('Replay complete');
      expect(
        await page.evaluate(() => JSON.parse(window.render_game_to_text()).battle.result),
      ).toEqual(expected.result);
      // The finished replay reports elapsed time. The fresh untimed raid below shows infinity.
      await expect(page.locator('.battle-clock')).toContainText('TIME ELAPSED');
      await expect(page.locator('#battle-timer')).toHaveText('5:20');
      const download = page.waitForEvent('download');
      await page.locator('[data-action="replay-export"]').click();
      const downloaded = await download;
      const file = `output/playtest/campaign-production-${name}.crown-replay.json`;
      await downloaded.saveAs(file);
      await page.locator('[data-action="replay-exit"]').click();
      await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
      let offline = false,
        cache = [];
      if (name === 'chromium') {
        await page.evaluate(async () => {
          await navigator.serviceWorker.ready;
          if (!navigator.serviceWorker.controller)
            await new Promise((resolve) =>
              navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
            );
        });
        cache = await page.evaluate(() => caches.keys());
        // Seasonal art is downloaded on first use. Visit both replays online,
        // then require fresh requests through the service worker after reload.
        await page.locator('[data-action="battle-log"]').click();
        for (const [title, recording, paths] of [
          ['Rat Valley', pumpkinFile, ['/assets/buildings/pumpkin-bomb-native.webp']],
          ['Goblin Picnic', santaFile, [
            'particles-0.webp', 'presents-0.webp', 'shadow-0.webp', 'sleigh-0.webp', 'trap-0.webp',
            'call.ogg', 'drop.ogg', 'impact.ogg', 'sleigh.ogg',
          ].map(file => '/assets/effects/santa-native/' + file)],
        ]) {
          await page.locator('#import-replay-file').setInputFiles({
            name: title + '.crown-replay.json', mimeType: 'application/json',
            buffer: Buffer.from(recording),
          });
          await expect(page.locator('.battle-enemy')).toContainText(title);
          await expect.poll(() => page.evaluate(async paths =>
            (await Promise.all(paths.map(path => caches.match(path)))).every(r => r?.ok), paths),
            { timeout: 15000, message: title + ' offline art' }).toBe(true);
          await page.locator('[data-action="replay-exit"]').click();
        }
        await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
        assetRequests.length = 0;
        santaAssets.clear();
        await context.setOffline(true);
        offline = true;
      }
      await page.reload();
      await expect(page.locator('.shop-btn')).toBeVisible();
      await openCampaign(page);
      await page.locator('[data-action="attack:0"]').click();
      await expect(page.locator('#battle-timer')).toHaveText('∞');
      await expect(page.locator('[data-loot="gold"]')).toHaveText(
        String(expected.loot.remaining[0].gold),
      );
      await expect(page.locator('.loot-capacity-note')).toBeVisible();
      const native = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
      expect(native.battle.catalog).toBe('goblin-v1');
      expect(native.battle.scenery).toHaveLength(14);
      expect(native.buildings.map((b) => [b.npc, b.x, b.y, b.hp])).toEqual([
        ['goblin-townhall', 30, 20, 400],
        ['tutorial-cannon', 23, 24, 250],
      ]);
      await page.screenshot({ path: `output/playtest/campaign-production-${name}.png` });
      await page.locator('[data-action="home"]').click();
      await page.locator('[data-action="battle-log"]').click();
      await page.locator('#import-replay-file').setInputFiles(file);
      await expect(page.locator('.battle-enemy')).toContainText('SHARED REPLAY');
      await page.getByRole('slider', { name: 'Replay position' }).focus();
      await page.getByRole('slider', { name: 'Replay position' }).press('End');
      await expect(page.locator('.replay-status')).toContainText('Replay complete');
      expect(
        await page.evaluate(() => JSON.parse(window.render_game_to_text()).battle.result),
      ).toEqual(expected.result);
      await page.locator('[data-action="replay-exit"]').click();
      await page.locator('#import-replay-file').setInputFiles({
        name: 'rat-valley.crown-replay.json',
        mimeType: 'application/json',
        buffer: Buffer.from(pumpkinFile),
      });
      await expect(page.locator('.battle-enemy')).toContainText('Rat Valley');
      const pumpkinSlider = page.getByRole('slider', { name: 'Replay position' });
      await pumpkinSlider.focus();
      await pumpkinSlider.press('End');
      await expect(page.locator('.replay-status')).toContainText('Replay complete');
      const pumpkinEnd = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
      expect(pumpkinEnd.battle.result).toEqual(pumpkinExpected.result);
      expect(pumpkinEnd.battle.troops[0].hp).toBe(pumpkinExpected.hp);
      expect(pumpkinEnd.buildings.find((b) => b.npc === 'pumpkin-bomb')).toMatchObject({
        x: pumpkinExpected.npc.x,
        y: pumpkinExpected.npc.y,
        hp: 1,
        level: 1,
      });
      await pumpkinSlider.focus();
      await pumpkinSlider.press('Home');
      await expect
        .poll(
          async () =>
            (await page.evaluate(() => JSON.parse(window.render_game_to_text()))).battle.time,
        )
        .toBe(0);
      expect(
        (await page.evaluate(() => JSON.parse(window.render_game_to_text()))).buildings.some(
          (b) => b.npc === 'pumpkin-bomb',
        ),
      ).toBe(false);
      await pumpkinSlider.focus();
      await pumpkinSlider.press('End');
      await expect(page.locator('.replay-status')).toContainText('Replay complete');
      await expect.poll(() => assetRequests.length).toBeGreaterThan(0);
      await page.locator('[data-action="replay-exit"]').click();
      await page.locator('#import-replay-file').setInputFiles({
        name: 'obsidian-tower.crown-replay.json',
        mimeType: 'application/json',
        buffer: Buffer.from(obsidianFile),
      });
      await expect(page.locator('.battle-enemy')).toContainText('Obsidian Tower');
      const obsidianSlider = page.getByRole('slider', { name: 'Replay position' });
      await obsidianSlider.focus();
      await obsidianSlider.press('End');
      await expect(page.locator('.replay-status')).toContainText('Replay complete');
      const obsidianEnd = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
      expect(obsidianEnd.battle.result).toEqual(obsidianExpected.result);
      expect(obsidianEnd.battle.defenders).toEqual(obsidianExpected.defenders);
      await obsidianSlider.focus();
      await obsidianSlider.press('Home');
      await expect
        .poll(
          async () =>
            (await page.evaluate(() => JSON.parse(window.render_game_to_text()))).battle.time,
        )
        .toBe(0);
      const obsidianStart = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
      expect(obsidianStart.battle.defenders).toEqual([]);
      expect(obsidianStart.buildings.some((b) => b.type === 'skeletontrap')).toBe(false);
      await page.locator('[data-action="replay-exit"]').click();
      await page.locator('#import-replay-file').setInputFiles({
        name: 'goblin-picnic.crown-replay.json',
        mimeType: 'application/json',
        buffer: Buffer.from(santaFile),
      });
      await expect(page.locator('.battle-enemy')).toContainText('Goblin Picnic');
      const santaSlider = page.getByRole('slider', { name: 'Replay position' });
      await santaSlider.focus();
      await santaSlider.press('End');
      await expect(page.locator('.replay-status')).toContainText('Replay complete');
      const santaEnd = await page.evaluate(() => JSON.parse(window.render_game_to_text()));
      expect(santaEnd.battle.result).toEqual(santaExpected.result);
      expect(santaEnd.battle.troops[0].hp).toBe(santaExpected.hp);
      expect(santaEnd.buildings.find((b) => b.npc === 'santa-trap')).toMatchObject({
        x: 36,
        y: 29,
        hp: 1,
        level: 1,
      });
      await santaSlider.evaluate((slider) => {
        slider.value = '6.7';
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        slider.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await expect
        .poll(
          async () =>
            (await page.evaluate(() => JSON.parse(window.render_game_to_text()))).battle.time,
        )
        .toBeCloseTo(6.7, 8);
      expect(
        (await page.evaluate(() => JSON.parse(window.render_game_to_text()))).battle.troops[0].hp,
      ).toBe(3000);
      await page.screenshot({ path: `output/playtest/santa-production-${name}.png` });
      await santaSlider.focus();
      await santaSlider.press('Home');
      await expect
        .poll(
          async () =>
            (await page.evaluate(() => JSON.parse(window.render_game_to_text()))).battle.time,
        )
        .toBe(0);
      expect(
        (await page.evaluate(() => JSON.parse(window.render_game_to_text()))).buildings.some(
          (b) => b.npc === 'santa-trap',
        ),
      ).toBe(false);
      await santaSlider.focus();
      await santaSlider.press('End');
      await expect(page.locator('.replay-status')).toContainText('Replay complete');
      expect(
        (await page.evaluate(() => JSON.parse(window.render_game_to_text()))).battle.troops[0].hp,
      ).toBe(2100);
      await expect.poll(() => [...santaAssets].filter(p => p.endsWith('.ogg'))).toHaveLength(4);
      await expect.poll(() => [...santaAssets].filter(p => p.endsWith('-0.webp'))).toHaveLength(5);
      expect(errors).toEqual([]);
      report[name] = {
        errors,
        viewport: [390, 844],
        dpr: 2,
        importedSave: true,
        nativeCatalog: native.battle.catalog,
        nativeBuildings: native.buildings.length,
        nativeScenery: native.battle.scenery.length,
        depletedInventoryReload: true,
        longReplaySeconds: 320,
        sharedReplay: true,
        offline,
        cache,
        result: expected.result,
        pumpkin: {
          assetRequests: assetRequests.length,
          sharedReplay: true,
          concealmentRestored: true,
          hp: pumpkinExpected.hp,
          result: pumpkinEnd.battle.result,
        },
        obsidian: {
          sharedReplay: true,
          defenders: obsidianExpected.defenders.length,
          concealmentRestored: true,
          result: obsidianEnd.battle.result,
        },
        santa: {
          sharedReplay: true,
          concealmentRestored: true,
          hp: santaExpected.hp,
          assets: [...santaAssets].sort(),
          result: santaEnd.battle.result,
        },
      };
    } finally {
      await browser.close();
    }
  }
} finally {
  await new Promise((resolve) => server.httpServer.close(resolve));
  await fs.writeFile(
    'output/playtest/campaign-production-report.json',
    JSON.stringify(report, null, 2),
  );
}
console.log(JSON.stringify(report, null, 2));
