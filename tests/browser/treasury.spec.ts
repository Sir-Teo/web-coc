import { test, expect } from '@playwright/test';

for (const [width, height] of [
  [390, 844],
  [1440, 960],
])
  test(`the Clan Castle's Treasury banks the Star Bonus and collects at ${width}px`, async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('[data-action="skip-tutorial"]').click();
    const castle = await page.evaluate(async () => {
      const { makeBuilding } = await import('/src/game/model.ts');
      const { model: m, hud } = window.__game;
      const castle = makeBuilding(m.state.nextId++, 'clancastle', 22, 4, 2);
      m.state.buildings.push(castle);
      m.state.gold = m.state.elixir = 0;
      // A Town Hall 2 bonus pays 5,000 × 4 each. Only Gold will hit the cap.
      m.townhall!.level = 2;
      m.state.treasury = { gold: 180000, elixir: 0, dark: 0 };
      m.state.starBonus = { stars: 5, readyAt: 0, boostUntil: m.clock + 50 * 3600_000 };
      m.changed();
      hud.show('achievements');
      return castle.id;
    });
    const card = page.locator('.star-bonus');
    await expect(card).toContainText('4× Town Hall boost');
    await expect(card).toContainText('banked in the Clan Castle’s Treasury');
    await card.locator('[data-action="star-bonus"]').click();
    const banked = await page.evaluate(() => window.__game.model.treasury);
    expect(banked.gold).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(0);
    await page.locator('[data-action="close"]').click();

    await page.evaluate((id) => {
      const m = window.__game.model;
      m.selected = id;
      m.changed();
    }, castle);
    const open = page.locator('.building-context [data-action="treasury"]');
    await expect(open).toBeVisible();
    expect(banked).toEqual({ gold: 200000, elixir: 20000, dark: 0 });
    await expect(open.locator('.notification')).toHaveCount(1);
    await open.click();
    const panel = page.locator('.treasury-body');
    await expect(panel.locator('[data-treasury="gold"]')).toContainText(
      `${banked.gold.toLocaleString('en-US')} / `,
    );
    // Dark Elixir has no Treasury room before Town Hall 7.
    await expect(panel.locator('[data-treasury="dark"]')).toHaveCount(0);
    await page.screenshot({ path: `output/playtest/treasury-${width}-${browserName}.png` });
    const collect = page.locator('[data-action="treasury-collect"]');
    await expect(collect).toBeInViewport();
    expect((await collect.boundingBox())!.height).toBeGreaterThanOrEqual(40);
    await collect.click();
    const after = await page.evaluate(() => {
      const m = window.__game.model;
      return {
        gold: m.state.gold,
        cap: m.resourceCap('gold'),
        left: m.treasury.gold,
        wealth: m.state.achievements?.counts.war_loot ?? 0,
      };
    });
    expect(after.gold).toBe(Math.min(banked.gold, after.cap));
    expect(after.left).toBe(banked.gold - after.gold);
    expect(after.wealth).toBe(after.gold);
    // The panel redraws with what is left; nothing scrolls sideways at phone width.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });

test('a completed ladder Star Bonus is visible in the Treasury without a claim', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m } = window.__game;
    m.townhall!.level = 8;
    const castle = makeBuilding(m.state.nextId++, 'clancastle', 22, 4, 2);
    m.state.buildings.push(castle);
    m.state.starBonus = { stars: 4, readyAt: 0 };
    m.startLadder();
    for (const building of m.battle!.buildings) m.damage(building, building.hp);
    m.finishBattle();
    m.returnHome();
    m.selected = castle.id;
    m.changed();
  });
  await page.locator('.building-context [data-action="treasury"]').click();
  await expect(page.locator('[data-treasury="gold"]')).toContainText('400,000 /');
  await expect(page.locator('[data-action="treasury-collect"]')).toBeEnabled();
});

test('a stacked Star Bonus pays twice from ladder results and then starts its cooldown', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { STAR_BONUS_COOLDOWN } = await import('/src/game/leagues.ts');
    const { model: m } = window.__game;
    m.townhall!.level = 8;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'clancastle', 22, 4, 2));
    m.state.starBonus = { stars: 7, readyAt: m.clock - STAR_BONUS_COOLDOWN };
    m.changed();
  });
  await page.locator('[data-action="achievements"]').first().click();
  await expect(page.locator('[data-star-bonus-status]')).toContainText('Next bonus stacked');
  await page.screenshot({ path: 'output/playtest/star-bonus-stacked.png', animations: 'disabled' });
  await page.locator('.modal [data-action="close"]').click();

  const result = await page.evaluate(async () => {
    const { STAR_BONUS_COOLDOWN } = await import('/src/game/leagues.ts');
    const { model: m } = window.__game;
    const finish = () => {
      m.startLadder();
      for (const b of m.battle!.buildings) m.damage(b, b.hp);
      m.finishBattle();
      m.returnHome();
    };
    const at = m.clock;
    finish();
    const first = m.treasury.gold;
    finish();
    const second = m.treasury.gold;
    finish();
    m.selected = m.clanCastle!.id;
    m.changed();
    return {
      first,
      second,
      third: m.treasury.gold,
      onCooldown: m.starBonus.readyAt === at + STAR_BONUS_COOLDOWN,
    };
  });
  expect(result.first).toBeGreaterThan(0);
  expect(result.second).toBeGreaterThan(result.first);
  expect(result.third).toBe(result.second);
  expect(result.onCooldown).toBe(true);
  await page.locator('.building-context [data-action="treasury"]').click();
  await expect(page.locator('[data-treasury="gold"]')).toContainText(
    `${result.second.toLocaleString('en-US')} /`,
  );
});
