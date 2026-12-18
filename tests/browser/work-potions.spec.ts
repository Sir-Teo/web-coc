import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import { useDevelopedVillage } from './developed-village';

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});
const evidence = 'output/menu-evidence/work-potions-19/';
const prompt = '[data-panel="work-potion"]';
const confirm = '[data-action="confirm-work-potion"]';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(Date.now());
  await openVillage(page, 'tap');
  await useDevelopedVillage(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.magicItems = {
      'research-potion': 2,
      'book-of-fighting': 1,
      'pet-potion': 1,
      'builder-potion': 1,
    };
    m.research('swordsman');
    hud.render();
  });
});

test('research preview is reversible, accelerates the active job and stays usable in both orientations', async ({
  page,
}) => {
  await page.locator('.researcher-count').tap();
  await page.locator('[data-research-option="swordsman"]').tap();
  const boost = page.locator('[data-work-boost="laboratory"]');
  const held = () => page.evaluate(() => window.__game.model.magicItemCount('research-potion'));
  await boost.tap();
  await expect(page.locator(prompt)).toContainText('Speed up Laboratory by 24x for 1h?');
  await expect(page.locator('[data-potion-estimate]')).toHaveText('Barbarian · 30m → 1m 15s');
  await page.keyboard.press('Escape');
  await expect(boost).toBeFocused();
  expect(await held()).toBe(2);
  await boost.tap();
  for (const [width, height] of [
    [844, 390],
    [568, 320],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator(confirm)).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: evidence + 'prompt' + width + '.png' });
  }
  await page.locator(confirm).tap();
  expect(await held()).toBe(1);
  await expect(boost).toContainText('1h');
  await expect(page.locator('[data-research]')).toHaveText('1m 15s');
  await expect(boost).toBeFocused();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const controls = page.locator('.lab-controls button');
    await expect(controls).toHaveCount(3);
    for (const control of await controls.all()) {
      await expect(control).toBeInViewport({ ratio: 1 });
      const box = await control.boundingBox();
      expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
    }
    await page.screenshot({ path: evidence + 'boosted' + width + '.png' });
  }
  await boost.tap();
  await expect(page.locator('[data-potion-effect]')).toContainText('Extend to 2h');
  await expect(page.locator('[data-potion-estimate]')).toContainText('covers all active work');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.clock + 75000);
    hud.render();
  });
  await expect(page.locator(confirm)).toBeDisabled();
  await expect(page.locator(prompt)).toContainText('No potion used');
  await page.locator(prompt + ' .close-btn').tap();
  expect(await held()).toBe(1);
  await expect(page.locator('.research-review')).toHaveAttribute('data-research-state', 'locked');
  expect(await page.evaluate(() => window.__game.model.researchLevel('swordsman'))).toBe(2);
  await page.locator('[data-action="panel-back"]').tap();
  await expect(page.locator('.research-queue')).toBeVisible();
  await expect(page.locator('.queue-potion.idle')).toContainText('58m 45s');
  await expect(boost).toHaveCount(0);
  await page.locator('[data-research-option="archer"]').tap();
  await page.locator('[data-action="research-start:archer"]').tap();
  await expect(page.locator('[data-research]')).toHaveText('2m 30s');
  expect(await held()).toBe(1);
});

test('the builder list reviews the affected jobs and shows the remaining boost', async ({
  page,
}) => {
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    for (const b of m.state.buildings.slice(0, 2)) {
      b.upgradeStart = m.clock;
      b.upgradeEnd = m.clock + 36000000;
    }
    m.changed();
    hud.render();
  });
  await page.locator('.worker-count').tap();
  const boost = page.locator('[data-work-boost="builders"]');
  await boost.tap();
  await expect(page.locator(prompt)).toContainText('Speed up all Builders by 10x for 1h?');
  await expect(page.locator('[data-potion-estimate]')).toHaveText('2 jobs · 18h total work saved');
  await page.locator(confirm).tap();
  await expect(boost).toBeDisabled();
  await expect(boost).toContainText('1h');
  expect(await page.evaluate(() => window.__game.model.boostLeft('laboratory'))).toBe(0);
  await page.screenshot({ path: evidence + 'builders.png' });
});

