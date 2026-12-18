import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { test, expect, type Page } from '@playwright/test';

test.use({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
});

/** Touch rules key on (pointer: coarse), which not every engine's touch emulation reports. */
const coarsePointer = (page: Page) => page.evaluate(() => matchMedia('(pointer: coarse)').matches);

async function boot(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
  // Record which control each press lands on, without depending on what the action does.
  await page.evaluate(() => {
    const w = window as unknown as { pressed: string[] };
    w.pressed = [];
    document.addEventListener(
      'click',
      (event) => {
        const control = (event.target as Element).closest<HTMLElement>('[data-action]');
        w.pressed.push(control?.dataset.action ?? '');
      },
      true,
    );
  });
}

type Point = { x: number; y: number };

/** The center and points just outside the drawn box on each side (off-screen sides omitted). */
async function probes(page: Page, selector: string, reach: { x: number; y: number }) {
  const box = (await page.locator(selector).first().boundingBox())!;
  const { width } = page.viewportSize()!;
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  const sides: Record<string, Point> = {
    center: { x: cx, y: cy },
    left: { x: box.x - reach.x, y: cy },
    right: { x: box.x + box.width + reach.x, y: cy },
    up: { x: cx, y: box.y - reach.y },
    down: { x: cx, y: box.y + box.height + reach.y },
  };
  return Object.fromEntries(
    Object.entries(sides).filter(([, p]) => p.x >= 0 && p.x < width && p.y >= 0),
  );
}

/** The control under each point, as a real hit test sees it. */
const hits = (page: Page, points: Record<string, Point>) =>
  page.evaluate(
    (points) =>
      Object.fromEntries(
        Object.entries(points).map(([side, { x, y }]) => [
          side,
          document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-action]')?.dataset.action ??
            null,
        ]),
      ),
    points,
  );

/** Every probe hits the same control. */
const all = (points: Record<string, Point>, action: string) =>
  Object.fromEntries(Object.keys(points).map((side) => [side, action]));

const lastPress = (page: Page) =>
  page.evaluate(() => (window as unknown as { pressed: string[] }).pressed.at(-1));

test('tall phone HUD controls take a 44-pixel finger', async ({ page }) => {
  await boot(page);
  test.skip(!(await coarsePointer(page)), 'This engine does not emulate a coarse pointer.');
  for (const action of ['settings', 'zoom-in', 'recenter', 'zoom-out']) {
    const box = (await page.locator(`.right-tools [data-action="${action}"]`).boundingBox())!;
    expect(box.width, action).toBeGreaterThanOrEqual(44);
    expect(box.height, action).toBeGreaterThanOrEqual(44);
  }
  // Each resource "+" answers presses up to 10 px beside and 6 px above or below its art...
  for (const action of ['resource-shop:gold', 'resource-shop:elixir']) {
    const points = await probes(page, `[data-action="${action}"]`, { x: 10, y: 6 });
    expect(Object.keys(points)).toContain('left');
    expect(await hits(page, points), action).toEqual(all(points, action));
  }
  // ...without reaching the neighbouring row.
  const gold = (await page.locator('[data-action="resource-shop:gold"]').boundingBox())!;
  const elixir = (await page.locator('[data-action="resource-shop:elixir"]').boundingBox())!;
  const between = (gold.y + gold.height + elixir.y) / 2;
  expect(
    await hits(page, {
      above: { x: gold.x + gold.width / 2, y: between - 2 },
      below: { x: gold.x + gold.width / 2, y: between + 2 },
    }),
  ).toEqual({ above: 'resource-shop:gold', below: 'resource-shop:elixir' });
  // A real finger beside the art presses the button.
  await page.touchscreen.tap(gold.x - 8, gold.y + gold.height / 2);
  expect(await lastPress(page)).toBe('resource-shop:gold');
});

