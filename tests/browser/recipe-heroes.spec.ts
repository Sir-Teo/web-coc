import { test, expect, type Page } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 903, height: 498 } });
async function openRecipe(page: Page, pets: boolean) {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async pets => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    const m = window.__game.model;
    m.state.obstacles = [];
    m.state.buildings = [
      makeBuilding(1, 'townhall', 20, 20, 14), makeBuilding(2, 'herohall', 4, 4, 7),
      makeBuilding(3, 'builder', 30, 30), makeBuilding(4, 'blacksmith', 8, 4, 6),
      makeBuilding(5, 'camp', 12, 12, 5), makeBuilding(6, 'barracks', 16, 12, 10),
    ];
    if (pets) m.state.buildings.push(makeBuilding(7, 'pethouse', 16, 4, 4));
    m.state.nextId = 10;
    m.state.army = { ...emptyArmy(), swordsman: 5 };
    m.state.spells = emptySpells();
    m.state.king = { level: 10 };
    m.state.heroes = { queen: { level: 5 }, warden: { level: 4 } };
    if (pets) m.state.pets = { levels: { unicorn: 1, lassi: 1 }, assigned: { queen: 'unicorn' } };
    m.state.heroLineup = ['king', 'queen', 'warden'];
    m.saveArmyPreset(0, 'Raid lineup');
    m.changed();
  }, pets);
  await page.locator('.train-add').tap();
  await page.getByRole('button', { name: 'Saved Recipes' }).tap();
  return page.locator('[data-preset-slot="0"]');
}

test('a recipe hero, pet and equipment survive Save and enter Payback only after Use', async ({ page }) => {
  const row = await openRecipe(page, true);
  const live = () => page.evaluate(() => JSON.stringify(window.__game.model.heroSetups()));
  const initial = await live();
  const edit = row.getByRole('button', { name: 'Edit', exact: true });
  const editor = page.getByRole('dialog', { name: 'Editing recipe Raid lineup' });
  const picker = editor.locator('.loadout-picker');
  const field = (part: string) => picker.locator(`[data-action="draft-hero-field:${part}"]`);
  const choose = (value: string) => picker.locator(`[data-action="draft-hero-choose:${value}"]`).tap();
  for (const save of [false, true]) {
    await edit.tap();
    const queen = editor.getByRole('button', { name: 'Change Archer Queen' });
    await editor.getByRole('button', { name: 'Change Barbarian King' }).tap();
    await expect(picker.getByRole('heading')).toBeFocused();
    await expect(picker.locator('.loadout-slot')).toHaveCount(4);
    await expect(picker.getByRole('heading')).toHaveText('Select Hero');
    await choose('queen');
    await expect(field('hero')).toHaveAccessibleName('Hero, Archer Queen');
    await field('pet').tap();
    await expect(picker.getByRole('heading')).toHaveText('Select Pet');
    const strip = picker.locator('.loadout-choices');
    const offset = () => strip.evaluate(el => el.scrollLeft);
    const initialOffset = await offset();
    await picker.getByRole('button', { name: 'More choices' }).tap();
    await expect.poll(offset).toBeGreaterThan(initialOffset);
    const previous = picker.locator('.loadout-arrow.previous');
    for (let left = await offset(); left > 1; left = await offset()) {
      await previous.tap();
      await expect.poll(offset).toBeLessThan(left);
    }
    await expect(previous).toBeDisabled();
    await choose('lassi');
    await field('gear1').tap();
    await choose('invisibility-vial');
    const cover = editor.locator('.army-picker-cover');
    await cover.tap({ position: { x: (await cover.boundingBox())!.width - 3, y: 3 } });
    await expect(queen).toBeFocused();
    await editor.getByRole('button', { name: 'Change Grand Warden' }).tap();
    await choose('none');
    await expect(picker).toHaveCount(0);
    await editor.getByRole('button', { name: save ? 'Save' : 'Back to Saved Recipes', exact: true }).tap();
    expect(await live()).toBe(initial);
    const snapshot = await page.evaluate(() => window.__game.model.state.armyPresets![0]!.heroes!);
    expect(snapshot.map(h => h.kind)).toEqual(save ? ['queen','king'] : ['king','queen','warden']);
  }
  await page.reload();
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('.train-add').tap();
  await page.getByRole('button', { name: 'Saved Recipes' }).tap();
  await expect(row.locator('.recipe-hero')).toHaveCount(2);
  await row.getByRole('button', { name: 'Use', exact: true }).tap();
  await page.getByRole('button', { name: 'My Army' }).tap();
  await page.getByRole('button', { name: 'Battle', exact: true }).tap();
  await page.getByRole('button', { name: 'Single Player', exact: true }).tap();
  await page.locator('[data-action="attack:0"]').tap();
  await expect(page.locator('.battle-enemy h2')).toHaveText('Payback');
  const raid = await page.evaluate(() => window.__game.model.battle!.nativeHeroes!);
  expect(raid.map(h => h.kind)).toEqual(['queen','king']);
  expect(raid[0]).toMatchObject({ items: [{ slug: 'invisibility-vial' }, { slug: 'archer-puppet' }], pet: { kind: 'lassi' } });
  await expect(page.locator('.cloud-veil')).toBeHidden();
  await page.locator('[data-action="hero-select:queen"]').tap();
  for (const [x,y] of [[.34,.52],[.31,.48],[.25,.51],[.41,.58],[.64,.65],[.54,.64],[.27,.72]]) {
    await page.touchscreen.tap(903*x,498*y);
    if (await page.evaluate(() => window.__game.model.battleHero('queen')?.deployed)) break;
  }
  expect(await page.evaluate(() => window.__game.model.battleHero('queen')?.deployed)).toBe(true);
  await page.locator('[data-action="hero-select:queen"]').tap();
  await expect.poll(() => page.evaluate(() => window.__game.model.battleHero('queen')?.abilityUsed)).toBe(true);
});

