import { test, expect, type Page } from '@playwright/test';
import { openVillage } from './open-village';

test.use({
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
  viewport: { width: 390, height: 844 },
});

const footer = (page: Page) => page.locator('.attack-footer');
const out = 'output/menu-evidence/attack-footer';

async function open(page: Page) {
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const { scene, game } = window.__game;
    scene.paused = true;
    game.loop.sleep();
  });
  await page.locator('.attack-btn').tap();
}

async function unlock(page: Page, snack = false) {
  await page.evaluate(async (snack) => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.townhall!.level = 10;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 20, 30, 4));
    m.state.starBonus = { stars: 2, readyAt: m.clock + 90000, boostUntil: m.clock + 120000 };
    if (snack) m.state.magicItems = { 'star-snack': 1 };
    hud.render();
  }, snack);
}

test('Attack footer follows Castle, cooldown, boost, stacked and ready states', async ({
  page,
  browserName,
}) => {
  await open(page);
  const bar = footer(page);
  const bonus = bar.locator('.attack-bonus');
  const back = page.locator('[data-action="panel-back"]');
  await expect(bar).toHaveAttribute('data-pose', 'locked');
  await expect(bonus).toHaveAccessibleName('Rebuild Clan Castle to unlock Star Bonus');
  await bonus.tap();
  await expect(page.locator('[data-panel="castle-repair"]')).toBeVisible();
  await back.tap();
  await expect(bonus).toBeFocused();
  await unlock(page);
  await expect(bar).toHaveAttribute('data-pose', 'multiply_pending');
  await expect(bar.locator('.attack-bonus-time')).toHaveText('1m 30s');
  await expect(bar.locator('.attack-bonus-label')).toHaveCSS('color', 'rgb(102, 204, 0)');
  await expect(bonus).toHaveAccessibleName('4x Star Bonus boost!');
  await expect(bar.locator('i.earned')).toHaveCount(2);
  await page.screenshot({ path: `${out}/boost-${browserName}.png` });
  await bonus.tap();
  await expect(page.locator('.bonus-info')).toHaveAttribute('data-boost', 'true');
  await page.locator('[data-action="bonus-tiers"]').tap();
  await expect(page.locator('.bonus-track [aria-current]')).toHaveCount(1);
  await back.tap();
  await back.tap();
  await expect(bonus).toBeFocused();
  const handle = await bonus.elementHandle();
  const tick = (ms: number) =>
    page.evaluate((ms) => {
      const { model, hud } = window.__game;
      model.clock += ms;
      hud.updateLive();
    }, ms);
  await tick(90000);
  await expect(bar).toHaveAttribute('data-pose', 'multiply');
  await tick(30000);
  await expect(bar).toHaveAttribute('data-pose', 'available');
  await tick(86400000);
  await expect(bar.locator('.attack-bonus-stack')).toHaveText('+1');
  expect(await handle!.evaluate((el) => el === document.activeElement)).toBe(true);
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.state.starBonus = { stars: 5, readyAt: model.clock + 1000 };
    hud.render();
  });
  await expect(bar).toHaveAttribute('data-pose', 'pending');
  await expect(bar.locator('i.earned')).toHaveCount(5);
  await tick(1000);
  await expect(bar.locator('.attack-bonus-time')).toHaveText('Ready');
  await bonus.tap();
  await expect(page.locator('.star-bonus [data-action="star-bonus"]')).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.starBonus.stars)).toBe(5);
  await back.tap();
  await expect(bonus).toBeFocused();
  await page.getByRole('tab', { name: 'Single Player' }).tap();
  await expect(bar).toHaveCount(0);
  await page.getByRole('tab', { name: 'Multiplayer', exact: true }).tap();
  await expect(bar.locator('i.earned')).toHaveCount(5);
});