test('dialog close buttons and settings switches have independent finger-sized targets', async ({
  page,
}) => {
  await boot(page);
  test.skip(!(await coarsePointer(page)), 'This engine does not emulate a coarse pointer.');
  await page.locator('[data-action="settings"]').first().tap();
  const close = '.modal [data-action="close"]';
  // The dedicated Settings frame uses full-size controls without hit extensions.
  // Check the minimum size and hit every edge inside the visible control.
  await page.locator(close).tap({ trial: true });
  const closeBox = (await page.locator(close).boundingBox())!;
  expect(Math.min(closeBox.width, closeBox.height)).toBeGreaterThanOrEqual(44);
  const closePoints = await probes(page, close, { x: -1, y: -1 });
  expect(await hits(page, closePoints)).toEqual(all(closePoints, 'close'));

  const toggle = page.locator('[data-action="sound"]');
  const before = await toggle.getAttribute('aria-checked');
  const box = (await toggle.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  const switchPoints = await probes(page, '[data-action="sound"]', { x: -1, y: -1 });
  expect(await hits(page, switchPoints)).toEqual(all(switchPoints, 'sound'));
  await page.touchscreen.tap(switchPoints.down.x, switchPoints.down.y);
  await expect(toggle).not.toHaveAttribute('aria-checked', before!);

  // The shop drawer's close button reaches up, right and down, but not left over the tabs.
  await page.locator(close).tap();
  await page.locator('.shop-btn').tap();
  const drawerClose = '.drawer-head [data-action="close-drawer"]';
  await page.locator(drawerClose).tap({ trial: true });
  // Its category tabs take a finger too, and the building tiles keep their room.
  const shop = await page.evaluate(() => {
    const tabs = [...document.querySelectorAll('.drawer-head .shop-tabs .tab')];
    const strip = document.querySelector('.shop-strip')!.getBoundingClientRect();
    const tile = document.querySelector('.shop-tile')!.getBoundingClientRect();
    return {
      shortestTab: Math.min(...tabs.map((t) => t.getBoundingClientRect().height)),
      tileInside: tile.top >= strip.top && tile.bottom <= strip.bottom,
    };
  });
  expect(shop.shortestTab).toBeGreaterThanOrEqual(44);
  expect(shop.tileInside).toBe(true);
  const { left, ...rest } = await hits(page, await probes(page, drawerClose, { x: 4, y: 4 }));
  expect(rest).toEqual({
    center: 'close-drawer',
    right: 'close-drawer',
    up: 'close-drawer',
    down: 'close-drawer',
  });
  expect(left).not.toBe('close-drawer');
});

test('Town Hall close and Progression have separate touch targets in landscape', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await boot(page);
  test.skip(!(await coarsePointer(page)), 'This engine does not emulate a coarse pointer.');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.selected = m.state.buildings.find((b) => b.kind === 'townhall')!.id;
    m.changed();
  });
  const close = '.building-context [data-action="cancel"]';
  await expect(page.locator(close)).toBeVisible();
  // Close has its own 44px grid cell. The former invisible extension would
  // steal a tap on the adjacent Progression button in this layout.
  const box = (await page.locator(close).boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  const points = await probes(page, close, { x: -2, y: -2 });
  expect(Object.keys(points)).toEqual(['center', 'left', 'right', 'up', 'down']);
  expect(await hits(page, points)).toEqual(all(points, 'cancel'));
  const next = (await page.locator('.building-context [data-action="progression"]').boundingBox())!;
  // Close is in the title row above the actions, independently of their order.
  expect(box.y + box.height).toBeLessThanOrEqual(next.y);
  const edge = { x: next.x + next.width - 2, y: next.y + next.height / 2 };
  expect(await hits(page, { edge })).toEqual({ edge: 'progression' });
  await page.touchscreen.tap(points.left.x, points.left.y);
  await expect.poll(() => lastPress(page)).toBe('cancel');
  await expect.poll(() => page.evaluate(() => window.__game.model.selected)).toBeNull();
});

