import { expect, test } from '@playwright/test';
import editor from '../../reference/hud/editor-views-19.json' with { type: 'json' };
import { openShopWithClearGround } from './shop-fixture';

const { assets } = editor;
test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

test('the exported red X cancels and the green check buys exactly one building', async ({
  page,
  browserName,
}) => {
  await openShopWithClearGround(page);
  const pair = page.locator('#canvas-place-actions');
  const cancel = pair.getByRole('button', { name: 'Discard placement' });
  const accept = pair.getByRole('button', { name: 'Place here' });
  const inventory = () =>
    page.evaluate(() => {
      const { state } = window.__game.model;
      return [state.buildings.length, state.elixir];
    });
  const preview = async () => {
    await page.locator('[data-action="build:goldmine"]').tap();
    await page.locator('.placement-banner').waitFor();
    await page.evaluate(() => {
      const { scene } = window.__game;
      scene.keyCursor = { x: 10, y: 12 };
      scene.drawOverlay(performance.now());
    });
    await expect(accept).toBeEnabled();
    await expect(pair).toBeVisible();
  };

  await preview();
  const [x, check] = await Promise.all([cancel.boundingBox(), accept.boundingBox()]);
  const scale = x!.height / assets.placement.size[1];
  expect(x!.width).toBeCloseTo(63 * scale, 1);
  expect(check!.x - x!.x).toBeCloseTo(93 * scale, 1);
  expect(check!.y).toBe(x!.y);
  for (const button of [cancel, accept])
    await expect(button).toHaveCSS('background-image', /editor-placement\.png/);
  const arrows = () =>
    page.evaluate(() =>
      window.__game.scene.placementArrows
        .filter((image) => image.visible)
        .map((image) => [image.frame.name, image.displayOriginX, image.displayOriginY]),
    );
  expect(await arrows()).toEqual(
    assets['placement-arrows'].source.map(({ bounds }, i) => [i, -bounds[0], -bounds[1]]),
  );
  await page.screenshot({ path: `output/menu-evidence/placement-19/${browserName}-touch.png` });
  await cancel.tap();
  await expect(pair).toBeHidden();
  await expect.poll(arrows).toEqual([]);
  expect(await inventory()).toEqual([2, 500000]);

  await page.locator('.shop-btn').tap();
  await page.locator('[data-action="tab:Resources"]').tap();
  await preview();
  await accept.tap();
  await expect(pair).toBeHidden();
  await expect.poll(arrows).toEqual([]);
  expect(await inventory()).toEqual([3, 499850]);
  expect(
    await page.evaluate(() =>
      window.__game.model.state.buildings.find((building) => building.kind === 'goldmine'),
    ),
  ).toMatchObject({ x: 10, y: 12 });
});
