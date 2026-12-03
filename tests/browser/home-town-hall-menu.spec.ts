import { expect, test, type Page } from '@playwright/test';

const commands = (page: Page) => page.getByRole('region', { name: 'Selected Town Hall' });
const terrain = (page: Page) => page.evaluate(() =>
  window.__game?.scene.children.list.find(node => node.depth === -1000)?.texture?.key);

async function village(page: Page) {
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.waitForFunction(() => window.__game.scene.artSettled);
}
async function selectHall(page: Page) {
  const point = await page.evaluate(() => {
    const { scene, model } = window.__game, b = model.townhall!;
    return scene.screenFor(b.x + 2, b.y + 2);
  });
  await page.mouse.click(point.x, point.y);
  await expect(commands(page)).toBeVisible();
}

async function stockWeaponVillage(page: Page, capacity: number, gold: number) {
  const valid = await page.evaluate(async ({ capacity, gold }) => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { validateSave } = await import('/src/game/save.ts');
    const m = window.__game.model;
    m.townhall!.level = 17;
    m.buildings.find(b => b.kind === 'goldstorage')!.level = 17;
    for (let x = 4; x < 36 && m.resourceCap('gold') < capacity; x++) {
      for (let y = 4; y < 36 && m.resourceCap('gold') < capacity; y++) {
        if (m.canPlace('goldstorage', x, y))
          m.state.buildings.push(makeBuilding(m.state.nextId++, 'goldstorage', x, y, 17));
      }
    }
    m.state.gold = gold;
    m.changed();
    return m.resourceCap('gold') >= capacity && validateSave(m.state);
  }, { capacity, gold });
  expect(valid).toBe(true);
}