for (const [label, width, height] of [
  ['portrait', 390, 844],
  ['landscape', 844, 390],
] as const)
  test(`${label}: the top status chips and profile take a finger above and below`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await boot(page);
    test.skip(!(await coarsePointer(page)), 'This engine does not emulate a coarse pointer.');
    for (const [selector, action] of [
      ['.status-chips [data-action="builders"]', 'builders'],
      ['.status-chips [data-action="help"]', 'help'],
    ]) {
      const { center, up, down } = await probes(page, selector, { x: 0, y: 8 });
      expect(await hits(page, { center, up, down }), selector).toEqual({
        center: action,
        up: action,
        down: action,
      });
    }
    for (const selector of ['.village-profile', '.left-tools [data-action="achievements"]']) {
      const box = (await page.locator(selector).boundingBox())!;
      expect(Math.min(box.width, box.height), selector).toBeGreaterThanOrEqual(44);
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      const area = {
        center: { x, y },
        up: { x, y: y - 21 },
        down: { x, y: y + 21 },
        left: { x: x - 21, y },
        right: { x: x + 21, y },
      };
      expect(await hits(page, area), selector).toEqual(all(area, 'achievements'));
    }
  });

test('the pending update leaves compact village Army controls tappable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await boot(page);
  // Production creates this control after a waiting worker is downloaded. Exercise
  // its layout here without installing a service worker in the dev server.
  await page.evaluate(() => {
    const prompt = document.createElement('button');
    prompt.id = 'update-ready';
    prompt.textContent = 'Update ready · Reload';
    document.body.append(prompt);
  });
  const army = page.locator('.bottom-center .army-tray');
  const archer = army.getByRole('button', { name: /^Archer,/ });
  const point = (await archer.boundingBox())!;
  await page.touchscreen.tap(point.x + point.width / 2, point.y + point.height / 2);
  await expect(page.locator('.drawer-head h2')).toHaveText('Army');
  await page.locator('[data-action="close-drawer"]').tap();

  const update = page.locator('#update-ready');
  const box = (await update.boundingBox())!;
  const tray = (await army.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.y + box.height).toBeLessThan(tray.y);
  await update.tap();
});

test('a pending update waits through battle and the surrender confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await boot(page);
  await openCampaignList(page, 'tap');
  await page.locator('[data-action="attack:0"]').tap();
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.locator('[data-action="troop:swordsman"]').tap();
  const spot = await page.evaluate(() => {
    const { model, scene, game } = window.__game;
    for (let x = 4.63; x < 44; x++) {
      for (let y = 4.67; y < 44; y++) {
        if (model.deployBlocked(x, y)) continue;
        const p = scene.screenFor(x, y);
        if (
          p.y > innerHeight * 0.31 &&
          p.y < innerHeight * 0.61 &&
          document.elementFromPoint(p.x, p.y) === game.canvas
        ) return p;
      }
    }
    throw Error('No visible deployment tile');
  });
  await page.touchscreen.tap(spot.x, spot.y);
  await expect(page.locator('[data-action="surrender"]')).toBeVisible();
  await page.evaluate(() => {
    const prompt = document.createElement('button');
    prompt.id = 'update-ready';
    prompt.textContent = 'Update ready · Reload';
    document.body.append(prompt);
  });
  const update = page.locator('#update-ready');
  await expect(update).toBeHidden();
  await page.locator('[data-action="troop:archer"]').tap();
  expect(await page.evaluate(() => window.__game.model.activeTroop)).toBe('archer');
  await page.locator('[data-action="surrender"]').tap();
  await expect(page.locator('[data-action="end"]')).toBeVisible();
  await expect(update).toBeHidden();
  await page.locator('[data-action="end"]').tap();
  await expect(page.locator('#result-title')).toBeVisible();
  await expect(update).toBeHidden();
  await page.locator('[data-action="home"]').tap();
  await expect(update).toBeVisible();

  await page.locator('.train-add').tap();
  await expect(update).toBeHidden();
  await page.locator('[data-action="close-drawer"]').tap();
  await expect(update).toBeVisible();
  await page.locator('.attack-btn').tap();
  await expect(update).toBeHidden();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(update).toBeVisible();
});