for (const [width,height] of [[568,320],[390,844]]) {
  test(`creating a hero lineup without a Pet House at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openRecipe(page, false);
    const empty = page.locator('[data-preset-slot="1"]');
    await empty.getByRole('button', { name:'Create New' }).tap();
    const add = page.getByRole('button',{ name:'Add hero to recipe' });
    await add.tap();
    const picker = page.locator('.loadout-picker');
    await expect(picker.getByRole('heading')).toBeFocused();
    await expect(picker.locator('.loadout-slot')).toHaveCount(3);
    await expect(picker.locator('[data-action="draft-hero-field:gear1"]')).toBeDisabled();
    const b = (await picker.boundingBox())!;
    const strip = (await picker.locator('.loadout-choices').boundingBox())!;
    expect(Math.abs(b.height - b.width * 258.719 / 388.344)).toBeLessThan(1);
    expect(Math.abs(strip.width - b.width * 369 / 388.344)).toBeLessThan(1);
    expect(Math.abs(strip.height - b.width * 102 / 388.344)).toBeLessThan(1);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.x+b.width).toBeLessThanOrEqual(width+1);
    expect(b.y+b.height).toBeLessThanOrEqual(height+1);
    await picker.getByRole('button', { name:'Archer Queen',exact:true }).tap();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button',{ name:'Change Archer Queen' })).toBeFocused();
    await page.getByRole('button',{ name:'Choose equipment 1 for Archer Queen' }).tap();
    await expect(picker.locator('[data-action="draft-hero-field:gear1"]')).toHaveAttribute('aria-pressed','true');
    await expect(picker.locator('[data-action="draft-hero-choose:giant-gauntlet"]')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name:'Back to Saved Recipes' }).tap();
    await expect(empty.getByRole('button',{ name:'Create New' })).toBeFocused();
  });
}

test('on a portrait phone the hero pet and equipment have separate touch targets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const row = await openRecipe(page, true);
  await row.getByRole('button', { name: 'Edit', exact: true }).tap();
  const queen = page.getByRole('group', { name:'Archer Queen',exact:true });
  const pet = queen.getByRole('button', { name:'Choose pet for Archer Queen' });
  const gear = queen.getByRole('button', { name:'Choose equipment 1 for Archer Queen' });
  const petBox = (await pet.boundingBox())!, gearBox = (await gear.boundingBox())!;
  expect(petBox.y + petBox.height).toBeLessThanOrEqual(gearBox.y);
  await pet.tap();
  await expect(page.locator('.loadout-picker h3')).toHaveText('Select Pet');
  await page.keyboard.press('Escape');
  await gear.tap();
  await expect(page.locator('.loadout-picker h3')).toHaveText('Select Equipment');
});

for (const [width, height] of [[903, 498], [390, 844]]) {
  test(`Info returns to the same hero, pet and equipment choices at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const row = await openRecipe(page, true);
    const original = await page.evaluate(() => JSON.stringify(window.__game.model.state.armyPresets));
    await row.getByRole('button', { name: 'Edit', exact: true }).tap();
    await page.getByRole('button', { name: 'Change Barbarian King' }).tap();
    const picker = page.locator('.loadout-picker'), strip = picker.locator('.loadout-choices');
    const dialog = page.locator('.recipe-choice-detail');
    await picker.getByRole('button', { name: 'Archer Queen', exact: true }).tap();
    for (const [field, name, title, description] of [
      ['hero', 'Archer Queen', 'Archer Queen Level 5', 'powerful X-Bow'],
      ['pet', 'Phoenix', 'Phoenix Level 1', 'Requires Pet House level'],
      ['gear1', 'Invisibility Vial', 'Invisibility Vial Level 1', 'Turns the Queen invisible'],
    ]) {
      await picker.locator(`[data-action="draft-hero-field:${field}"]`).tap();
      const info = picker.getByRole('button', { name: 'About ' + name, exact: true });
      const face = picker.getByRole('button', { name, exact: true });
      await info.evaluate(el => el.scrollIntoView({ block: 'nearest', inline: 'center' }));
      const left = await strip.evaluate(el => el.scrollLeft);
      if (name === 'Phoenix') await expect(face).toBeDisabled();
      await info.tap();
      await expect(dialog.getByRole('heading')).toHaveText(title);
      await expect(dialog.getByRole('button', { name: 'Close dialog' })).toBeFocused();
      await expect(dialog.locator('.ci-tiles')).toBeVisible();
      await dialog.getByRole('button', { name: name + ' details' }).tap();
      await expect(dialog).toContainText(description);
      await page.keyboard.press('ArrowLeft');
      await expect(dialog.getByRole('button', { name: name + ' stats' })).toBeFocused();
      if (field === 'pet') await page.keyboard.press('Escape');
      else await dialog.getByRole('button', { name: 'Close dialog' }).tap();
      await expect(info).toBeFocused();
      await expect(picker.locator(`[data-action="draft-hero-field:${field}"]`)).toHaveAttribute('aria-pressed','true');
      await expect.poll(() => strip.evaluate(el => el.scrollLeft)).toBeCloseTo(left, 0);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Change Archer Queen' })).toBeFocused();
    await page.getByRole('button', { name: 'Back to Saved Recipes' }).tap();
    await expect(row.getByRole('button', { name: 'Edit', exact: true })).toBeFocused();
    expect(await page.evaluate(() => JSON.stringify(window.__game.model.state.armyPresets))).toBe(original);
  });
}