test('a field tap opens the five original Town Hall actions and closing each returns to the Hall', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 675 });
  await village(page);
  await page.evaluate(() => { window.__game.model.state.gold = 2400; window.__game.model.changed(); });
  await selectHall(page);
  const row = commands(page).locator('.cannon-commands');
  await expect(row.getByRole('button')).toHaveCount(5);
  const boxes = await row.getByRole('button').evaluateAll(buttons => buttons.map(button => {
    const rect = button.getBoundingClientRect();
    return { action: button.dataset.action!.split(':')[0], cx: rect.x + rect.width / 2, bottom: rect.bottom };
  }));
  expect(boxes.map(b => b.action)).toEqual(['info', 'upgrade', 'magic-items', 'scenery', 'progression']);
  for (const [i, cx] of [383, 492, 600, 709, 817].entries()) {
    expect(Math.abs(boxes[i].cx - cx)).toBeLessThan(1.5);
    expect(Math.abs(boxes[i].bottom - 614)).toBeLessThan(1.5);
  }
  await expect(row.locator('.cannon-price.short')).toContainText(/4\s000/);
  await row.getByRole('button', { name: 'Info', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  const upgrade = row.getByRole('button', { name: 'Upgrade Town Hall, 4,000 gold' });
  await upgrade.click();
  const confirm = page.getByRole('button', { name: 'Upgrade Town Hall for 4,000 gold' });
  await confirm.click();
  await expect(page.locator('.shortfall-body')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(confirm).toBeFocused();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => [window.__game.model.state.gold, !!window.__game.model.townhall!.upgradeEnd])).toEqual([2400, false]);
  for (const [name, title] of [['Magic Items', 'Magic Items'], ["Chief's Journey", "Chief's Journey"]]) {
    const button = row.getByRole('button', { name, exact: true });
    await button.click();
    await expect(page.getByRole('dialog', { name: title, exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  }
});

test('scenery preview, Town Hall unlocks and saved terrain follow the village across a raid', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const requested = new Set<string>();
  page.on('request', request => requested.add(new URL(request.url()).pathname));
  await village(page);
  expect([...requested].some(url => url.endsWith('/home-jungle.webp') || url.endsWith('/home-magic.webp'))).toBe(false);
  await selectHall(page);
  const scenery = commands(page).getByRole('button', { name: 'Change Scenery' });
  await scenery.click();
  const picker = page.getByRole('dialog', { name: 'Sceneries', exact: true });
  await picker.getByRole('button', { name: 'Jungle Scenery, Town Hall 14' }).click();
  await expect(picker.getByRole('button', { name: 'Requires Town Hall 14' })).toBeDisabled();
  await picker.getByRole('button', { name: 'Preview Jungle Scenery' }).click();
  await expect.poll(() => terrain(page)).toBe('home-scenery-jungle');
  await expect.poll(() => page.evaluate(() => window.__game.audio.tracks.current)).toContain('regular_jungle');
  expect(await page.evaluate(() => window.__game.model.activeHomeScenery.id)).toBe('classic');
  await page.getByRole('button', { name: 'Back to Sceneries' }).click();
  await expect.poll(() => terrain(page)).toBe('terrain');
  await page.keyboard.press('Escape');
  await expect(scenery).toBeFocused();
  await page.evaluate(() => { const m = window.__game.model; m.townhall!.level = 15; m.changed(); });
  await scenery.click();
  await picker.getByRole('button', { name: 'Magic Scenery', exact: true }).click();
  await picker.getByRole('button', { name: 'Select', exact: true }).click();
  await expect(picker).toBeHidden();
  await expect.poll(() => terrain(page)).toBe('home-scenery-magic');
  await page.evaluate(async () => {
    const { saveGame } = await import('/src/game/save.ts');
    await saveGame(window.__game.model.state);
  });
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await expect.poll(() => page.evaluate(() => window.__game?.model.activeHomeScenery.id)).toBe('magic');
  await expect.poll(() => terrain(page), { timeout: 20000 }).toBe('home-scenery-magic');
  await page.evaluate(() => { window.__game.model.startBattle(0); window.__game.scene.sync(); });
  await expect.poll(() => terrain(page)).toBe('battle-terrain');
  await expect.poll(() => page.evaluate(() => window.__game.audio.tracks.current)).not.toContain('magical_scenery');
  await page.evaluate(() => { window.__game.model.returnHome(); window.__game.scene.sync(); });
  await expect.poll(() => terrain(page)).toBe('home-scenery-magic');
});

test("Chief's Journey opens at the live Town Hall and follows arrows, tier taps and horizontal scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await village(page);
  await selectHall(page);
  const launcher = commands(page).getByRole('button', { name: "Chief's Journey" });
  await launcher.click();
  const dialog = page.getByRole('dialog', { name: "Chief's Journey" });
  const road = dialog.getByRole('region', { name: 'Town Hall unlocks' });
  const mark = (level: number) => dialog.locator(`[data-cj-level="${level}"]`);
  await expect(mark(2)).toHaveAttribute('aria-current', 'step');
  const early = road.locator('[data-level="2"]');
  await expect(early.getByRole('heading').first()).toBeInViewport();
  await expect(early.getByRole('heading')).toHaveText(['Town Hall 2', 'Archer', 'Giant', 'Goblin', 'Wall', 'Archer Tower']);
  await expect(early).toContainText('Time to learn the fundamentals!');
  await dialog.getByRole('button', { name: 'Next Town Hall' }).click();
  await expect(mark(3)).toHaveAttribute('aria-current', 'step');
  await expect(road.locator('[data-level="3"] .cj-lock').first()).toBeInViewport();
  await mark(18).click();
  await expect(dialog.getByRole('button', { name: 'Next Town Hall' })).toBeDisabled();
  await expect(road.locator('[data-level="18"] h3').first()).toBeInViewport();
  await road.focus();
  await page.keyboard.press('Home');
  await expect(dialog.getByRole('button', { name: 'Previous Town Hall' })).toBeDisabled();
  await road.evaluate(node => {
    node.scrollLeft = node.querySelector<HTMLElement>('[data-level="9"]')!.offsetLeft + 32;
  });
  await expect(mark(9)).toHaveAttribute('aria-current', 'step');
  await expect(dialog.locator('.cj-level')).toHaveText('Town Hall 9');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(road.locator('[data-level="9"] h3').first()).toBeInViewport();
  await expect(mark(9)).toHaveAttribute('aria-current', 'step');
  await dialog.getByRole('button', { name: "Close Chief's Journey" }).click();
  await expect(launcher).toBeFocused();
  await launcher.click();
  await expect(mark(2)).toHaveAttribute('aria-current', 'step');
});

