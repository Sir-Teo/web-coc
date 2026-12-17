import { expect, test, type Page } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, reducedMotion: 'reduce' });
const dir = 'output/menu-evidence/treasury-deposit';

async function prepare(page: Page, level: number, full = false) {
  await openVillage(page, 'tap');
  await page.evaluate(
    async ({ level, full }) => {
      const { makeBuilding } = await import('/src/game/model.ts');
      const { model: m } = window.__game;
      m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 22, 4, 2));
      m.townhall!.level = level;
      m.state.gold = m.state.elixir = m.state.dark = 0;
      m.state.treasury = full
        ? m.treasuryCapacity
        : { gold: m.treasuryCapacity.gold - 1500, elixir: 1200, dark: 0 };
      m.state.starBonus = { stars: 5, readyAt: 0 };
      m.changed();
    },
    { level, full },
  );
}

async function claim(page: Page) {
  await page.locator('.village-profile').tap();
  await page.locator('[data-action="star-bonus"]').tap();
  await expect(page.locator('#star-bonus-receipt')).toBeVisible();
  await expect(page.locator('.treasury-deposit')).toHaveCount(0);
}

test('manual payout shows the capped balances once and preserves the live Gem shortcut', async ({
  page,
}) => {
  await prepare(page, 2);
  await claim(page);
  await expect(page.locator('#star-bonus-receipt + p')).toContainText('Only part of the reward fit');
  await page.locator('.modal [data-action="close"]').tap();
  const tray = page.locator('.treasury-deposit');
  await expect(tray).toHaveAttribute('data-variant', 'small');
  await expect(tray.locator('b')).toHaveText(['200,000', '6,200']);
  await expect(tray.locator('[data-balance="gold"] .resource-fill')).toHaveCSS(
    'transform',
    'matrix(1, 0, 0, 1, 0, 0)',
  );
  expect(await tray.evaluate((el) => el.getAnimations().length)).toBe(0);
  await expect(page.locator('.resource-bar.gems')).toBeVisible();
  await expect(page.locator('.resource-bar.gold')).toBeHidden();
  await page.screenshot({ path: `${dir}/small.png` });
  await tray.tap();
  await expect(tray).toHaveCount(0);
  await page.evaluate(() => window.__game.hud.render());
  await expect(page.locator('.resource-bar.gold')).toBeVisible();
  await page.locator('[popovertarget="wallet-gold"]').tap();
  await expect(page.locator('#wallet-gold .wallet-treasury')).toHaveText('200,000');
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(0);
});

test('a ladder deposit uses the 47-frame entrance on return and survives a HUD refresh and rotation', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await prepare(page, 8);
  const expected = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.starBonus = { stars: 4, readyAt: 0 };
    m.startLadder();
    for (const b of m.battle!.buildings) m.damage(b, b.hp);
    m.finishBattle();
    hud.render();
    return { balance: m.treasury, taken: m.battleReceipt!.bonus!.deposit!.taken };
  });
  expect(expected.taken.gold).toBe(1500);
  const tray = page.locator('.treasury-deposit');
  await expect(tray).toHaveCount(0);
  await page.locator('.result-modal [data-action="home"]').tap();
  await expect(tray).toHaveAttribute('data-variant', 'large');
  const timing = await tray.evaluate((el) => {
    const effect = el.getAnimations()[0].effect as KeyframeEffect;
    window.__game.hud.render();
    return {
      same: el.isConnected,
      frames: effect.getKeyframes().length,
      duration: effect.getTiming().duration,
    };
  });
  expect(timing).toEqual({ same: true, frames: 47, duration: expect.closeTo((1000 * 46) / 60, 2) });
  await expect(tray.locator('b')).toHaveText(
    ['gold', 'elixir', 'dark'].map((k) => expected.balance[k].toLocaleString('en-US')),
  );
  await tray.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [320, 480],
    [568, 320],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(tray).toBeInViewport({ ratio: 0.99 });
    await expect
      .poll(() =>
        tray.evaluate((el) => {
          const gems = document.querySelector('.resource-bar.gems')!.getBoundingClientRect();
          return Array.from(el.querySelectorAll('.deposit-row')).every((row) => {
            const label = row.querySelector('b')!.getBoundingClientRect();
            const icon = row.querySelector('img')!.getBoundingClientRect();
            return (
              label.left >= row.getBoundingClientRect().left &&
              label.right <= icon.left &&
              icon.right <= innerWidth &&
              icon.bottom <= gems.top
            );
          });
        }),
      )
      .toBe(true);
    const edges = await tray
      .locator('.deposit-row img')
      .evaluateAll((icons) => icons.map((i) => i.getBoundingClientRect().right));
    expect(Math.max(...edges) - Math.min(...edges)).toBeLessThan(1);
    await page.screenshot({ path: `${dir}/large-${width}.png` });
  }
  await page.keyboard.press('Escape');
  await expect(tray).toHaveCount(0);
  await expect(page.locator('.resource-bar.dark')).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.treasury)).toEqual(expected.balance);
});

test('a full Treasury cannot produce a false deposit', async ({ page }) => {
  await prepare(page, 8, true);
  await claim(page);
  await expect(page.locator('#star-bonus-receipt + p')).toContainText('No resources were banked');
  await expect(page.locator('#toast')).toContainText('The Treasury was full');
  await page.keyboard.press('Escape');
  await expect(page.locator('.modal')).toHaveCount(0);
  await expect(page.locator('.treasury-deposit')).toHaveCount(0);
});

test('collecting before leaving the receipt cancels a stale announcement', async ({ page }) => {
  await prepare(page, 2);
  await claim(page);
  await page.locator('[data-action="bonus-treasury"]').click();
  await page.locator('[data-action="treasury-collect"]').click();
  await page.locator('.modal [data-action="close"]').click();
  if (await page.locator('.modal').count()) await page.keyboard.press('Escape');
  await expect(page.locator('.modal')).toHaveCount(0);
  await expect(page.locator('.treasury-deposit')).toHaveCount(0);
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBeGreaterThan(0);
});

test('the deposit clears itself and replaying the battle never pays or announces it again', async ({
  page,
}) => {
  await prepare(page, 8);
  const before = await page.evaluate(() => {
    const { model: m, hud, scene } = window.__game;
    scene.paused = true;
    m.state.starBonus = { stars: 4, readyAt: 0 };
    m.state.army.swordsman = 10;
    m.startLadder();
    m.activeTroop = 'swordsman';
    m.deploy(2, 2);
    for (let i = 0; i < 40; i++) m.step(0.05);
    for (const b of m.battle!.buildings) m.damage(b, b.hp);
    m.finishBattle();
    hud.render();
    m.returnHome();
    hud.render();
    return m.treasury;
  });
  const tray = page.locator('.treasury-deposit');
  await expect(tray).toBeVisible();
  await expect(tray).toHaveCount(0);
  const after = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    if (!m.startReplay(m.state.raidLog![0].id)) throw Error('Replay failed to start');
    hud.render();
    for (let i = 0; i < 100 && !m.battle!.finished; i++) m.step(0.05);
    hud.render();
    m.returnHome();
    hud.render();
    return m.treasury;
  });
  expect(after).toEqual(before);
  await expect(tray).toHaveCount(0);
});
