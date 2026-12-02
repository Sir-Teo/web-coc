import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { test, expect } from '@playwright/test';

for (const viewport of [
  { width: 1440, height: 960 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) {
  test(`native Payback wins, persists and replays through the UI at ${viewport.width}`, async ({
    page,
    browserName,
  }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('[data-action="skip-tutorial"]').click();
    await page.locator('#loading').waitFor({ state: 'detached' });
    await page.evaluate(() => {
      const m = window.__game.model;
      m.state.settings.reducedMotion = true;
      m.state.gold = m.state.elixir = 0;
      m.changed();
    });
    await openSinglePlayer(page);
    // The Goblin map, the Challenges the client ships and the forged tail after them.
    await expect(page.locator('.campaign-card')).toHaveCount(154);
    // Only the forged tail is marked as the project's own.
    await expect(page.locator('.campaign-summary')).toContainText('154 villages · 47 fan-made');
    await expect(page.locator('.campaign-fan-made')).toHaveCount(47);
    await expect(page.locator('#campaign-stage-102 .campaign-fan-made')).toHaveCount(0);
    await expect(page.locator('#campaign-stage-103 .campaign-fan-made')).toHaveCount(1);
    // Scouting thumbnails must conceal native Tesla placements as well as traps.
    // Check the mounted thumbnail and the same generator for every offscreen layout.
    const firstMap = page.locator('img.campaign-map').first();
    await expect.poll(() => firstMap.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    const thumbnails = await page.evaluate(async () => {
      const { NATIVE_CAMPAIGN } = await import('/src/game/native-campaign.ts');
      const { campaignMapSource } = await import('/src/ui/hud.ts');
      const first = document.querySelector<HTMLImageElement>('.campaign-card img.campaign-map')!;
      const svgs = await Promise.all(
        NATIVE_CAMPAIGN.map((_, i) =>
          fetch(i === 0 ? first.src : campaignMapSource(i)).then((r) => r.text()),
        ),
      );
      return NATIVE_CAMPAIGN.map((s, i) => ({
        actual: (svgs[i]?.match(/<rect /g)?.length ?? 0) - 1,
        expected: s.buildings.filter(([id]) => id !== 1000019).length,
      }));
    });
    expect(thumbnails.every((t) => t.actual === t.expected)).toBe(true);
    await expect(page.locator('.campaign-card').first()).toContainText('Payback');
    await expect(page.locator('[data-action="attack:1"]')).toBeEnabled();
    await expect(page.locator('[data-action="attack:2"]')).toBeDisabled();
    for (const index of [51, 52, 53])
      await expect(page.locator(`[data-action="attack:${index}"]`)).not.toHaveText('Coming soon');
    // All 90 villages are playable; later cards are closed only by their prerequisites.
    await expect(page.locator('[data-action="attack:56"]')).toHaveText('Locked');
    await expect(page.getByText('This village is coming soon.')).toHaveCount(0);
    await page.screenshot({
      animations: 'disabled',
      path: `output/playtest/native-campaign-map-${viewport.width}-${browserName}.png`,
    });
    await page.locator('[data-action="attack:0"]').click();
    await expect(page.locator('.battle-enemy h2')).toHaveText('Payback');
    await expect(page.locator('[data-loot="gold"]')).toHaveText('500');
    await expect(page.locator('#battle-timer')).toHaveText('∞');
    // The DOM updates on model change; canvas objects arrive on the next scene frame.
    await page.waitForFunction(() => {
      const { model, scene } = window.__game;
      return model.battle?.buildings.every((building) => scene.sprites.has(building.id));
    });
    await page.waitForFunction(() => {
      const { model, scene } = window.__game;
      const cannon = model.battle?.buildings.find((b) => b.npc === 'tutorial-cannon');
      return cannon && scene.sprites.get(cannon.id)?.texture.key === 'tutorial-cannon-idle';
    });
    const native = await page.evaluate(() => {
      const { model: m, scene } = window.__game;
      return {
        buildings: m.battle.buildings.map((b) => [b.npc, b.x, b.y, b.hp]),
        scenery: scene.campaignScenery.length,
        textures: m.battle.buildings.map((b) => scene.sprites.get(b.id).texture.key),
        catalog: m.battle.catalog,
      };
    });
    expect(native.catalog).toBe('goblin-v1');
    expect(native.buildings).toEqual([
      ['goblin-townhall', 30, 20, 400],
      ['tutorial-cannon', 23, 24, 250],
    ]);
    expect(native.scenery).toBe(14);
    expect(native.textures).toEqual(['goblin-townhall-native', 'tutorial-cannon-idle']);
    await page.screenshot({
      animations: 'disabled',
      path: `output/playtest/native-payback-${viewport.width}-${browserName}.png`,
    });
    // An unselected battlefield tap inspects the base during scouting.
    await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
    await expect(page.locator('.cloud-veil')).toBeHidden();
    const deploymentPoint = () => page.evaluate(() => {
      const { x, y } = window.__game.scene.screenFor(32, 26);
      return { x, y, exposed: document.elementFromPoint(x, y)?.tagName === 'CANVAS' };
    });
    let point = await deploymentPoint();
    if (!point.exposed) {
      // In compact landscape the troop tray covers this tile until the player pans.
      await page.mouse.move(250, 240);
      await page.mouse.down();
      await page.mouse.move(145, 215, { steps: 5 });
      await page.mouse.up();
      await expect.poll(async () => (await deploymentPoint()).exposed).toBe(true);
      point = await deploymentPoint();
    }
    expect(point.exposed).toBe(true);
    await page.locator('[data-action="troop:swordsman"]').click();
    for (let i = 0; i < 5; i++) {
      await page.mouse.click(point.x, point.y);
      await page.waitForTimeout(400);
    }
    expect(await page.evaluate(() => window.__game.model.battle.remaining.swordsman)).toBe(7);
    await page.evaluate(() => window.advanceTime(60000));
    await expect(page.locator('#result-title')).toHaveText('Victory');
    const result = await page.evaluate(() => {
      const m = window.__game.model;
      return {
        result: m.battle.result,
        native: m.state.nativeCampaign,
        legacy: m.state.stars,
        record: m.state.raidLog[0].catalog,
      };
    });
    expect(result.result).toEqual({
      gold: 500,
      elixir: 500,
      trophies: 0,
      stars: 3,
      destruction: 100,
    });
    expect(result.native.remaining[0]).toEqual({ gold: 0, elixir: 0, dark: 0 });
    expect(result.legacy.every((s) => s === 0)).toBe(true);
    expect(result.record).toBe('goblin-v1');
    await page.locator('[data-action="home"]').click();
    await page.waitForTimeout(1100);
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('#loading').waitFor({ state: 'detached' });
    expect(await page.evaluate(() => window.__game.model.state.nativeCampaign)).toEqual(
      result.native,
    );
    await page.locator('[data-action="battle-log"]').click();
    await expect(page.locator('.raid-record h3').first()).toHaveText('Payback');
    await page.getByRole('button', { name: 'Watch replay', exact: true }).click();
    const slider = page.getByRole('slider', { name: 'Replay position' });
    await slider.focus();
    await slider.press('End');
    await expect(page.locator('.replay-status')).toContainText('Replay complete');
    await page.waitForFunction(() => {
      const { model, scene } = window.__game;
      const frame = model.reducedMotion ? 0 : Math.floor(model.battle.elapsed * 24 + 1e-9);
      return scene.paybackTorches.ready && scene.paybackTorches.frame === frame;
    });
    expect(await page.evaluate(() => window.__game.scene.paybackResidents.actors.every(actor => !actor.visible))).toBe(true);
    // Scrub a finished raid back to first contact. The civilians reappear at the recorded start.
    await slider.press('Home');
    await page.waitForFunction(() => window.__game.scene.paybackResidents.actors.filter(actor => actor.visible).length === 3);
    await slider.press('End');
    await expect(page.locator('.replay-status')).toContainText('Replay complete');
    expect(await page.evaluate(() => window.__game.model.battle.result)).toEqual(result.result);
    expect(await page.evaluate(() => window.__game.model.state.nativeCampaign)).toEqual(
      result.native,
    );
    await page.screenshot({
      animations: 'disabled',
      path: `output/playtest/native-payback-replay-${viewport.width}-${browserName}.png`,
    });
    expect(errors).toEqual([]);
  });
}

test('Campaign scenery fetches a fallback only for a failed preferred texture', async ({ page }) => {
  const fallbacks: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/assets/environment/campaign/')) fallbacks.push(path);
  });
  await page.route('**/assets/decorations-native/windmeter.*', (route) => route.abort());
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await openSinglePlayer(page);
  await page.locator('.campaign-list [data-action="attack:1"]').click();
  await expect.poll(() => page.evaluate(() =>
    window.__game.scene.campaignScenery.filter((image) => image.visible).length,
  )).toBe(13);
  expect(fallbacks).toEqual(['/assets/environment/campaign/windmeter-v1.webp']);
  expect(await page.evaluate(() =>
    window.__game.scene.campaignScenery.some((image) =>
      image.visible && image.texture.key === 'campaign-windmeter',
    ),
  )).toBe(true);
});

test('native scenery and Goblin Huts survive large-map and home transitions', async ({
  page,
  browserName,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.locator('#loading').waitFor({ state: 'detached' });
  const homeFlags = () => page.evaluate(() => window.__game.scene.homeDecorations.map(im => im.visible));
  const initialFlags = await homeFlags();
  await page.evaluate(() => window.__game.model.startCampaign(1));
  await expect(page.locator('.battle-enemy h2')).toHaveText('Goblin Forest');
  await page.waitForFunction(
    () => window.__game.scene.renderedBattle === window.__game.model.battle,
  );
  expect(
    await page.evaluate(() => {
      const { model, scene } = window.__game;
      const hut = model.battle.buildings.find((b) => b.npc === 'goblin-hut');
      return {
        texture: scene.sprites.get(hut.id).texture.key,
        hp: hut.hp,
        homeFlags: scene.homeDecorations.some((im) => im.visible),
      };
    }),
  ).toEqual({ texture: 'goblin-hut-native', hp: 250, homeFlags: false });
  await expect.poll(() => page.evaluate(() => {
    const props = window.__game.scene.campaignScenery;
    return props.filter((im) => im.visible && /^(obstacle|decoration)-/.test(im.texture.key)).length;
  })).toBe(13);
  await page.screenshot({ path: `output/playtest/native-forest-${browserName}.png` });
  await page.locator('[data-action="home"]').click();
  await expect.poll(() => page.evaluate(() => window.__game.scene.campaignScenery.length)).toBe(0);
  await expect.poll(homeFlags).toEqual(initialFlags);
  await page.evaluate(async () => {
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    const m = window.__game.model;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(1);
    m.startCampaign(49);
  });
  await expect(page.locator('.battle-enemy h2')).toHaveText('Sherbet Towers');
  await page.waitForFunction(
    () => window.__game.scene.renderedBattle === window.__game.model.battle,
  );
  const large = await page.evaluate(() => {
    const { model, scene } = window.__game;
    return {
      count: model.battle.buildings.length,
      scenery: scene.campaignScenery.length,
      expectedScenery: model.battle.scenery.length,
      zoom: scene.viewZoom,
      missing: scene.campaignScenery.filter((im) => im.texture.key === '__MISSING').length,
    };
  });
  expect(large.count).toBe(430);
  expect(large.scenery).toBe(large.expectedScenery);
  expect(large.missing).toBe(0);
  expect(large.zoom).toBeGreaterThan(0);
  await page.screenshot({ path: `output/playtest/native-sherbet-${browserName}.png` });
  expect(errors).toEqual([]);
});