test('a Town Hall upgrade above the village capacity leads to Gold Storage', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await village(page);
  await page.evaluate(() => { const m = window.__game.model; m.townhall!.level = 3; m.state.gold = 0; m.changed(); });
  await selectHall(page);
  await commands(page).getByRole('button', { name: /Upgrade Town Hall/ }).click();
  const review = page.getByRole('dialog', { name: /Upgrade to level 4/i });
  await expect(review.getByRole('button', { name: /Upgrade Town Hall for/ })).toBeDisabled();
  await expect(review.locator('#hall-requirement')).toContainText('Increase Gold Storage');
  await review.getByRole('button', { name: 'Show Gold Storage' }).click();
  await expect(page.getByRole('region', { name: 'Selected Gold Storage' })).toBeVisible();
});

test('Town Hall weapon review quotes its own tier and returns from a declined gold offer', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await village(page);
  await stockWeaponVillage(page, 10_000_000, 9_999_000);
  await selectHall(page);
  const weapon = commands(page).locator('[data-action^="th-weapon:"]');
  const dialog = page.getByRole('dialog');
  await weapon.click();
  await expect(dialog).toHaveAccessibleName('Upgrade to level 2?');
  await expect(dialog).toContainText('40 damage per second (+5)');
  await expect(dialog.locator('.hall-timer b')).toHaveText('6d');
  await expect.poll(() => dialog.getByRole('img', { name: 'Inferno Artillery level 2' }).evaluate((im: HTMLImageElement) => im.naturalWidth)).toBeGreaterThan(0);
  const snapshot = () => page.evaluate(() => {
    const m = window.__game.model, th = m.townhall!;
    return [m.state.gold, m.state.gems, th.weaponLevel ?? 1, th.level, m.busy, !!th.upgradeEnd];
  });
  const before = await snapshot();
  await page.keyboard.press('Escape');
  await expect(weapon).toBeFocused();
  expect(await snapshot()).toEqual(before);
  await weapon.click();
  const confirm = dialog.getByRole('button', { name: 'Upgrade Inferno Artillery to level 2 for 10,000,000 gold' });
  await confirm.click();
  await expect(page.locator('.shortfall-body')).toContainText(/1,000/);
  await page.keyboard.press('Escape');
  await expect(confirm).toBeFocused();
  expect(await snapshot()).toEqual(before);
  await confirm.click();
  const gems = await page.evaluate(() => window.__game.model.shortfallOffer!.gems);
  await page.locator('[data-action="shortfall-buy"]').click();
  await expect(dialog).toHaveCount(0);
  expect(await snapshot()).toEqual([0, Number(before[1]) - gems, 1, 17, 1, true]);
  await expect(commands(page).getByRole('button', { name: 'Finish Inferno Artillery now with gems' })).toBeFocused();
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await selectHall(page);
  await commands(page).locator('[data-action^="producer-cancel:"]').click();
  await expect(dialog).toContainText('Inferno Artillery');
  await expect(dialog).toContainText('50%');
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(await snapshot()).toEqual([0, Number(before[1]) - gems, 1, 17, 1, true]);
  await commands(page).locator('[data-action^="producer-cancel:"]').click();
  await dialog.getByRole('button', { name: 'Okay', exact: true }).click();
  expect(await snapshot()).toEqual([5_000_000, Number(before[1]) - gems, 1, 17, 0, false]);
});

