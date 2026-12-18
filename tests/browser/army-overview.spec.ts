import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { expect, test, type Page } from '@playwright/test';
import { openVillage } from './open-village';
import { useDevelopedVillage } from './developed-village';

test.use({ hasTouch: true, reducedMotion: 'reduce' });

const action = (page: Page, key: string) => page.locator(`#drawer [data-action="${key}"]`);
const overview = (page: Page) => action(page, 'army-overview').tap();

test.beforeEach(async ({ page }) => {
  await openVillage(page, 'tap');
  await useDevelopedVillage(page);
});

test('grouped editing keeps the catalog position and focuses the correct family', async ({
  page,
}) => {
  await page.locator('.train-add').tap();
  const strip = page.locator('.army-strip');
  const left = await strip.evaluate((el) => {
    el.scrollLeft = 174;
    return el.scrollLeft;
  });
  expect(left).toBeGreaterThan(0);
  await overview(page);
  const area = (name: string) => page.locator(`.army-summary [data-area="${name}"]`);
  await expect(area('troops')).toContainText('54/200');
  await expect(area('spells')).toContainText('4/6');
  await expect(area('siege')).toContainText('Town Hall level 12');
  await action(page, 'lineup-troop:swordsman').tap();
  await expect(area('troops')).toContainText('53/200');
  await action(page, 'clear-group:spells').tap();
  await expect(action(page, 'clear-group:spells')).toBeDisabled();
  await expect(area('spells')).toContainText('0/6');
  await expect(area('troops')).toContainText('53/200');
  await page.keyboard.press('Escape');
  await expect(action(page, 'army-overview')).toBeFocused();
  expect(await strip.evaluate((el) => el.scrollLeft)).toEqual(left);
  await page.locator('#army-search').fill('giant');
  await overview(page);
  await action(page, 'army-catalog').tap();
  await expect(page.locator('#army-search')).toHaveValue('giant');
  await overview(page);
  await area('spells').getByRole('button', { name: 'Edit Spells' }).tap();
  await expect(page.locator('#army-family')).toHaveValue('spells');
  await expect(page.locator('#army-search')).toHaveValue('');
  await action(page, 'brew:heal').tap();
  await overview(page);
  await expect(area('spells')).toContainText('2/6');
  await action(page, 'army-presets').tap();
  await page.locator('#preset-tab-training-army').tap();
  await expect(area('spells')).toContainText('2/6');
  await action(page, 'campaign').tap();
  await expect(page.locator('[data-panel="campaign"]')).toBeVisible();
});

test('hero management and practice cargo return to the same grouped army', async ({ page }) => {
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.townhall!.level = 12;
    m.state.buildings.push(
      makeBuilding(m.state.nextId++, 'herohall', 21, 32, 1),
      makeBuilding(m.state.nextId++, 'clancastle', 27, 32, 6),
      makeBuilding(m.state.nextId++, 'workshop', 33, 32, 1),
    );
    m.state.king = { level: 2 };
    m.state.heroLineup = ['king'];
    m.state.army.wallwrecker = 1;
    m.changed();
  });
  await page.locator('.train-add').tap();
  await overview(page);
  for (const [width, height] of [
    [1440, 960],
    [956, 440],
    [844, 390],
    [667, 375],
    [568, 320],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    const ui = page.locator('.army-summary');
    await expect(ui).toBeVisible();
    await expect(ui.locator('.summary-attack')).toBeInViewport({ ratio: 1 });
    const card = action(page, 'lineup-troop:swordsman');
    const [count, level, minus] = await Promise.all(
      ['b', 'small', '.army-chip-minus'].map((selector) => card.locator(selector).boundingBox()),
    );
    expect(count!.y).toBeLessThan(level!.y);
    expect(count!.x).toBeLessThan(minus!.x);
    await page.screenshot({ path: `output/menu-evidence/army-overview/${width}.png` });
    expect(await ui.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    const widths = await ui
      .locator('header, .summary-title, .summary-hero, .summary-actions')
      .evaluateAll((nodes) =>
        nodes.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent),
      );
    expect(widths, `overflow at ${width}`).toEqual([]);
  }
  await action(page, 'heroes:king').tap();
  await expect(page.locator('[data-panel="heroes"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await action(page, 'army-cargo').tap();
  await expect(page.locator('[data-panel="practice-cargo"]')).toBeVisible();
  await page.locator('[data-action="practice-cargo-back"]').tap();
  await expect(action(page, 'army-cargo')).toBeFocused();
  await action(page, 'clear-group:siege').tap();
  await expect(action(page, 'army-cargo')).toHaveCount(0);
  await expect(action(page, 'lineup-troop:swordsman')).toBeVisible();
  await page.locator('[data-area="siege"] .summary-title').tap();
  await expect(page.locator('#army-family')).toHaveValue('siege');
  await action(page, 'train:wallwrecker').tap();
  await overview(page);
  await action(page, 'army-cargo').tap();
  await page.locator('[data-action="practice-cargo-add:giant"]').tap();
  await page.locator('[data-action="practice-cargo-start"]').tap();
  await expect(page.locator('.deploy-tray')).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.battle?.siegeCargo?.troops)).toMatchObject([
    { kind: 'giant', count: 1 },
  ]);
});

test('scout returns to the selected attack with the edited reserves', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openCampaignList(page, 'tap');
  await page.locator('[data-action="campaign-scout:0"]').tap();
  const scout = page.locator('.campaign-scout');
  await scout.getByRole('button', { name: 'Manage army' }).tap();
  await overview(page);
  await action(page, 'lineup-troop:swordsman').tap();
  await action(page, 'clear-group:spells').tap();
  await action(page, 'back-to-scout').tap();
  await scout.getByRole('button', { name: 'Attack', exact: true }).tap();
  await expect(page.locator('.deploy-tray')).toBeVisible();
  expect(
    await page.evaluate(() => {
      const b = window.__game.model.battle!;
      return [b.index, b.remaining.swordsman, b.spells.rage, b.spells.heal];
    }),
  ).toEqual([0, 11, 0, 0]);
});

