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
  for (const [name, title] of [['Magic Items', 'Magic items'], ["Chief's Journey", "Chief's Journey"]]) {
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
  await page.evaluate(() => { window.__game.model.returnHome(); window.__game.scene.sync(); });
  await expect.poll(() => terrain(page)).toBe('home-scenery-magic');
});