test('Town Hall weapon tiers use the next portrait, respect builders and disappear at maximum level', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await village(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 17;
    m.state.gold = 0;
    m.changed();
  });
  await selectHall(page);
  const weapon = commands(page).locator('[data-action^="th-weapon:"]');
  const dialog = page.getByRole('dialog');
  await weapon.click();
  await expect(dialog).toContainText('Increase your Gold Storage capacity first.');
  await expect(dialog.locator('.opening-cost-button')).toBeDisabled();
  await dialog.getByRole('button', { name: 'Show Gold Storage' }).click();
  await expect(page.locator('.building-context')).toContainText('Gold Storage');
  await stockWeaponVillage(page, 18_000_000, 18_000_000);
  await selectHall(page);
  for (const tier of [2, 3, 4]) {
    await page.evaluate(tier => {
      const m = window.__game.model;
      m.townhall!.weaponLevel = tier;
      m.changed();
    }, tier);
    await weapon.click();
    await expect(dialog).toHaveAccessibleName(`Upgrade to level ${tier + 1}?`);
    await expect(dialog).toContainText(`${35 + tier * 5} damage per second (+5)`);
    await expect(dialog.getByRole('img', { name: `Inferno Artillery level ${tier + 1}` })).toBeInViewport();
    if (tier !== 4) await page.keyboard.press('Escape');
  }
  await page.evaluate(() => {
    const m = window.__game.model;
    for (const b of m.buildings.filter(b => b.kind === 'builder')) b.upgradeEnd = m.clock + 60_000;
    m.changed();
  });
  await expect(dialog).toContainText('All builders are busy.');
  await expect(dialog.locator('.opening-cost-button')).toBeDisabled();
  await page.evaluate(() => {
    const m = window.__game.model;
    for (const b of m.buildings.filter(b => b.kind === 'builder')) delete b.upgradeEnd;
    m.changed();
  });
  await dialog.locator('.opening-cost-button').click();
  await expect(dialog).toHaveCount(0);
  await page.evaluate(() => { const m = window.__game.model; m.tick(m.townhall!.upgradeEnd! + 1); });
  expect(await page.evaluate(() => [window.__game.model.townhall!.level, window.__game.model.townhall!.weaponLevel])).toEqual([17, 5]);
  await expect(weapon).toHaveCount(0);
});

test('the weapon Hammer has a separate review and survives a cancelled tap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await village(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 17;
    m.state.gold = 0;
    m.addMagicItem('hammer-of-building');
    m.changed();
  });
  await selectHall(page);
  const hammer = commands(page).getByRole('button', { name: 'Upgrade Inferno Artillery with a Hammer of Building' });
  const paid = commands(page).locator('[data-action^="th-weapon:"]');
  await expect(paid).toBeInViewport();
  await expect(hammer).toBeInViewport();
  await hammer.click();
  const dialog = page.getByRole('dialog', { name: 'Upgrade now!' });
  await expect(dialog).toContainText('Use Hammer of Building to instantly upgrade Inferno Artillery (Level 2)?');
  const header = await dialog.getByRole('heading').boundingBox();
  const prompt = await dialog.locator('p').boundingBox();
  const use = dialog.getByRole('button', { name: 'Use one Hammer of Building for Inferno Artillery level 2' });
  const action = await use.boundingBox();
  expect(prompt!.y).toBeGreaterThan(header!.y + header!.height);
  expect(prompt!.y + prompt!.height).toBeLessThan(action!.y);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(hammer).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.magicItemCount('hammer-of-building'))).toBe(1);
  await hammer.click();
  await use.click();
  await expect(hammer).toHaveCount(0);
  await expect(paid).toBeFocused();
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await page.evaluate(() => {
    const m = window.__game.model;
    return [m.townhall!.level, m.townhall!.weaponLevel, m.magicItemCount('hammer-of-building'), m.state.gold, m.busy];
  })).toEqual([17, 2, 0, 0, 0]);
});