test('four hero loadouts keep the pet, equipment, levels and upgrade state visible', async ({
  page,
}, info) => {
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.townhall!.level = 15;
    for (const [kind, x, level] of [
      ['herohall', 21, 9],
      ['pethouse', 27, 4],
      ['blacksmith', 33, 5],
    ] as const)
      m.state.buildings.push(makeBuilding(m.state.nextId++, kind, x, 32, level));
    m.tick(m.clock);
    if (!m.setHeroLineup(['king', 'queen', 'warden', 'prince']) || !m.assignPet('king', 'lassi'))
      throw Error('Hero setup');
    m.heroProgress('king')!.level = 95;
    m.heroProgress('queen')!.upgradeStart = m.clock;
    m.heroProgress('queen')!.upgradeEnd = m.clock + 3600000;
    m.changed();
  });
  await page.locator('.train-add').tap();
  await overview(page);
  await expect(page.locator('#toast.show')).toHaveCount(0);
  const lane = page.locator('[data-area="heroes"] .summary-lane');
  const king = action(page, 'heroes:king');
  await expect(lane.locator('.summary-hero')).toHaveCount(4);
  await expect(king.locator('.summary-portrait > img')).toHaveAttribute(
    'src',
    /hero-barbarian-king.png$/,
  );
  await expect(king.locator('.summary-portrait b')).toHaveText('95');
  await expect(king.locator('.summary-pet img')).toBeVisible();
  await expect(king.locator('.summary-gear')).toHaveCount(2);
  await expect(action(page, 'heroes:queen')).toHaveClass(/upgrading/);
  await expect(action(page, 'heroes:queen').locator('.summary-gear')).toHaveCount(2);
  await lane
    .locator('img')
    .evaluateAll((nodes) => Promise.all(nodes.map((img) => (img as HTMLImageElement).decode())));
  for (const [width, height] of [
    [568, 320],
    [844, 390],
    [320, 568],
    [390, 844],
    [1024, 640],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(action(page, 'heroes:queen').locator('small')).toBeVisible();
    await page.screenshot({ path: info.outputPath(`loadout-${width}.png`) });
    const problems = await lane.evaluate((el) => {
      const issues: string[] = [];
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
        issues.push('lane overflow');
      for (const card of el.querySelectorAll('.summary-hero')) {
        const button = card.getBoundingClientRect();
        const face = card.querySelector('.summary-portrait')!.getBoundingClientRect();
        if (button.height < 44 || Math.abs(face.width / face.height - 0.75) > 0.005)
          issues.push('frame');
        const status = card.querySelector('small');
        if (status && status.scrollWidth > status.clientWidth + 1) issues.push('status');
        const column = getComputedStyle(card).display === 'grid';
        if (
          innerWidth === 1440 &&
          !getComputedStyle(card).backgroundImage.includes('hero-panel-small')
        )
          issues.push('missing hero column');
        let right = column ? button.left : face.right;
        for (const slot of card.querySelectorAll('.summary-gear')) {
          const box = slot.getBoundingClientRect();
          if (
            (column && box.top < face.bottom) ||
            box.left < right ||
            box.right > button.right + 0.5 ||
            box.bottom > button.bottom + 0.5
          )
            issues.push('gear');
          right = box.right;
        }
        const pet = card.querySelector('.summary-pet')?.getBoundingClientRect();
        if (
          pet &&
          pet.bottom > card.querySelector('.summary-portrait b')!.getBoundingClientRect().top
        )
          issues.push('badge overlap');
      }
      return issues;
    });
    expect.soft(problems, String(width)).toEqual([]);
  }
  await king.locator('.summary-pet').tap();
  await expect(page.locator('[data-panel="heroes"]')).toBeVisible();
});

test('empty Army lanes distinguish Town Hall locks, missing facilities and editable reserves', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.evaluate(() => {
    const m = window.__game.model;
    m.clearArmy();
    m.townhall!.level = 4;
    m.state.buildings = m.state.buildings.filter(
      (b) => !['spellfactory', 'darkspellfactory', 'workshop'].includes(b.kind),
    );
    m.changed();
  });
  await page.locator('.train-add').tap();
  await overview(page);
  const spells = page.getByRole('button', { name: 'Edit Spells', exact: true });
  const troops = page.getByRole('button', { name: 'Edit Troops', exact: true });
  await expect(spells).toHaveAccessibleDescription('Spells unlock at Town Hall level 5');
  await expect(spells).toHaveText('Spells unlock at Town Hall level 5');
  await expect(spells).toHaveCSS('font-family', /Clash Text/);
  await expect(troops).toHaveText('Tap to edit');
  await expect(troops).toHaveCSS('font-family', /Clash Headline/);
  await page.locator('.army-summary').evaluate(async (root) => {
    await Promise.all(
      [...root.querySelectorAll('.summary-lane, .summary-attack')].map((el) => {
        const image = new Image();
        image.src = getComputedStyle(el).backgroundImage.slice(5, -2);
        return image.decode();
      }),
    );
  });
  await page.screenshot({ path: info.outputPath('locks.png') });
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 5;
    m.changed();
  });
  await expect(spells).toHaveText('Build the Spell Factory to unlock Spells');
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'spellfactory', 30, 30, 1));
    m.changed();
  });
  await expect(spells).toHaveText('Tap to edit');
  await expect(spells).toHaveAccessibleDescription('');
  await spells.tap();
  await expect(page.locator('#army-family')).toHaveValue('spells');
});
