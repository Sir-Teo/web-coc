import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { test, expect, type Page } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';
import { openVillage } from './open-village';

test.use({
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
  viewport: { width: 956, height: 440 },
});
const action = (page: Page, key: string) => page.locator(`[data-action="${key}"]`);

test.beforeEach(async ({ page }) => {
  await openVillage(page, 'tap');
  await useDevelopedVillage(page);
});

test('the prepared lineup stays editable through search and a held Add', async ({ page }) => {
  await page.locator('.train-add').tap();
  const barbarian = action(page, 'lineup-troop:swordsman');
  const rage = action(page, 'lineup-spell:rage');
  await expect(barbarian.locator('b')).toHaveText('×12');
  await page.locator('#army-search').fill('giant');
  await expect(action(page, 'train:swordsman')).toHaveCount(0);
  await barbarian.tap();
  await expect(barbarian.locator('b')).toHaveText('×11');
  await rage.tap();
  await expect(rage).toHaveCount(0);
  await expect(action(page, 'lineup-spell:heal').locator('b')).toHaveText('×1');
  await expect(page.locator('#army-search')).toHaveValue('giant');
  await page.locator('#army-search').fill('');
  const add = action(page, 'train:swordsman');
  const levelNode = await barbarian.locator('small').evaluateHandle((el) => el.firstChild);
  await add.hover();
  await page.mouse.down();
  try {
    await expect
      .poll(() => page.evaluate(() => window.__game.model.state.army.swordsman))
      .toBeGreaterThan(12);
  } finally {
    await page.mouse.up();
  }
  const count = await page.evaluate(() => window.__game.model.state.army.swordsman);
  await expect(barbarian.locator('b')).toHaveText('×' + count);
  // Holding Add should leave the portrait and its level in place.
  expect(
    await barbarian.locator('small').evaluate((el, node) => el.firstChild === node, levelNode),
  ).toBe(true);
  await levelNode.dispose();
  await expect(page.locator('[data-army-count="troop:swordsman"]')).toHaveText(String(count));
});

test('scout edits carry into the selected raid with the exact troop and spell counts', async ({
  page,
}) => {
  await openCampaignList(page, 'tap');
  await action(page, 'campaign-scout:0').tap();
  const scout = page.locator('.campaign-scout');
  await expect(scout.locator('.scout-marker')).toHaveCount(2);
  const locate = action(page, 'scout-highlight:0');
  await locate.tap();
  await expect(locate).toHaveAttribute('aria-pressed', 'true');
  await expect(scout.locator('.located')).toHaveCount(1);
  await locate.tap();
  await expect(scout.locator('.located')).toHaveCount(0);
  await scout.getByRole('button', { name: 'Manage army' }).tap();
  await action(page, 'lineup-troop:swordsman').tap();
  await action(page, 'lineup-spell:heal').tap();
  await action(page, 'back-to-scout').tap();
  await expect(scout.getByRole('heading', { name: 'Payback' })).toBeVisible();
  await expect(scout).toContainText('53 / 200');
  await expect(scout).toContainText('2 / 6');
  await scout.getByRole('button', { name: 'Attack', exact: true }).tap();
  await expect(page.locator('.deploy-tray')).toBeVisible();
  expect(
    await page.evaluate(() => {
      const b = window.__game.model.battle!;
      return [b.index, b.remaining.swordsman, b.spells.rage, b.spells.heal];
    }),
  ).toEqual([0, 11, 1, 0]);
});

test('compact scouting can locate multiple buildings and switch groups', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.evaluate(async () => {
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    const m = window.__game.model;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(1, 0, 15);
    m.changed();
  });
  await openCampaignList(page, 'tap');
  await action(page, 'campaign-scout:15').tap();
  const board = page.locator('.scout-board');
  await action(page, 'scout-highlight:0').tap();
  await expect(board).toBeInViewport({ ratio: 1 });
  await expect(board.locator('.located')).toHaveCount(4);
  await action(page, 'scout-highlight:1').tap();
  await expect(action(page, 'scout-highlight:0')).toHaveAttribute('aria-pressed', 'false');
  await expect(board.locator('.located[data-defense-group="0"]')).toHaveCount(0);
  await expect(board.locator('.located[data-defense-group="1"]').first()).toBeVisible();
  await expect(page.locator('.campaign-scout-actions button').last()).toBeInViewport({ ratio: 1 });
});

