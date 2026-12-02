import { expect, test, type Page } from '@playwright/test';
import modes from '../../reference/hud/cannon-modes.json' with { type: 'json' };
import gear from '../../reference/hud/cannon-gear-job.json' with { type: 'json' };

test.use({ hasTouch: true, isMobile: true });
async function village(page: Page) {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const { model: m, scene } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.state.buildings = [makeBuilding(1, 'townhall', 15, 15, 14), makeBuilding(2, 'builder', 13, 22),
      makeBuilding(3, 'cannon', 22, 25, 12), makeBuilding(4, 'goldstorage', 26, 25, 5),
      makeBuilding(5, 'darkstorage', 15, 25, 4), makeBuilding(6, 'elixirstorage', 26, 20, 5)];
    m.state.nextId = 7;
    m.state.obstacles = []; m.state.gold = 10000000; m.state.elixir = 0; m.state.gems = 125;
    m.state.magicItems = { 'builder-potion': 1, 'book-of-building': 1 };
    m.changed(); scene.sync();
  });
}
async function select(page: Page, id: number) {
  await page.keyboard.press('b');
  await page.locator(`[data-action="select-building:${id}"]`).tap();
}

test('all three storage screens show their own portrait, capacity and purchase currency', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await village(page);
  for (const [id, name, level, currency] of [[4, 'Gold Storage', 5, 'elixir'], [5, 'Dark Elixir Storage', 4, 'elixir'], [6, 'Elixir Storage', 5, 'gold']] as const) {
    await select(page, id);
    const menu = page.getByRole('region', { name: 'Selected ' + name });
    await expect(menu.locator('.cannon-commands button')).toHaveCount(2);
    await menu.getByRole('button', { name: 'Info', exact: true }).tap();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName(`${name} Level ${level}`);
    await expect(dialog.getByRole('img', { name: `Level ${level} ${name}` })).toBeVisible();
    await expect(dialog.locator('.ci-tile dt')).toHaveText(['Hitpoints:', 'Storage Capacity:']);
    await dialog.getByRole('button', { name: name + ' details' }).tap();
    await expect(dialog.getByRole('rowheader', { name: 'Storage Capacity' })).toBeVisible();
    const upgrade = dialog.getByRole('button', { name: new RegExp('Upgrade ' + name + ' for .* ' + currency) });
    await upgrade.tap();
    await expect(dialog).toHaveAccessibleName(`Upgrade ${name} to Level ${level + 1}?`);
    await expect(dialog.getByRole('img', { name: `Level ${level + 1} ${name}` })).toBeVisible();
    await page.keyboard.press('Escape'); await expect(upgrade).toBeFocused();
    await page.keyboard.press('Escape');
  }
});

test('paid storage upgrade preserves the old capacity, reviews a shortfall and refunds once', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await village(page); await select(page, 4);
  const old = await page.evaluate(() => {
    const m = window.__game.model, b = m.buildings.find(b => b.id === 4)!;
    return { cap: m.resourceCap('gold'), cost: m.upgradeCost(b) };
  });
  await page.locator('[data-action="upgrade:4"]').tap();
  const confirm = page.getByRole('button', { name: /Confirm upgrade of Gold Storage/ });
  await confirm.tap(); await expect(page.locator('.shortfall-body')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(confirm).toBeFocused();
  await page.evaluate(cost => { const m = window.__game.model; m.state.elixir = cost; m.changed(); }, old.cost);
  await confirm.tap();
  expect(await page.evaluate(() => window.__game.model.resourceCap('gold'))).toBe(old.cap);
  await page.getByRole('button', { name: 'Cancel Gold Storage upgrade' }).tap();
  await page.getByRole('button', { name: 'Okay' }).tap();
  expect(await page.evaluate(() => [window.__game.model.busy, window.__game.model.state.elixir])).toEqual([0, Math.floor(old.cost / 2)]);
});

