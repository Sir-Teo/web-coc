import source from '../../reference/hud/battle-log-19.json' with { type: 'json' };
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
    if (width === 1200) {
      const modal = page.locator('[data-panel="battle-log"]');
      const { assets, slots, text, labels } = source;
      const box = (await modal.boundingBox())!;
      const title = modal.locator('#modal-title');
      await expect(title).toHaveText(labels.BATTLE_LOG_OFFENSE);
      await expect(title).toHaveCSS('font-size', text.tab.fontSize + 'px');
      for (const [selector, slot, art] of [
        ['.panel-heading', slots.tab2, assets.tab],
        ['.close-btn', slots.close_button, assets.close],
      ] as const) {
        const b = (await modal.locator(selector).boundingBox())!;
        expect([b.width, b.height]).toEqual(art.size);
        expect(b.x - box.x).toBeCloseTo(slot.x + art.origin[0] - assets.frame.origin[0], 0);
        expect(b.y - box.y).toBeCloseTo(slot.y + art.origin[1] - assets.frame.origin[1], 0);
      }
      const practice = page.locator('.raid-record').nth(1);
      const entry = (await practice.locator('.raid-entry').boundingBox())!;
      expect([entry.width, entry.height]).toEqual(assets.row.size);
      for (const [selector, slot] of [
        ['[data-action^="replay:"]', source.row.button_replay],
        ['[data-action^="log-stats:"]', source.row.button_stats],
      ] as const) {
        const b = (await practice.locator(selector).boundingBox())!;
        expect([b.width, b.height]).toEqual(assets.button.size);
        expect(b.x - entry.x + b.width / 2).toBeCloseTo(slot.x - assets.row.origin[0], 0);
        expect(b.y - entry.y + b.height / 2).toBeCloseTo(slot.y - assets.row.origin[1], 0);
      }
      for (const [index, star] of Object.values(source.stars).entries()) {
        const b = (await row.locator('.raid-score img').nth(index).boundingBox())!;
        const origin = (await row.locator('.raid-entry').boundingBox())!;
        expect(b.width).toBe(assets.star.size[0]);
        expect(
          Math.abs(
            b.x - origin.x + b.width / 2 - source.row.stars.x - star.x + assets.row.origin[0],
          ),
        ).toBeLessThan(1);
        expect(
          Math.abs(
            b.y - origin.y + b.height / 2 - source.row.stars.y - star.y + assets.row.origin[1],
          ),
        ).toBeLessThan(1);
      }
    }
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

test('the attack history tab stays clear of Back and the file picker when opened from Battle', async ({
  page,
}) => {
  await openVillage(page, 'tap');
  await page.locator('.attack-btn').tap();
  const log = page.locator('[data-action="campaign-log"]');
  await log.tap();
  const panel = page.locator('[data-panel="battle-log"]');
  await expect(panel).toBeVisible();
  for (const width of [320, 568, 771, 772, 844, 886, 1200]) {
    await page.setViewportSize({ width, height: width === 1200 ? 820 : 390 });
    const overlaps = await panel.evaluate((root) => {
      const parts = [
        ...root.querySelectorAll<HTMLElement>(
          '.modal-header button, .panel-heading, .battle-log-toolbar > *',
        ),
      ];
      const bounds = parts.map((el) => el.getBoundingClientRect());
      return parts
        .filter((el, i) => {
          const a = bounds[i];
          return (
            el.scrollWidth > el.clientWidth + 1 ||
            bounds
              .slice(i + 1)
              .some(
                (b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
              )
          );
        })
        .map((el) => el.className || el.tagName);
    });
    expect(overlaps, String(width)).toEqual([]);
  }
  await panel.locator('.panel-back-btn').tap();
  await expect(log).toBeFocused();
});
