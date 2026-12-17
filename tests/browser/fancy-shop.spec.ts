import { expect, test } from '@playwright/test';

test.use({
  viewport: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});

test('Fancy Shop shows rewards and spends a completed supercharge on placement', async ({
  page,
}) => {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.townhall!.level = 18;
    m.state.dark = 300000;
    m.state.sparkyStones = 490;
    const tower = makeBuilding(m.state.nextId++, 'monolith', 30, 30, 5);
    m.state.buildings.push(tower);
    m.supercharge(tower.id);
    hud.render();
  });
  const open = async () => {
    await page.locator('.shop-btn').tap();
    await page.getByRole('tab', { name: 'Fancy' }).tap();
  };
  await open();
  const wallet = page.locator('.fancy-wallet');
  const buy = page.locator('[data-action="decoration:crafted-statue"]');
  await expect(wallet).toContainText('490');
  const rules = page.locator('.fancy-description');
  await expect(rules).toContainText(
    'Earn 8 Sparky Stones for every Crafted Defense upgrade and 10 Sparky Stones for every Supercharge.',
  );
  await expect(buy).toBeDisabled();
  await expect(buy).toHaveAccessibleName('Place Crafted Statue for 500 Sparky Stones');
  await expect(page.locator('[data-action="decoration:builder-bust"]')).toBeDisabled();
  await expect(page.locator('#shop-tab-fancy img')).toHaveJSProperty('naturalWidth', 86);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(wallet).toBeInViewport({ ratio: 0.99 });
    await expect
      .poll(() => wallet.evaluate((el) => el.scrollHeight - el.clientHeight))
      .toBeLessThanOrEqual(1);
    const strip = page.locator('.shop-strip');
    await expect(strip.locator('.decoration-tile')).toHaveCount(2);
    await expect(strip.locator('.decoration-tile').last()).toBeInViewport({ ratio: 0.99 });
    const bounds = (await rules.boundingBox())!;
    expect(bounds.y + bounds.height).toBeLessThanOrEqual((await strip.boundingBox())!.y);
    await page.screenshot({ path: `output/menu-evidence/fancy-19/shop${width}.png` });
  }
  await page.getByLabel('About Crafted Statue').tap();
  await expect(page.locator('.shop-info[open]')).toContainText('Handcrafted by Builder');
  await page.getByLabel('About Crafted Statue').tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const tower = m.state.buildings.find((b) => b.kind === 'monolith')!;
    m.tick(tower.upgradeEnd!);
    hud.render();
  });
  await expect(wallet).toContainText('500');
  await expect(buy).toBeEnabled();
  await page.screenshot({ path: 'output/menu-evidence/fancy-19/ready.png' });
  await buy.tap();
  await expect(page.locator('.placement-quote')).toContainText(
    '2×2 tiles · 500 Sparky Stones on placement',
  );
  const balance = () => page.evaluate(() => window.__game.model.state.sparkyStones);
  expect(await balance()).toBe(500);
  const spot = await page.evaluate(async () => {
    const { model, scene } = window.__game;
    for (let x = 12; x < 30; x++) {
      for (let y = 12; y < 30; y++) {
        if (!model.canPlaceDecoration('crafted-statue', x, y)) continue;
        scene.cameras.main.centerOn(896 + (x - y) * 32, 112 + (x + y + 2) * 16);
        scene.clampCamera();
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return scene.screenFor(x + 0.5, y + 0.5);
      }
    }
    throw Error('No placement site');
  });
  await page.touchscreen.tap(spot.x, spot.y);
  await expect.poll(balance).toBe(0);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scene, model } = window.__game;
        const art = scene.decorationSprites.get(model.decorations[0].id);
        return art?.visible && art.texture.key;
      }),
    )
    .toBe('decoration-crafted-statue');
  await page.locator('[data-action^="decoration-stash:"]').tap();
  await page.locator('[data-action^="object-confirm:stash,"]').tap();
  await open();
  await expect(wallet).toContainText('0');
  await expect(buy).toHaveAccessibleName('Place stored Crafted Statue for free');
  await buy.tap();
  await expect(page.locator('.placement-quote')).toContainText('Free from stash');
});