test('Cannon Gear Up matches the three captured command centers and uses the correct worker and inventory', async ({ page }) => {
  const width = 852, height = 394;
  await page.setViewportSize({ width, height });
  await village(page);
  const tapCannon = async () => {
    const point = await page.evaluate(() => {
      const { scene } = window.__game, sprite = scene.sprites.get(3)!;
      scene.cameras.main.centerOn(sprite.x, sprite.y);
      scene.clampCamera();
      return scene.screenFor(23.5, 26.5);
    });
    await page.touchscreen.tap(point.x, point.y - 8);
  };
  await tapCannon();
  const gearUp = page.locator('[data-action="gear-up:3"]');
  await gearUp.tap();
  const review = page.getByRole('dialog', { name: 'Gear Up Building?' });
  await expect(review).toContainText('Turn this Cannon into a Double Cannon');
  await expect(review.getByRole('img', { name: 'Geared level 12 Cannon' })).toBeVisible();
  await review.getByRole('button', { name: 'Close dialog' }).tap(); await expect(gearUp).toBeFocused();
  await gearUp.tap(); await review.getByRole('button', { name: 'Gear Up Cannon for 1,000,000 gold' }).tap();
  const row = page.getByRole('region', { name: 'Selected Cannon' });
  const actions = row.locator('.cannon-commands button');
  await expect(actions).toHaveCount(3);
  expect(await actions.evaluateAll(nodes => nodes.map(node => node.querySelector('span')!.textContent))).toEqual(gear.commands);
  for (let i = 0; i < gear.centers.length; i++) {
    const b = (await actions.nth(i).boundingBox())!, scale = height / gear.viewport[1];
    expect(Math.abs(b.x + b.width / 2 - (width / 2 + (gear.centers[i][0] - gear.viewport[0] / 2) * scale))).toBeLessThan(2);
    expect(Math.abs(b.y + b.height / 2 - gear.centers[i][1] * scale)).toBeLessThan(2);
    expect(Math.abs(b.width - gear.faceSize[0] * scale)).toBeLessThan(2);
  }
  const worker = () => page.evaluate(() => window.__game.scene.children.list.some(obj =>
    'texture' in obj && (obj as Phaser.GameObjects.Image).texture.key === 'master-builder-work' && (obj as Phaser.GameObjects.Image).visible));
  await expect.poll(worker).toBe(true);
  const potion = row.getByRole('button', { name: 'Boost Builders with one Builder Potion' });
  await potion.tap();
  const boost = page.getByRole('dialog', { name: 'Speed Up Builders?' });
  await expect(boost).toContainText('Speed up all Builders by 10x for 1h?');
  await page.keyboard.press('Escape'); await expect(potion).toBeFocused();
  await potion.tap(); await boost.getByRole('button', { name: 'Use one Builder Potion' }).tap();
  await expect(row.getByRole('button', { name: 'Finish Cannon now with gems' })).toBeFocused();
  await row.getByRole('button', { name: 'Finish with the Book of Building' }).tap();
  await page.getByRole('button', { name: 'Use one Book of Building' }).tap();
  await expect.poll(worker).toBe(false);
  await expect.poll(() => page.evaluate(() => window.__game.scene.children.list.some(obj =>
    obj.getData('nativeCannon')?.id === 3 && obj.getData('nativeCannon').geared === true))).toBe(true);
  expect(await page.evaluate(() => {
    const m = window.__game.model, b = m.buildings.find(b => b.id === 3)!;
    return [m.busy, b.level, b.geared, m.magicItemCount('builder-potion'), m.magicItemCount('book-of-building'), m.state.gems];
  })).toEqual([0, 12, true, 0, 0, 125]);
  await page.keyboard.press('Escape');
  await expect(row).toHaveCount(0);
  await tapCannon();
  await expect(row).toContainText('Level 12');
  await row.getByRole('button', { name: 'Info', exact: true }).tap();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Cannon Level 12');
});

test('a Cannon Gear Up gold shortfall returns to its review and purchases exactly once', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await village(page); await select(page, 3);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gold = 999_999; m.changed();
  });
  await page.locator('[data-action="gear-up:3"]').tap();
  const pay = page.getByRole('button', { name: 'Gear Up Cannon for 1,000,000 gold' });
  await pay.tap();
  await expect(page.locator('.shortfall-body')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pay).toBeFocused();
  await pay.tap();
  await page.getByRole('button', { name: /Buy 1 Gold for/ }).tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Finish Cannon now with gems' })).toBeFocused();
  expect(await page.evaluate(() => {
    const m = window.__game.model;
    return [m.state.gold, m.state.gems, m.busy, m.buildings.find(b => b.id === 3)!.improving];
  })).toEqual([0, 124, 1, 'gearup']);
});

