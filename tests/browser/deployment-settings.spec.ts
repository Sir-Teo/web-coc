import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { expect, test } from '@playwright/test';
import { makeBuilding } from '../../src/game/model';
import { wizardTowerVillage } from '../fixtures/wizard-tower-battle';

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: async ({ browserName }, use) => {
    await use(browserName !== 'firefox');
  },
});

test('the device deployment settings preview the carried army and survive rotation, reload and a live spell', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  const save = wizardTowerVillage();
  save.buildings[0] = makeBuilding(1, 'townhall', 30, 30, 16);
  save.buildings.push(makeBuilding(save.nextId++, 'herohall', 7, 7, 10));
  save.king = { level: 20 };
  save.heroes = { queen: { level: 20 }, warden: { level: 20 }, champion: { level: 20 } };
  save.heroLineup = ['king', 'queen', 'warden', 'champion'];
  Object.assign(save.army, { swordsman: 3, archer: 2, goblin: 1, balloon: 1, wizard: 1, wallwrecker: 1 });
  Object.assign(save.spells, { lightning: 2, heal: 1 });
  await page.addInitScript((json) => {
    if (!localStorage.getItem('crown-clan-save-v1'))
      localStorage.setItem('crown-clan-save-v1', json);
  }, JSON.stringify(save));
  await page.goto('/?lazyart');
  const ready = () => expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await ready();
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const more = page.getByRole('button', { name: 'More Settings', exact: true });
  const adjust = page.getByRole('button', { name: 'Adjust', exact: true });
  const open = async () => {
    await settings.tap();
    await more.tap();
    await adjust.tap();
  };
  const size = page.getByRole('slider', { name: 'Deployment Bar Size' });
  const rows = page.getByRole('switch', { name: 'Use Two Rows' });
  const preview = page.getByRole('group', { name: 'Deployment preview' });
  const first = preview.getByRole('img', { name: /Barbarian, level 1, 3 available/ });
  const widthOf = (selector: typeof first) =>
    selector.evaluate((el) => el.getBoundingClientRect().width);
  await open();
  await expect(size).toHaveValue('100');
  await expect(rows).toBeHidden();
  await expect.poll(() => widthOf(first), { timeout: 30_000 }).toBeCloseTo(39, 1);
  await size.press('Home');
  await expect.poll(() => widthOf(first), { timeout: 30_000 }).toBeCloseTo(29.25, 1);
  await page.screenshot({ path: info.outputPath('phone-small.png') });
  const reset = page.getByRole('button', { name: 'Reset', exact: true });
  await reset.tap();
  await expect(size).toHaveValue('100');
  await expect.poll(() => widthOf(first)).toBeCloseTo(39, 1);
  await size.press('End');
  await expect.poll(() => widthOf(first), { timeout: 30_000 }).toBeCloseTo(48.75, 1);
  await page.screenshot({ path: info.outputPath('phone-large.png') });
  await page.setViewportSize({ width: 1024, height: 768 });
  await rows.tap();
  await expect(rows).toBeChecked();
  await size.press('Home');
  await expect.poll(() => widthOf(first), { timeout: 30_000 }).toBeCloseTo(61.5, 1);
  const previewBox = await first.evaluate((el) => el.getBoundingClientRect().toJSON());
  const sliderBox = await size.boundingBox();
  expect(previewBox.bottom).toBeLessThan(sliderBox!.y);
  await expect(rows).toHaveText('On');
  const groupPositions = (root: typeof preview) =>
    root.evaluate(el => Object.fromEntries(Array.from(el.querySelectorAll<HTMLElement>('[data-deploy-group]'), group => [
      group.dataset.deployGroup!,
      Array.from(group.children, card => {
        const { x, y, right, bottom } = card.getBoundingClientRect();
        return { x, y, right, bottom };
      }),
    ])));
  const checkPairs = async (root: typeof preview) => {
    const { troop, siege, hero, spell } = await groupPositions(root);
    expect(hero).toHaveLength(4);
    for (const pair of [troop.slice(0, 2), hero.slice(0, 2), hero.slice(2), spell.slice(0, 2)]) {
      expect(pair[1].x).toBeCloseTo(pair[0].x, 1);
      expect(pair[1].y).toBeGreaterThan(pair[0].bottom);
    }
    expect(siege[0].x).toBeGreaterThan(troop.at(-1)!.right);
    expect(hero[0].x).toBeGreaterThan(siege[0].right);
    expect(hero[2].x).toBeGreaterThan(hero[0].right);
    expect(spell[0].x).toBeGreaterThan(hero[2].right);
    expect(spell[0].y).toBeCloseTo(hero[0].y, 1);
  };
  await checkPairs(preview);
  await page.screenshot({ path: info.outputPath('tablet-adjust.png') });
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect.poll(() => widthOf(first)).toBeCloseTo(63.75, 1);
  const portraitHeight = await first.evaluate((el) => el.getBoundingClientRect().height);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(adjust).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(more).toBeFocused();
  await page.reload();
  await ready();
  await open();
  await expect(size).toHaveValue('75');
  await expect(rows).toBeChecked();
  for (let i = 0; i < 3; i++)
    await page.getByRole('button', { name: 'Close dialog', exact: true }).tap();
  await openSinglePlayer(page, 'tap');
  await page.locator('.campaign-summary [data-action="ladder"]').tap();
  const tray = page.locator('.battle-bottom .army-tray');
  const barb = tray.locator('[data-action="troop:swordsman"]');
  const spell = tray.locator('[data-action="spell:heal"]');
  await expect.poll(() => widthOf(barb), { timeout: 30_000 }).toBeCloseTo(61.5, 1);
  const secondRow = () =>
    tray.evaluate((el) => {
      const troops = el.querySelector('[data-deploy-group="troop"] .troop-card')!.getBoundingClientRect();
      const spell = el.querySelector('[data-action="spell:heal"]')!.getBoundingClientRect();
      return spell.top >= troops.bottom;
    });
  await expect.poll(secondRow, { timeout: 30_000 }).toBe(true);
  await checkPairs(tray);
  await expect(barb.locator('.troop-key')).toBeHidden();
  await expect(barb.locator('.troop-name')).toBeHidden();
  await expect(async () => {
    const box = await barb.evaluate((el) => el.getBoundingClientRect().toJSON());
    for (const key of ['width', 'height'])
      expect(Math.abs(box[key] - previewBox[key]), key).toBeLessThanOrEqual(1);
  }).toPass({ timeout: 15_000 });
  const wallet = page.locator('.raid-wallet');
  const damage = page.locator('.destruction');
  await expect(wallet).toBeVisible();
  await expect(page.locator('.raid-clock')).toBeVisible();
  await expect(damage).toBeHidden();
  await page.screenshot({ path: info.outputPath('tablet-scout.png') });
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect.poll(() => widthOf(barb)).toBeCloseTo(63.75, 1);
  expect(await barb.evaluate((el) => el.getBoundingClientRect().height)).toBeCloseTo(
    portraitHeight,
    1,
  );
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => widthOf(barb), { timeout: 30_000 }).toBeCloseTo(29.25, 1);
  await expect.poll(secondRow, { timeout: 30_000 }).toBe(false);
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect.poll(secondRow, { timeout: 30_000 }).toBe(true);
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await spell.tap();
  const point = await page.evaluate(() => {
    const { model, scene, game } = window.__game;
    const building = model.battle!.buildings.find((b) => b.kind === 'townhall')!;
    const p = scene.screenFor(building.x + 1, building.y + 1);
    if (document.elementFromPoint(p.x, p.y) !== game.canvas) throw Error('Town Hall is covered');
    return p;
  });
  await page.touchscreen.tap(point.x, point.y);
  await expect(spell).toHaveAccessibleName('Healing Spell, 0 available');
  await expect(damage).toBeVisible();
  expect(await damage.locator(':scope > span').evaluate(label => {
    const range = document.createRange();
    range.selectNodeContents(label);
    return range.getClientRects().length;
  })).toBe(1);
  const walletBox = (await wallet.boundingBox())!;
  const damageBox = (await damage.boundingBox())!;
  const railBox = (await tray.boundingBox())!;
  expect(walletBox.y).toBeLessThan(768 * .05);
  expect(walletBox.x).toBeGreaterThan(1024 * .7);
  expect(damageBox.x).toBeGreaterThan(1024 * .7);
  expect(damageBox.y).toBeGreaterThan(768 * .55);
  expect(damageBox.y + damageBox.height).toBeLessThan(railBox.y);
  expect(railBox.y + railBox.height).toBeCloseTo(768, 0);
  await page.screenshot({ path: info.outputPath('tablet-live.png') });
});
