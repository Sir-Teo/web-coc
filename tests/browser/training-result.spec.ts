import { test, expect } from '@playwright/test';

test('Balloon Parade shows the supplied army and both result actions at the recorded positions', async ({ page }) => {
  await page.setViewportSize({ width: 1142, height: 644 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 5;
    m.startCampaign(91, false);
  });
  await page.waitForFunction(() => window.__game.model.battle && !window.__game.scene.battleArtPending());
  // The lesson keeps the wallet at the upper right and its score above the tray.
  const hud = page.locator('#hud');
  await expect(hud.locator('.training-field h2')).toHaveText('Balloon Parade');
  expect(await hud.locator('.battle-clock').evaluate(el => getComputedStyle(el).clipPath)).toBe('inset(50%)');
  const positions = [
    [hud.locator('.raid-wallet .gold'), 960, 24],
    [hud.locator('.destruction'), 952, 443],
    [hud.locator('[data-action="troop:balloon"]'), 142, 527],
  ] as const;
  for (const [item, x, y] of positions) {
    const box = (await item.boundingBox())!;
    expect(Math.abs(box.x - x)).toBeLessThanOrEqual(5);
    expect(Math.abs(box.y - y)).toBeLessThanOrEqual(5);
  }
  const samples = await page.evaluateHandle(() => {
    const readings: number[] = [];
    const observer = new MutationObserver(() => {
      const field = document.querySelector('.training-result .raid-result-damage b');
      if (!field) return;
      const amount = Number.parseInt(field.textContent!, 10);
      readings.push(amount);
      if (amount === 100) observer.disconnect();
    });
    observer.observe(document.querySelector('#modal-root')!, { childList: true, characterData: true, subtree: true });
    const m = window.__game.model;
    m.discardRecording();
    m.activeTroop = 'balloon';
    for (let i = 0; i < 27; i++) if (!m.deploy(2.5, 2.5)) throw Error('Balloon deployment failed');
    for (const building of m.battle!.buildings) {
      if (building.kind !== 'wall') m.damage(building, building.hp);
    }
    m.finishBattle();
    return readings;
  });
  const receipt = page.getByRole('dialog', { name: 'Victory' });
  await expect(receipt.locator('.raid-result-damage b')).toHaveText('100%', { timeout: 15_000 });
  const readings = await samples.jsonValue();
  expect(readings[0]).toBe(0);
  expect(readings.some(n => n > 0 && n < 100)).toBe(true);
  const card = receipt.getByRole('img', { name: 'Balloon, level 2, 27 deployed' });
  await expect(card.locator('b')).toHaveText('x27');
  await expect(card.locator('small')).toHaveText('2');
  await expect(receipt.locator('.raid-result-slot')).toHaveCount(0);
  await expect(receipt.locator('.training-result-name')).toHaveText('Balloon Parade');
  const again = receipt.getByRole('button', { name: 'Play Again' });
  const home = receipt.getByRole('button', { name: 'Return Home' });
  // Photographed art bounds in the 1142 × 644 game area, excluding emulator controls.
  for (const [item, bounds] of [
    [card, [550, 360, 47, 63]], [again, [385, 456, 174, 77]], [home, [587, 456, 170, 77]],
  ] as const) {
    const box = (await item.boundingBox())!;
    [box.x, box.y, box.width, box.height].forEach((value, i) => {
      expect(Math.abs(value - bounds[i])).toBeLessThanOrEqual(4);
    });
  }
  const before = await page.evaluate(() => {
    const s = window.__game.model.state;
    return { gold: s.gold, elixir: s.elixir, army: s.army, remaining: s.nativeCampaign!.remaining[91] };
  });
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(again).toBeInViewport({ ratio: 1 });
  await expect(home).toBeInViewport({ ratio: 1 });
  await home.click();
  await expect(receipt).toBeHidden();
  await expect(page.locator('.attack-btn')).toBeVisible();
  expect(await page.evaluate(() => {
    const s = window.__game.model.state;
    return { gold: s.gold, elixir: s.elixir, army: s.army, remaining: s.nativeCampaign!.remaining[91] };
  })).toEqual(before);
});