test('the Pet House spends only a Pet Potion and returns to the same pet', async ({ page }) => {
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, hud } = window.__game;
    m.townhall!.level = 14;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'pethouse', 32, 30, 1));
    m.state.pets = {
      levels: { lassi: 1 },
      assigned: {},
      research: { kind: 'lassi', start: m.clock, end: m.clock + 3600000 },
    };
    m.changed();
    hud.show('pets');
    hud.render();
  });
  const potion = page.locator('[data-pet="lassi"] [data-work-boost="pets"]');
  await potion.tap();
  await expect(page.locator(prompt)).toContainText('Speed up Pet upgrades by 24x for 1h?');
  await page.locator(confirm).tap();
  await expect(potion).toBeDisabled();
  await expect(potion).toBeInViewport();
  await expect(page.locator('[data-pet-job-left]')).toHaveText('2m 30s');
  await expect(page.locator('[data-pet-timer]')).toHaveText('2m 30s');
  const review = page.locator('[data-action="pet-job-finish"]');
  await review.tap();
  const dialog = page.locator('[data-panel="speedup"]');
  await expect(dialog.locator('[data-speedup-time]')).toContainText('2m 30s');
  await expect(dialog.locator('[data-speedup-price]')).toHaveText('20');
  await page.keyboard.press('Escape');
  await expect(review).toBeFocused();
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      return [
        m.boostLeft('pets'),
        m.magicItemCount('pet-potion'),
        m.magicItemCount('research-potion'),
      ];
    }),
  ).toEqual([3600, 0, 2]);
});

test('Study Soup and Research Potion agree on the preview, countdown and completion', async ({
  page,
}) => {
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.addMagicItem('study-soup');
    m.useSnack('study-soup');
    hud.render();
  });
  await page.locator('.researcher-count').tap();
  await page.locator('[data-research-option="swordsman"]').tap();
  await page.locator('[data-work-boost="laboratory"]').tap();
  await expect(page.locator('[data-potion-estimate]')).toHaveText('Barbarian · 7m 30s → 1m 7s');
  await page.locator(confirm).tap();
  await expect(page.locator('[data-research]')).toHaveText('1m 7s');
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      const start = m.clock;
      m.tick(start + 66666);
      const before = m.researchLevel('swordsman');
      m.tick(start + 66667);
      return [before, m.researchLevel('swordsman')];
    }),
  ).toEqual([1, 2]);
});

test('Lab Assistant countdown follows the same job through review, cancel and a replacement', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.townhall.level = 14;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'helperhut', 32, 30));
    m.state.helpers = { lab: { level: 4 } };
    m.state.gems = 100;
    const target = m.helperJobs('lab')[0].target;
    if (!m.assignHelper('lab', target, false)) throw Error('Could not assign Lab Assistant');
    hud.render();
  });
  await page.locator('.researcher-count').tap();
  await expect(page.locator('[data-research]')).toHaveText('6m');
  await page.locator('[data-research-option="swordsman"]').tap();
  const finish = page.locator('[data-action="research-finish"]');
  const pay = page.locator('[data-action="confirm-finish"]');
  const panel = page.locator('[data-panel="speedup"]');
  await expect(page.locator('[data-research]')).toHaveText('6m');
  await finish.tap();
  await expect(panel).toContainText('Barbarian');
  await expect(panel.locator('[data-speedup-time]')).toContainText('6m');
  await expect(panel.locator('[data-speedup-price]')).toHaveText('10');
  await page.keyboard.press('Escape');
  await expect(finish).toBeFocused();
  await finish.tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.research = { ...m.state.research };
    hud.updateLive();
  });
  await expect(pay).toBeDisabled();
  await expect(panel).toContainText('No gems will be charged.');
  await page.keyboard.press('Escape');
  await finish.tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.clock + 60000);
    hud.updateLive();
  });
  await expect(panel.locator('[data-speedup-time]')).toContainText('5m');
  await expect(panel.locator('[data-speedup-price]')).toHaveText('9');
  await pay.tap();
  await expect(page.locator('.research-review')).toHaveAttribute('data-research-state', 'locked');
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      return [
        m.state.gems,
        m.researchLevel('swordsman'),
        !!m.state.research,
        !!m.helper('lab').job,
      ];
    }),
  ).toEqual([91, 2, false, false]);
  await page.locator('[data-action="panel-back"]').tap();
  await expect(page.locator('.research-queue')).toBeVisible();
});