async function guardianVillage(page: Page, elixir?: number) {
  await village(page);
  const valid = await page.evaluate(async balance => {
    const { model: m } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { validateSave } = await import('/src/game/save.ts');
    m.townhall!.level = 18;
    if (balance !== undefined) {
      m.buildings.find(b => b.kind === 'elixirstorage')!.level = 18;
      for (let x = 4; x < 36 && m.resourceCap('elixir') < 18_000_000; x++) {
        for (let y = 4; y < 36 && m.resourceCap('elixir') < 18_000_000; y++) {
          if (m.canPlace('elixirstorage', x, y)) m.state.buildings.push(makeBuilding(m.state.nextId++, 'elixirstorage', x, y, 18));
        }
      }
      m.state.elixir = balance;
    }
    m.changed();
    return validateSave(m.state);
  }, elixir);
  expect(valid).toBe(true);
  await selectHall(page);
  await commands(page).getByRole('button', { name: 'Guardians' }).click();
}

test('Guardian cards upgrade an off-duty defender and keep the selected Guardian after a reload', async ({ page }) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await guardianVillage(page, 18_000_000);
  const menu = page.getByRole('dialog', { name: 'Guardians', exact: true });
  await expect(menu.getByRole('article')).toHaveCount(3);
  await expect(menu.locator('[data-guardian="longshot"]')).toHaveAttribute('aria-current', 'true');
  const upgrade = menu.getByRole('button', { name: 'Upgrade Smasher to level 2' });
  await upgrade.click();
  const review = page.getByRole('dialog', { name: 'Upgrade to level 2?' });
  await expect(review).toContainText('7d');
  await page.keyboard.press('Escape');
  await expect(upgrade).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.state.elixir)).toBe(18_000_000);
  await upgrade.click();
  await review.getByRole('button', { name: 'Upgrade Smasher for 18,000,000 elixir' }).click();
  await expect(menu.locator('[data-guardian="smasher"]')).toContainText('Busy!');
  await menu.getByRole('button', { name: 'Select Logger' }).click();
  await expect(menu.locator('.gd-banner')).toContainText('Loves lobbing logs');
  await menu.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(commands(page).getByRole('button', { name: 'Guardians' })).toBeFocused();
  await expect.poll(() => page.evaluate(() =>
    window.__game.scene.children.list.find(node => node.visible && node.getData('guardian') === 'logger')?.texture?.key
  ), {timeout:30000}).toBe('guardian-roof');
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await selectHall(page);
  await commands(page).getByRole('button', { name: 'Guardians' }).click();
  await expect(menu.locator('[data-guardian="logger"]')).toHaveAttribute('aria-current','true');
  const cancel = menu.getByRole('button', { name: 'Cancel Smasher upgrade' });
  await cancel.click();
  await page.getByRole('dialog', { name: 'Stop upgrade?' }).getByRole('button', { name:'Cancel', exact:true }).click();
  await expect(cancel).toBeFocused();
  await cancel.click();
  await page.getByRole('button', { name: 'Okay', exact: true }).click();
  expect(await page.evaluate(() => { const m = window.__game.model; return [m.state.elixir, m.busy, m.townhall!.guardian]; })).toEqual([9_000_000, 0, 'logger']);
});