test('My Army and recipe portraits move, and turning on reduced motion restores the still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const motionRequests: string[] = [];
  page.on('request', req => {
    if (/hud-native\/(army|info)-hero-.*-(intro|loop)\.webp/.test(req.url())) motionRequests.push(req.url());
  });
  const saved = await openRecipe(page, true);
  await page.getByRole('button', { name: 'My Army', exact: true }).tap();
  const portrait = page.getByRole('button', { name: /^Edit Archer Queen, level/ }).locator('img.army-hero-portrait');
  await expect(portrait).toHaveAttribute('src', '/assets/hud-native/army-hero-queen.webp');
  expect(motionRequests).toHaveLength(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(portrait).toHaveAttribute('src', /army-hero-queen-loop\.webp/);
  await portrait.evaluate(img => (img as HTMLImageElement).decode());
  const before = await portrait.screenshot();
  await expect.poll(async () => !(await portrait.screenshot()).equals(before)).toBe(true);
  await page.getByRole('button', { name: 'Saved Recipes', exact: true }).tap();
  await saved.getByRole('button', { name: 'Edit', exact: true }).tap();
  const draft = page.getByRole('button', { name: 'Change Archer Queen' }).locator('img');
  await expect(draft).toHaveAttribute('src', /army-hero-queen-loop\.webp/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(draft).toHaveAttribute('src', /army-hero-queen\.webp/);
  expect(motionRequests.some(url => /duke|info-hero/.test(url))).toBe(false);
});

test('the Dragon Duke plays one entrance, preserves it across Info pages and then repeats his menu pose', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const saved = await openRecipe(page, false);
  await saved.getByRole('button', { name: 'Edit', exact: true }).tap();
  await page.getByRole('button', { name: 'Change Archer Queen' }).tap();
  const info = page.getByRole('button', { name: 'About Dragon Duke' });
  await info.evaluate(el => el.scrollIntoView({ block: 'nearest', inline: 'center' }));
  await info.tap();
  const dialog = page.locator('.recipe-choice-detail');
  const picture = dialog.locator('.choice-art img');
  await expect(picture).toHaveAttribute('src', /info-hero-duke-intro\.webp/);
  const original = await picture.elementHandle();
  await dialog.getByRole('button', { name: 'Dragon Duke details' }).tap();
  expect(await picture.evaluate((el, first) => el === first, original)).toBe(true);
  await expect(picture).toHaveAttribute('src', /info-hero-duke-loop\.webp/, { timeout: 20000 });
  await picture.evaluate(el => (el as HTMLImageElement).decode());
  await dialog.getByRole('button', { name: 'Dragon Duke stats' }).tap();
  expect(await picture.evaluate((el, first) => el === first, original)).toBe(true);
  await expect(picture).toHaveAttribute('src', /info-hero-duke-loop\.webp/);
  await dialog.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(info).toBeFocused();
});

test('a missing animated portrait uses the still and its hero card remains operable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let failures = 0;
  await page.route('**/army-hero-queen-loop.webp', async route => { failures++; await route.abort(); });
  const saved = await openRecipe(page, false);
  await saved.getByRole('button', { name: 'Edit', exact: true }).tap();
  const queen = page.getByRole('button', { name: 'Change Archer Queen' });
  await expect.poll(() => failures).toBeGreaterThan(0);
  await expect(queen.locator('img')).toHaveAttribute('src', /army-hero-queen\.webp/);
  await queen.tap();
  await expect(page.getByRole('heading', { name: 'Select Hero' })).toBeVisible();
});