test('the original mode face switches the field barrel, range and Info demonstration and survives a reload', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await village(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.buildings.find(b => b.id === 3)!.geared = true;
    m.changed();
  });
  await select(page, 3);
  const burst = page.getByRole('button', { name: 'Burst mode. Switch to Normal' });
  const normal = page.getByRole('button', { name: 'Normal mode. Switch to Burst' });
  const info = page.getByRole('button', { name: 'Info', exact: true });
  const rendered = () => page.evaluate(() => window.__game.scene.children.list
    .map(o => o.getData('nativeCannon')).find(o => o?.id === 3)?.geared);
  await expect(burst).toHaveCSS('background-image', /cannon-mode-burst\.webp/);
  await burst.tap();
  await expect(normal).toBeFocused();
  await expect.poll(rendered).toBe(false);
  await info.tap();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.ci-tiles')).toContainText('9 Tiles');
  await expect(dialog.locator('.ci-shot')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Cannon details' }).tap();
  await expect(dialog).toContainText('Normal mode');
  await expect(dialog).not.toContainText('Shots per burst');
  await dialog.getByRole('button', { name: 'Close dialog' }).tap();
  await page.reload(); await expect(page.locator('#loading')).toBeHidden({ timeout: 60000 });
  await select(page, 3);
  await expect(normal).toHaveCSS('background-image', /cannon-mode-normal\.webp/);
  await page.setViewportSize({ width: 390, height: 844 });
  await normal.focus(); await page.keyboard.press('Enter');
  await expect(burst).toBeFocused();
  await expect.poll(rendered).toBe(true);
  await info.tap();
  await expect(dialog.locator('.ci-tiles')).toContainText('7 Tiles');
  await expect(dialog.locator('.ci-shot')).toHaveCount(4);
  await expect(dialog.locator('.ci-shot').nth(1)).toHaveCSS('animation-delay', '0.192s');
  await dialog.getByRole('button', { name: 'Cannon details' }).tap();
  await expect(dialog).toContainText('Burst mode');
  await expect(dialog.getByRole('row', { name: /Shots per burst/ })).toContainText('4');
  await dialog.getByRole('button', { name: 'Close dialog' }).tap();
  await page.locator('[data-action="upgrade:3"]').tap();
  await expect(dialog.locator('.hall-stats')).toContainText('170 +');
  await dialog.getByRole('button', { name: /Upgrade Cannon for/ }).tap();
  await info.tap();
  await expect(dialog).toHaveAccessibleName('Upgrading Cannon to Level 13');
  await expect(dialog.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '12');
  await expect(dialog.getByRole('progressbar')).toHaveAttribute('aria-valuetext', 'Level 12, upgrading to level 13');
  await expect(dialog.locator('.ci-tiles dt')).toHaveText(['Hitpoints:', 'Damage per second:', 'Damage per hit:', 'Burst fire shots:', 'Range:', 'Damage type:', 'Targets:']);
  await expect(dialog.locator('.ci-tiles dd').first()).toContainText('1,160 + 100');
  await page.setViewportSize({ width: 852, height: 393 });
  const grid = modes.upgradeInfo.statGrid;
  const cards = await dialog.evaluate((el, size) => {
    const panel = el.getBoundingClientRect();
    return Array.from(el.querySelectorAll('.ci-tile'), tile => {
      const r = tile.getBoundingClientRect();
      return [(r.x - panel.x) * size[0] / panel.width, (r.y - panel.y) * size[1] / panel.height,
        r.width * size[0] / panel.width, r.height * size[1] / panel.height];
    });
  }, grid.panelSize);
  cards.forEach((rect, i) => {
    const expected = [grid.columns[i % 2], grid.rows[Math.floor(i / 2)], ...grid.cardSize];
    rect.forEach((value, j) => expect(Math.abs(value - expected[j])).toBeLessThan(1));
  });

  await dialog.getByRole('button', { name: 'Cannon details' }).tap();
  const book = dialog.getByRole('button', { name: 'Finish with the Book of Building' });
  await book.tap(); await page.keyboard.press('Escape'); await expect(book).toBeFocused();
  await expect(dialog.getByRole('table')).toBeVisible();
  await book.tap(); await page.getByRole('button', { name: 'Use one Book of Building' }).tap();
  await expect(dialog).toHaveAccessibleName('Cannon Level 13');
});

test('the Cannon demonstration deploys the client wave on its original tiles and times', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await village(page);
  const info = page.getByRole('button', { name: 'Info', exact: true });
  const close = page.getByRole('button', { name: 'Close dialog' });
  const units = page.locator('.cannon-info .ci-attacker');
  for (const [level, tiles] of [[1, ['29,29', '29,26']], [2, ['29,29', '29,26', '26,29']]] as const) {
    await page.evaluate(level => {
      const model = window.__game.model;
      model.buildings.find(b => b.id === 3)!.level = level;
      model.state.settings.reducedMotion = false;
      model.changed();
    }, level);
    await select(page, 3);
    await info.tap();
    await expect(units).toHaveCount(tiles.length);
    expect(await units.evaluateAll(actors => actors.map(actor => actor.getAttribute('data-tile')))).toEqual(tiles);
    for (const [i, actor] of (await units.all()).entries()) {
      const timing = await actor.evaluate((el, deployment) => {
        const animation = el.getAnimations().find(a => (a as CSSAnimation).animationName === 'ci-approach')!;
        animation.pause();
        animation.currentTime = deployment - 1;
        const before = getComputedStyle(el).opacity;
        animation.currentTime = deployment + 5;
        return [animation.effect!.getTiming().delay, before, getComputedStyle(el).opacity];
      }, (i + 1) * 500);
      expect(timing).toEqual([(i + 1) * 500, '0', '1']);
    }
    await close.tap();
  }
});