test('Guardian selector supports a narrow phone, individual Info, help and maximum levels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await guardianVillage(page);
  const menu = page.getByRole('dialog', {name:'Guardians', exact: true});
  const logger = menu.locator('[data-guardian="logger"]');
  await logger.scrollIntoViewIfNeeded();
  const info = logger.getByRole('button', { name: 'Info about Logger' });
  await info.click();
  const sheet = page.getByRole('dialog', { name: 'Logger (Level 1)' });
  const stats = sheet.locator('.gd-stat-grid');
  await expect(stats.locator('dt')).toHaveText(['Hitpoints:', 'Damage per second:', 'Pushback tile range:',
    'Post-hit tile range:', 'Range:', 'Damage type:', 'Targets:', 'Movement speed:']);
  await expect(stats.locator('dd')).toHaveText(['8 000', '230', '1.5', '5', '7 Tiles', 'Area Splash', 'Ground & Air', '8']);
  await expect(stats).toBeInViewport({ ratio: .99 });
  await page.keyboard.press('Escape');
  await expect(info).toBeFocused();
  await expect(info).toBeInViewport();
  await menu.getByRole('button', {name:'Select Logger'}).click();
  await page.setViewportSize({width: 568,height: 320});
  for (const k of ['longshot','smasher','logger']) await expect(menu.locator(`[data-guardian="${k}"]`)).toBeInViewport({ratio:.95});
  await menu.getByRole('button', {name:'About Guardians'}).click();
  await expect(page.getByRole('dialog', {name:'About Guardians'})).toContainText('switch between them anytime');
  await page.getByRole('button', {name:'Continue',exact:true}).click();
  await expect(menu.getByRole('button', {name:'About Guardians'})).toBeFocused();
  await page.evaluate(() => { const m=window.__game.model; m.state.guardians={logger:{level:5}}; m.townhall!.guardianLevel=5; m.changed(); });
  await expect(logger).toContainText('Max Level');
  await expect(logger.getByRole('button',{name:/Upgrade Logger/})).toHaveCount(0);
  await info.click();
  const maxStats = page.getByRole('dialog', { name: 'Logger (Level 5)' }).locator('.gd-stat-grid');
  await expect(maxStats.locator('dd')).toHaveText(['12 000', '350', '1.5', '6', '7 Tiles', 'Area Splash', 'Ground & Air', '8']);
  await expect(maxStats).toBeInViewport({ ratio: .99 });
  await page.getByRole('button', {name:'Close', exact:true}).click();
  await expect(info).toBeFocused();
  for (const [name, speed] of [['Longshot', '12'], ['Smasher', '20']]) {
    await menu.getByRole('button', {name:'Info about ' + name}).click();
    const cells = page.getByRole('dialog', {name: name + ' (Level 1)'}).locator('.gd-stat');
    await expect(cells).toHaveCount(6);
    await expect(cells.last().locator('dd')).toHaveText(speed);
    await page.keyboard.press('Escape');
  }
});

test('Guardian elixir shortfall returns to the same card review and commits one job', async ({ page }) => {
  await page.setViewportSize({width: 844,height:390});
  await guardianVillage(page,17_999_000);
  const menu = page.getByRole('dialog',{name:'Guardians',exact:true});
  await menu.getByRole('button',{name:'Upgrade Longshot to level 2'}).click();
  const pay = page.getByRole('button',{name:'Upgrade Longshot for 18,000,000 elixir'});
  await pay.click();
  await expect(page.locator('.shortfall-body')).toContainText('1,000');
  await page.keyboard.press('Escape');
  await expect(pay).toBeFocused();
  const gems = await page.evaluate(() => window.__game.model.state.gems);
  await pay.click();
  const price = await page.evaluate(() => window.__game.model.shortfallOffer!.gems);
  await page.locator('[data-action="shortfall-buy"]').click();
  await expect(menu.locator('.gd-banner')).toContainText('Cannot defend!');
  expect(await page.evaluate(() => {const m=window.__game.model; return [m.busy,m.state.elixir,m.state.gems];})).toEqual([1,0,gems-price]);
  await menu.getByRole('button',{name:'Select Smasher'}).click();
  await expect(menu.locator('.gd-banner')).toContainText('Smashing speaks louder than words');
});


test('Guardian card entrances settle into their loops and survive a selection', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await guardianVillage(page);
  const menu = page.getByRole('dialog', { name: 'Guardians', exact: true });
  const pose = menu.locator('[data-guardian="logger"] .gd-model img');
  await expect(pose).toHaveAttribute('data-entrance-ms', '2800');
  await expect(pose).toHaveAttribute('src', /logger-loop\.webp$/, { timeout: 20000 });
  const playing = await pose.elementHandle();
  await menu.getByRole('button', { name: 'Select Logger' }).click();
  await expect(menu.locator('[data-guardian="logger"]')).toHaveAttribute('aria-current', 'true');
  expect(await pose.evaluate((img, original) => img === original, playing)).toBe(true);
  await page.evaluate(() => { const m = window.__game.model; m.state.settings.reducedMotion = true; m.changed(); });
  await expect(pose).toHaveAttribute('src', /\/logger\.webp$/);
});