test('a hero portrait opens management and keeps the prepared army', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'herohall', 35, 20, 1));
    m.state.king = { level: 2 };
    m.state.heroLineup = ['king'];
    m.changed();
  });
  await page.locator('.train-add').tap();
  const king = action(page, 'lineup-hero:king');
  await expect(king).toHaveAccessibleName(/Manage .*level 2/);
  await expect(king.locator('img')).toHaveAttribute('src', /hero-barbarian-king.png$/);
  await king.tap();
  await expect(page.locator('[data-panel="heroes"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(king).toBeVisible();
  await expect(action(page, 'lineup-troop:swordsman').locator('b')).toHaveText('×12');
});

test('swiping across a crowded lineup scrolls without removing units', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Touch gesture injection requires CDP');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('.train-add').tap();
  const row = page.locator('.army-overview-chips');
  const { x, y, width, height } = (await row.boundingBox())!;
  const state = () =>
    page.evaluate(() => [window.__game.model.state.army, window.__game.model.state.spells]);
  const before = await state();
  const client = await page.context().newCDPSession(page);
  for (let i = 0; i <= 10; i++) {
    await client.send('Input.dispatchTouchEvent', {
      type: i === 0 ? 'touchStart' : 'touchMove',
      touchPoints: [{ x: x + width * (0.85 - i * 0.07), y: y + height / 2 }],
    });
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(20);
  expect(await state()).toEqual(before);
});

test('large stacks retain the package badge corners and a full tap area across Army views', async ({
  page,
}, info) => {
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.state.army.swordsman = 158;
    model.state.troopLevels = { ...model.state.troopLevels, swordsman: 12 };
    model.changed();
    scene.sync();
  });
  await page.locator('.train-add').tap();
  const troop = action(page, 'lineup-troop:swordsman');
  const spell = action(page, 'lineup-spell:heal');
  await expect(troop.locator('small')).toHaveText('12');
  await expect(troop.locator('b')).toHaveText('×158');
  for (const grouped of [false, true]) {
    if (grouped) await action(page, 'army-overview').tap();
    for (const [width, height] of [
      [568, 320],
      [390, 844],
      [1440, 960],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready.then(() => true));
      for (const chip of [troop, spell]) {
        await chip.scrollIntoViewIfNeeded();
        const state = await chip.evaluate((el) => {
          const rect = (selector: string) => el.querySelector(selector)!.getBoundingClientRect();
          const frame = rect('.army-chip-art'),
            button = el.getBoundingClientRect();
          const count = rect('b'),
            badge = rect('small'),
            minus = rect('.army-chip-minus');
          const disjoint = (a: DOMRect, b: DOMRect) =>
            a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
          return {
            size: Math.min(button.width, button.height),
            aspect: frame.width / frame.height,
            separated: disjoint(count, minus) && disjoint(count, badge) && disjoint(minus, badge),
            above: count.top < badge.top,
            left: badge.left < minus.left,
            aligned: Math.abs(frame.x + frame.width / 2 - (button.x + button.width / 2)) < 1,
            hit:
              document
                .elementFromPoint(minus.x + minus.width / 2, minus.y + minus.height / 2)
                ?.closest('button') === el,
          };
        });
        expect(state.size).toBeGreaterThanOrEqual(44);
        expect(state.aspect).toBeCloseTo(grouped ? 84 / 112 : 64 / 66, 2);
        expect(state).toMatchObject({
          separated: true,
          above: grouped || chip === spell,
          left: grouped || chip === spell,
          aligned: true,
          hit: true,
        });
      }
      await troop.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: info.outputPath(`stacks-${grouped ? 'overview' : 'compact'}-${width}.png`),
      });
    }
    await troop.tap();
    await expect(troop.locator('b')).toHaveText(grouped ? '×156' : '×157');
  }
});