test('Attack snack opens inventory for review and spending it refreshes the same strip', async ({
  page,
  browserName,
}) => {
  await open(page);
  await unlock(page, true);
  const bar = footer(page);
  const snack = bar.locator('.attack-snack');
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${out}/snack-${width}-${browserName}.png` });
    await expect(snack).toBeInViewport({ ratio: 1 });
    const overlaps = await bar.evaluate((footer) => {
      const bounds = (selector: string) => footer.querySelector(selector)!.getBoundingClientRect();
      const firstStar = bounds('[data-attack-star="0"]');
      return [
        bounds('.attack-army').right - bounds('.attack-bonus').left,
        bounds('.attack-bonus').right - bounds('.attack-snack').left,
        bounds('.attack-bonus img').right - bounds('.attack-bonus-label').left,
        bounds('.attack-bonus-time').right - firstStar.left,
        bounds('.attack-bonus-label').bottom - bounds('.attack-bonus-time').top,
      ];
    });
    expect(Math.max(...overlaps), `${width}px footer: ${overlaps}`).toBeLessThanOrEqual(0.1);
    for (const button of await bar.locator('button').all()) {
      const box = await button.boundingBox();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await snack.tap();
  const use = page.locator('[data-action="snack-use:star-snack"]');
  await expect(use).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.magicItemCount('star-snack'))).toBe(1);
  await use.tap();
  await page.locator('[data-action="panel-back"]').tap();
  await expect(snack).toBeHidden();
  await expect(bar).toHaveAttribute('data-pose', 'multiply');
  await expect(bar.locator('.attack-bonus')).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.magicItemCount('star-snack'))).toBe(0);
});

test('Attack footer shows the two package reward tips on demand and releases them on exit', async ({
  page,
  browserName,
}) => {
  await open(page);
  const bar = footer(page);
  const bonus = bar.locator('.attack-bonus');
  const tips = bar.locator('[data-pack-stars]');
  const army = bar.locator('.attack-army');
  await bonus.hover();
  await expect(tips).toHaveCount(0);
  await army.hover();
  await unlock(page);
  await expect(tips).toHaveCount(0);
  await bonus.hover();
  await expect(tips).toHaveCount(2);
  await expect(bar.locator('[data-pack-stars="2"] img').last()).toHaveAttribute(
    'src',
    /pack2.png$/,
  );
  await expect(bar.locator('[data-pack-stars="5"] img').last()).toHaveAttribute(
    'src',
    /pack5.png$/,
  );
  expect(await tips.first().evaluate((el) => el.getAnimations().length)).toBe(0);
  await page.screenshot({ path: `${out}/packs-${browserName}.png` });
  await army.hover();
  await expect(tips).toHaveCount(0);
  await page.evaluate(() => {
    const { model } = window.__game;
    model.state.starBonus!.readyAt = model.clock;
    model.state.starBonus!.smallClaimed = true;
    model.toggleReducedMotion();
  });
  await page.setViewportSize({ width: 844, height: 390 });
  await army.focus();
  await page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab',
  );
  await expect(bonus).toBeFocused();
  await expect(bar.locator('[data-pack-stars="2"] img')).toHaveAttribute('src', /claimed.png$/);
  await expect(bar.locator('[data-pack-stars="5"] img').last()).toHaveAttribute(
    'src',
    /pack5.png$/,
  );
  expect(
    await tips.first().evaluate((el) => el.getAnimations()[0]?.effect?.getTiming().duration),
  ).toBe(500);
  await tips.first().evaluate((el) => el.getAnimations()[0]?.finished);
  await expect(bonus).toHaveAccessibleDescription(/2-star pack claimed/);
  for (const count of [2, 5]) {
    const pack = await bar.locator(`[data-pack-stars="${count}"]`).boundingBox();
    const star = await bar.locator(`[data-attack-star="${count - 1}"]`).boundingBox();
    expect(Math.abs(pack!.x + pack!.width / 2 - star!.x - star!.width / 2)).toBeLessThan(3);
  }
  await page.screenshot({ path: `${out}/claimed-${browserName}.png` });
  await army.focus();
  await expect(tips).toHaveCount(0);
  await page.evaluate(() => window.__game.model.toggleBatterySaver());
  await bonus.hover();
  await expect(tips).toHaveCount(2);
  expect(await tips.first().evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await page.evaluate(() => window.__game.model.starBonus.stars)).toBe(2);
});