function guardianRoofPoints(page: Page) {
  return page.evaluate(() => {
    const { scene } = window.__game;
    const actor = scene.children.list.find(node => node.visible && node.texture?.key === 'guardian-roof');
    const camera = scene.cameras.main;
    camera.preRender();
    // The center of the torso is opaque through every idle. The pixel below the feet is clear.
    const project = (frameY: number) => {
      const world = actor.getWorldTransformMatrix().transformPoint(73 - actor.displayOriginX, frameY - actor.displayOriginY);
      const point = camera.matrixCombined.transformPoint(world.x, world.y);
      return { x: scene.scale.canvasBounds.left + point.x / scene.scale.displayScale.x,
        y: scene.scale.canvasBounds.top + point.y / scene.scale.displayScale.y };
    };
    return { body: project(70), stone: project(119) };
  });
}

test('tapping a Guardian body shows its ground patrol and tapping the stone roof selects the Hall', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await guardianVillage(page);
  const menu = page.getByRole('dialog', { name: 'Guardians', exact: true });
  for (const kind of ['longshot', 'smasher', 'logger'] as const) {
    if (kind !== 'longshot') {
      await commands(page).getByRole('button', { name: 'Guardians' }).click();
      await menu.getByRole('button', { name: 'Select ' + (kind === 'smasher' ? 'Smasher' : 'Logger') }).click();
    }
    await menu.getByRole('button', { name: 'Close', exact: true }).click();
    await page.waitForFunction(k => window.__game.scene.children.list.some(
      node => node.visible && node.getData('guardian') === k), kind);
    const points = await guardianRoofPoints(page);
    await page.mouse.click(points.body.x, points.body.y);
    await expect.poll(() => page.evaluate(() => window.__game.model.guardianPatrol)).toBe(kind);
    await expect(commands(page)).toHaveCount(0);
    await page.waitForFunction(() => window.__game.scene.children.list.some(
      node => node.visible && node.texture?.key === 'home-defense-range'));
    const ring = await page.evaluate(() => {
      const { scene, model } = window.__game;
      const rim = scene.children.list.find(node => node.visible && node.texture?.key === 'home-defense-range');
      const hall = model.townhall!, center = scene.screenFor(hall.x + 2, hall.y + 2);
      const p = scene.cameras.main.matrixCombined.transformPoint(rim.x, rim.y);
      return { width: rim.displayWidth, height: rim.displayHeight,
        offsetX: scene.scale.canvasBounds.left + p.x / scene.scale.displayScale.x - center.x,
        offsetY: scene.scale.canvasBounds.top + p.y / scene.scale.displayScale.y - center.y };
    });
    expect(ring.width).toBeCloseTo(3.5 * 64 * Math.SQRT2, 3);
    expect(ring.height).toBeCloseTo(3.5 * 48 * Math.SQRT2, 3);
    expect(ring.offsetX).toBeCloseTo(0, 3);
    expect(ring.offsetY).toBeCloseTo(0, 3);
    await page.mouse.click(points.stone.x, points.stone.y);
    await expect(commands(page)).toBeVisible();
    expect(await page.evaluate(() => window.__game.model.guardianPatrol)).toBeNull();
  }
});


