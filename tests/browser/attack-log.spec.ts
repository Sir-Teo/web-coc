import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';
test.use({ hasTouch: true, reducedMotion: 'reduce' });
test('attack rows retain their recorded levels, touch targets and stats across five sizes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 820 });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { model: m, hud, scene, game } = window.__game;
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    scene.paused = true;
    game.loop.sleep();
    m.state.army = { ...emptyArmy(), swordsman: 20, archer: 10 };
    m.state.spells = emptySpells();
    m.startBattle(0, true);
    m.activeTroop = 'archer';
    if (!m.deploy(1, 1)) throw Error('Deployment failed');
    m.finishBattle();
    m.returnHome();
    const original = m.state.raidLog[0];
    const raid = {
      ...original,
      id: 10001,
      practice: false,
      catalog: 'goblin-v1',
      index: 0,
      duration: 65,
      deployed: {
        ...emptyArmy(),
        swordsman: 24,
        archer: 40,
        balloon: 7,
        dragon: 1,
        giant: 4,
        wizard: 3,
        goblin: 2,
        healer: 2,
      },
      spells: { ...emptySpells(), lightning: 4, freeze: 1 },
      levels: {
        archer: 7,
        swordsman: 6,
        balloon: 5,
        dragon: 5,
        giant: 5,
        wizard: 6,
        goblin: 4,
        healer: 4,
        lightning: 5,
        freeze: 2,
      },
      result: { ...original.result, stars: 2, destruction: 85, gold: 10234, elixir: 9200 },
      replay: undefined,
    };
    m.state.raidLog = [
      raid,
      original,
      { ...raid, id: 10002, result: { ...raid.result, stars: 0, destruction: 21 } },
    ];
    m.changed();
    hud.render();
  });
  await page.locator('[data-action="battle-log"]').tap();
  const row = page.locator('.raid-record').first(),
    body = page.locator('.battle-log-body');
  const stats = row.getByRole('button', { name: 'Stats' });
  const path = 'output/menu-evidence/attack-log';
  await expect(row.locator('.result-unit')).toHaveCount(10);
  await expect(row.locator('.result-unit[aria-label*="Archer"]')).toHaveAttribute(
    'aria-label',
    /level 7/,
  );
  await body.evaluate(async (el) =>
    Promise.all([...el.querySelectorAll('img')].map((i) => i.decode())),
  );
  for (const [width, height] of [
    [1200, 820],
    [844, 390],
    [568, 320],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await body.evaluate((el) => (el.scrollTop = 0));
    await page.screenshot({ path: `${path}/rows-${width}.png` });
    for (const el of await page.locator('[data-panel="battle-log"] button').all()) {
      await el.scrollIntoViewIfNeeded();
      expect(
        await el.evaluate((e) => {
          const b = e.getBoundingClientRect();
          const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
          return {
            width: b.width >= 44 || b.width,
            height: b.height >= 44 || b.height,
            overflow: Math.max(0, e.scrollWidth - e.clientWidth - 1),
            target: e.contains(hit) || hit?.outerHTML.slice(0, 90),
          };
        }),
        String(width) + ' ' + (await el.getAttribute('data-action')),
      ).toMatchObject({ width: true, height: true, overflow: 0, target: true });
    }
    expect(await body.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await stats.tap();
    await expect(stats).toHaveAttribute('aria-expanded', 'true');
    await expect(row.locator('.raid-stats')).toBeVisible();
    await expect(row.locator('.raid-stats')).toContainText('40 × Archer · Level 7');
    await page.screenshot({ path: `${path}/stats-${width}.png` });
    await stats.tap();
    await expect(row.locator('.raid-stats')).toBeHidden();
  }
});
