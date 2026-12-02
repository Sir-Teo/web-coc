import { expect, test } from '@playwright/test';
for (const width of [1440, 390])
  test(`original Archer Tower portraits display in menus at ${width}px`, async ({
    page,
    browserName,
  }) => {
    test.setTimeout(210000);
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 });
    await page.goto('/?lazyart');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('#loading').waitFor({ state: 'detached' });
    await page.locator('[data-action="skip-tutorial"]').click();
    for (let level = 1; level <= 21; level++) {
      await page.evaluate(async (level) => {
        const { makeBuilding } = await import('/src/game/model.ts');
        const { model, scene } = window.__game;
        model.state.obstacles = [];
        model.state.buildings = [
          makeBuilding(1, 'townhall', 20, 20, 8),
          makeBuilding(2, 'builder', 26, 26),
          makeBuilding(3, 'archertower', 10, 10, level),
        ];
        model.state.nextId = 4;
        model.selected = 3;
        model.changed();
        scene.sync();
      }, level);
      await expect(page.locator('.context-art')).toHaveAttribute(
        'src',
        `/assets/archer-tower-native/portrait/${level}.png`,
      );
      await page.locator('[data-action="info"]').click();
      const preview = page.getByRole('img', { name: `Level ${level} Archer Tower in Long Range mode against a Barbarian and a Balloon` });
      await expect(preview).toBeVisible();
      await expect(preview.locator('.at-platform').first()).toHaveCSS('background-image', new RegExp(`/${level}-long\\.webp`));
      const dimensions = await preview.locator('.at-platform').first().evaluate(async el => {
        const img = new Image();
        img.src = getComputedStyle(el).backgroundImage.split('"')[1];
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      });
      expect(dimensions).toEqual([2640, 220]);
      if (level === 7) {
        await page.getByRole('button', { name: 'Archer Tower details' }).click();
        await expect(page.getByRole('table')).toContainText('Level 8');
        await page.screenshot({
          animations: 'disabled',
          path: `output/playtest/archer-tower-info-${width}-${browserName}.png`,
        });
      }
      await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
    }
    await page.locator('.shop-btn').click();
    await page.getByRole('tab', { name: 'Defenses', exact: true }).click();
    const shop = page
      .locator('.shop-tile')
      .filter({ has: page.locator('[data-action="build:archertower"]') })
      .locator('.shop-tile-art img');
    await expect(shop).toHaveAttribute('src', '/assets/archer-tower-native/portrait/1.png');
    await shop.scrollIntoViewIfNeeded();
    await expect(shop).toBeVisible();
    await page.screenshot({
      animations: 'disabled',
      path: `output/playtest/archer-tower-shop-${width}-${browserName}.png`,
    });
  });