test.describe('Home Guardian touch inspection', () => {
  test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });

  test('a phone tap inspects the roof and never carries the patrol into a reloaded village', async ({ page }) => {
    await guardianVillage(page);
    await page.getByRole('dialog', { name: 'Guardians', exact: true }).getByRole('button', { name: 'Close', exact: true }).tap();
    await page.waitForFunction(() => window.__game.scene.children.list.some(
      node => node.visible && node.getData('guardian') === 'longshot'));
    const { body, stone } = await guardianRoofPoints(page);
    await page.touchscreen.tap(body.x, body.y);
    await expect.poll(() => page.evaluate(() => window.__game.model.guardianPatrol)).toBe('longshot');
    await page.keyboard.press('Escape');
    await expect.poll(() => page.evaluate(() => window.__game.model.guardianPatrol)).toBeNull();
    await page.touchscreen.tap(body.x, body.y);
    await page.touchscreen.tap(stone.x, stone.y);
    await expect(commands(page)).toBeVisible();
    await page.touchscreen.tap(body.x, body.y);
    await expect.poll(() => page.evaluate(() => window.__game.model.guardianPatrol)).toBe('longshot');
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    expect(await page.evaluate(() => window.__game.model.guardianPatrol)).toBeNull();
    await expect(commands(page)).toHaveCount(0);
  });
});

test('a working Home Hall keeps its green meter above the roof and clears the selection on a grass tap', async ({ page }) => {
  await page.setViewportSize({ width: 1142, height: 644 });
  await village(page);
  await page.evaluate(() => {
    const { model } = window.__game, hall = model.townhall!;
    hall.level = 3;
    hall.upgradeStart = model.clock - 37 * 60000;
    hall.upgradeEnd = model.clock + 143 * 60000;
    model.state.settings.reducedMotion = true;
    model.changed();
  });
  await selectHall(page);
  const field = () => page.evaluate(() => {
    const { scene, model } = window.__game, id = model.townhall!.id;
    const nodes = scene.children.list.filter(o => o.visible);
    const meter = nodes.find(o => o.texture?.key === 'producer-job-progress');
    const title = nodes.find(o => o.text === 'Town Hall'), level = nodes.find(o => o.text === 'Level 3');
    const timer = nodes.find(o => o.text?.match?.(/^2h 2[23]m$/));
    const arrows = nodes.filter(o => /^place-(up|down)_(left|right)$/.test(o.texture?.key));
    const hall = nodes.filter(o => o.getData?.('nativeVillage') === id);
    return {
      selected: model.selected === id,
      meterWidth: Math.round(meter?.displayWidth ?? 0),
      stacked: !!(title && level && timer && meter && title.y < level.y && level.y < timer.y && timer.y < meter.y),
      arrows: arrows.length, fieldDepth: arrows.every(o => o.depth === o.y),
      brightest: Math.max(...hall.map(o => o.tint & 255)),
    };
  });
  await expect.poll(field).toEqual({
    selected: true, meterWidth: 123, stacked: true, arrows: 4, fieldDepth: true, brightest: 191,
  });
  await page.mouse.click(218, 319);
  await expect(commands(page)).toHaveCount(0);
  await expect.poll(field).toEqual({
    selected: false, meterWidth: 123, stacked: false, arrows: 0, fieldDepth: true, brightest: 255,
  });
});

test('the Home camera can reach the recorded Hall 8 close-up and its roof receives the tap', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await village(page);
  const center = await page.evaluate(() => {
    const { model, scene } = window.__game, hall = model.townhall!;
    hall.level = 8;
    model.state.settings.fullMotion = true;
    model.state.settings.reducedMotion = false;
    model.changed();
    return scene.screenFor(hall.x + 2, hall.y + 2);
  });
  await page.mouse.move(center.x, center.y);
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -550);
  await expect.poll(() => page.evaluate(() => window.__game.scene.viewZoom * 64)).toBeGreaterThanOrEqual(136);
  await page.mouse.click(center.x, center.y - 185);
  await expect(commands(page)).toBeVisible();
  const range = await page.evaluate(async () => {
    const { scene, model } = window.__game, id = model.townhall!.id;
    const end = performance.now() + 1800, samples: number[] = [];
    while (performance.now() < end) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const hall = scene.children.list.filter(o => o.visible && o.getData?.('nativeVillage') === id);
      samples.push(Math.max(...hall.map(o => o.tint & 255)));
    }
    return [Math.min(...samples), Math.max(...samples)];
  });
  expect(range[0]).toBeLessThan(170);
  expect(range[1]).toBeGreaterThan(213);
});
