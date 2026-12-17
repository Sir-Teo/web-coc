import { test, expect, type Page } from '@playwright/test';

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});
const evidence = 'output/menu-evidence/building-cancellation-19';
const action = (page: Page) => page.locator('#context [data-action^="stop-upgrade:"]');
const confirm = (page: Page) => page.locator('[data-action="confirm-stop-upgrade"]');
const panel = (page: Page) => page.getByRole('dialog', { name: 'Stop upgrade?' });

async function boot(page: Page) {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const { model: m, scene, hud } = window.__game;
    m.state.settings.reducedMotion = true;
    const b = m.state.buildings.find((v) => v.kind === 'goldmine')!;
    m.state.elixir = 3000;
    m.selected = b.id;
    scene.focusBuilding(b.id);
    hud.render();
  });
}
async function runningMine(page: Page) {
  await boot(page);
  await page.locator('#context [data-action^="upgrade:"]').tap();
  await page.locator('[data-action="confirm-upgrade"]').tap();
  await expect(action(page)).toBeVisible();
}
const read = (page: Page) =>
  page.evaluate(() => {
    const m = window.__game.model;
    const b = m.state.buildings.find((v) => v.kind === 'goldmine')!;
    return {
      elixir: m.state.elixir,
      gems: m.state.gems,
      level: b.level,
      xp: m.state.xp,
      busy: m.busy,
      job: !!b.upgradeEnd,
    };
  });

test('the Cancel face opens the upgrade review and refunds exactly once on Okay', async ({
  page,
}) => {
  await runningMine(page);
  await expect(action(page)).toHaveAttribute('data-face', 'cancel');
  const before = await read(page);
  expect(before).toMatchObject({ job: true, elixir: 2300, busy: 1 });
  await page.screenshot({ path: `${evidence}/actions.png`, animations: 'disabled' });
  await action(page).tap();
  await expect(panel(page)).toContainText(
    'Do you really want to stop upgrading Gold Mine? Only 50% of the cost will be refunded.',
  );
  await expect(panel(page)).toContainText('Refund 350 Elixir');
  const keep = panel(page).getByRole('button', { name: 'Cancel', exact: true });
  await expect(keep).toBeFocused();
  await expect(page.locator('#toast.show')).toHaveCount(0);
  await keep.tap();
  await expect(action(page)).toBeFocused();
  expect(await read(page)).toEqual(before);
  await action(page).tap();
  await page.keyboard.press('Escape');
  await expect(action(page)).toBeFocused();
  await action(page).tap();
  await expect(confirm(page)).toBeEnabled();
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [320, 568],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(keep).toBeInViewport({ ratio: 1 });
    await expect(confirm(page)).toBeInViewport({ ratio: 1 });
    const box = (await panel(page).boundingBox())!;
    if (width > 500) {
      expect(box.width).toBe(450);
      expect(box.height).toBe(280);
    }
    const overflow = await panel(page)
      .locator('.modal-body')
      .evaluate(
        (el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1,
      );
    expect(overflow).toBe(false);
    await page.screenshot({ path: `${evidence}/review${width}.png`, animations: 'disabled' });
  }
  await confirm(page).evaluate((el: HTMLButtonElement) => {
    el.click();
    el.click();
  });
  await expect(panel(page)).toHaveCount(0);
  await expect(action(page)).toHaveCount(0);
  await expect(page.locator('#context [data-action^="upgrade:"]')).toBeFocused();
  expect(await read(page)).toEqual({ ...before, elixir: 2650, job: false, busy: 0 });
});

test('completion before confirmation and a replaced upgrade cannot issue a refund', async ({
  page,
}) => {
  await runningMine(page);
  await action(page).tap();
  await page.evaluate(() => {
    const { model: m } = window.__game;
    const b = m.state.buildings.find((v) => v.id === m.selected)!;
    b.upgradePayment = { ...b.upgradePayment! };
    document.querySelector<HTMLButtonElement>('[data-action="confirm-stop-upgrade"]')!.click();
  });
  await expect(confirm(page)).toBeDisabled();
  await expect(panel(page)).toContainText('No refund was issued');
  expect((await read(page)).elixir).toBe(2300);
  await page.keyboard.press('Escape');
  await action(page).tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const b = m.state.buildings.find((v) => v.id === m.selected)!;
    m.tick(b.upgradeEnd!);
    hud.render();
  });
  await expect(confirm(page)).toBeDisabled();
  await expect(panel(page)).toContainText('No refund was issued');
  await page.keyboard.press('Escape');
  expect(await read(page)).toMatchObject({ job: false, busy: 0, elixir: 2300 });
});

test('new construction excludes cancellation and Supercharge names the refund currency', async ({
  page,
}) => {
  await boot(page);
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const mine = m.state.buildings.find((v) => v.id === m.selected)!;
    mine.constructing = true;
    mine.upgradeStart = m.clock;
    mine.upgradeEnd = m.clock + 60000;
    hud.render();
  });
  await expect(page.locator('#context [data-action^="finish:"]')).toBeVisible();
  await expect(action(page)).toHaveCount(0);
  const price = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.townhall!.level = 18;
    m.state.dark = 500000;
    const b = makeBuilding(m.state.nextId++, 'monolith', 31, 30, 5);
    m.state.buildings.push(b);
    m.selected = b.id;
    m.supercharge(b.id);
    hud.render();
    return b.upgradePayment!.cost;
  });
  const markers = page.locator('#context .building-charges');
  await expect(markers).toHaveAccessibleName('0 of 2 Supercharges');
  await expect(markers.locator('[data-earned="false"]')).toHaveCount(2);
  await action(page).tap();
  await expect(panel(page)).toContainText('stop Supercharging Monolith?');
  await expect(panel(page)).toContainText(
    `Refund ${Math.floor(price / 2).toLocaleString('en-US')} Dark Elixir`,
  );
  await confirm(page).tap();
  expect(await page.evaluate(() => window.__game.model.state.dark)).toBe(
    500000 - price + Math.floor(price / 2),
  );
  await expect(markers).toHaveAccessibleName('0 of 2 Supercharges');
  const charge = page.locator('#context [data-face="upgrade_mini_level"]');
  await expect(charge).toContainText('Supercharge!');
  await charge.tap();
  await page.locator('[data-action="confirm-upgrade"]').tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const b = m.state.buildings.find((v) => v.id === m.selected)!;
    m.tick(b.upgradeEnd!);
    hud.toast('');
  });
  await expect(markers).toHaveAccessibleName('1 of 2 Supercharges');
  await expect(markers.locator('[data-earned="true"]')).toHaveCount(1);
  await expect(markers.locator('[data-earned="false"]')).toHaveCount(1);
  await page.screenshot({ path: `${evidence}/charge.png`, animations: 'disabled' });
});
