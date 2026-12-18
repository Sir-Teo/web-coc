import { test, expect, type Page } from '@playwright/test';
import standard from '../../reference/hud/building-menu-19.json' with { type: 'json' };
import phone from '../../reference/hud/phone-building-menu-19.json' with { type: 'json' };
import prices from '../../reference/hud/action-prices-19.json' with { type: 'json' };
test.use({ hasTouch: true });

async function selectWall(page: Page) {
  const point = await page.evaluate(async () => {
    const { scene, model } = window.__game;
    const w = model.state.buildings.find((b) => b.kind === 'wall' && b.x === 11 && b.y === 19)!;
    scene.cameras.main.centerOn(896 + (w.x - w.y) * 32, 112 + (w.x + w.y + 1) * 16);
    scene.clampCamera();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return scene.screenFor(w.x + 0.5, w.y + 0.5);
  });
  await page.touchscreen.tap(point.x, point.y);
  await expect(page.locator('.wall-context h2')).toHaveText('Wall');
  await expect
    .poll(() =>
      page
        .locator('.wall-context .context-art')
        .evaluate((im: HTMLImageElement) => im.complete && im.naturalWidth > 0),
    )
    .toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 8;
    // Enough for the rows below; the starter village holds 750 of each.
    m.state.gold = m.state.elixir = 2_000_000;
    m.changed();
  });
});

test('a touched wall selects its connected row, upgrades it instantly and survives reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => window.__game.scene.cameras.main.width === 390);
  await selectWall(page);
  await expect(page.locator('[data-action="wall-row"]')).toHaveAttribute('data-face', 'select_more');
  await page.locator('[data-action="wall-row"]').tap();
  const before = await page.evaluate(() => {
    const m = window.__game.model,
      ids = m.selectedWalls.map((b) => b.id);
    return { ids, gold: m.state.gold, cost: m.wallUpgradeQuote(ids, 'gold').cost, busy: m.busy };
  });
  expect(before.ids).toHaveLength(5);
  await expect(page.locator('.wall-context h2')).toHaveText('5 Walls');
  await expect(page.locator('[data-action="wall-upgrade:gold"]')).toHaveAttribute('data-face', 'upgrade_multi');
  await expect(page.locator('[data-action="wall-single"]')).toHaveCount(1);
  await page.screenshot({ path: `output/playtest/wall-row-phone-${test.info().project.name}.png` });
  await page.locator('[data-action="wall-upgrade:gold"]').tap();
  const after = await page.evaluate((ids) => {
    const m = window.__game.model;
    return {
      gold: m.state.gold,
      busy: m.busy,
      walls: m.state.buildings
        .filter((b) => ids.includes(b.id))
        .map((b) => ({ level: b.level, timer: !!b.upgradeEnd })),
    };
  }, before.ids);
  expect(after.gold).toBe(before.gold - before.cost);
  expect(after.busy).toBe(before.busy);
  expect(after.walls).toEqual(Array(5).fill({ level: 3, timer: false }));
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(
    await page.evaluate(
      (ids) =>
        window.__game.model.state.buildings.filter((b) => ids.includes(b.id)).map((b) => b.level),
      before.ids,
    ),
  ).toEqual(Array(5).fill(3));
  expect(await page.evaluate(() => window.__game.model.selectedWalls)).toEqual([]);
});

test('same-level controls use storage capacity and wait for a free builder', async ({ page }) => {
  await selectWall(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gold = m.upgradeCost(m.selectedWalls[0]) * 11;
    m.state.elixir = 0;
    m.changed();
  });
  await page.locator('[data-action="wall-count:10"]').tap();
  await expect(page.locator('.wall-context h2')).toHaveText('11 Walls');
  await expect(page.locator('[data-action="wall-count:1"]')).toBeEnabled();
  await page.locator('[data-action="wall-count:-10"]').tap();
  await expect(page.locator('.wall-context h2')).toHaveText('Wall');
  await page.locator('[data-action="wall-count:10"]').tap();
  const ids = await page.evaluate(() => {
    const m = window.__game.model;
    for (const b of m.state.buildings.filter((b) => b.kind === 'cannon'))
      b.upgradeEnd = m.clock + 3600000;
    m.changed();
    return m.selectedWalls.map((b) => b.id);
  });
  await expect(page.locator('[data-action="wall-upgrade:gold"]')).toBeDisabled();
  await expect(page.locator('.wall-note')).toContainText('free builder');
  await page.evaluate(() => {
    const m = window.__game.model;
    delete m.state.buildings.find((b) => b.kind === 'cannon')!.upgradeEnd;
    m.changed();
  });
  await page.locator('[data-action="wall-upgrade:gold"]').tap();
  expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(0);
  expect(
    await page.evaluate(
      (ids) =>
        window.__game.model.state.buildings.filter((b) => ids.includes(b.id)).map((b) => b.level),
      ids,
    ),
  ).toEqual(Array(11).fill(3));
});

test('selects beyond the wallet and uses the existing gem shortfall for the batch', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await selectWall(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gold = 0;
    m.changed();
  });
  await page.getByRole('button', { name: 'Add 1 wall', exact: true }).tap();
  const before = await page.evaluate(() => {
    const m = window.__game.model;
    return { ids: m.selectedWalls.map((wall) => wall.id), gems: m.state.gems };
  });
  await page.getByRole('button', { name: 'Upgrade 2 walls with gold' }).tap();
  const buy = page.locator('[data-action="shortfall-buy"]');
  await expect(buy).toBeEnabled();
  await page.screenshot({ path: 'output/playtest/wall-storage-shortfall.png' });
  const gems = await page.evaluate(() => window.__game.model.shortfallOffer!.gems);
  await buy.tap();
  expect(
    await page.evaluate((ids) => {
      const m = window.__game.model;
      return {
        levels: ids.map((id) => m.state.buildings.find((b) => b.id === id)!.level),
        gold: m.state.gold,
        gems: m.state.gems,
      };
    }, before.ids),
  ).toEqual({ levels: [3, 3], gold: 0, gems: before.gems - gems });
});

test('mixed rows disclose capped walls and unlock elixir after every piece reaches level four', async ({
  page,
}) => {
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.elixir = 200000; // Four eligible pieces cost 110,000 on the second upgrade.
    const row = m.state.buildings
      .filter((b) => b.kind === 'wall' && b.y === 19 && b.x <= 12)
      .sort((a, b) => a.x - b.x);
    row.forEach((b, i) => {
      b.level = [4, 4, 3, 8, 4][i];
      b.hp = b.maxHp = 500 * (1 + (b.level - 1) * 0.25);
    });
    m.changed();
  });
  await selectWall(page);
  await expect(page.locator('[data-action="wall-row"]')).toHaveAttribute('data-face', 'select_more');
  await page.locator('[data-action="wall-row"]').tap();
  await expect(page.locator('[data-action="wall-upgrade:elixir"]')).toHaveCount(0);
  await expect(page.locator('.wall-note')).toContainText('4 of 5 walls');
  await page.locator('[data-action="wall-upgrade:gold"]').tap();
  await expect(page.locator('[data-action="wall-upgrade:elixir"]')).toBeEnabled();
  const before = await page.evaluate(() => {
    const m = window.__game.model;
    return {
      elixir: m.state.elixir,
      cost: m.wallUpgradeQuote(
        m.selectedWalls.map((b) => b.id),
        'elixir',
      ).cost,
    };
  });
  await page.locator('[data-action="wall-upgrade:elixir"]').tap();
  expect(await page.evaluate(() => window.__game.model.state.elixir)).toBe(
    before.elixir - before.cost,
  );
  expect(
    await page.evaluate(() => window.__game.model.selectedWalls.map((b) => b.level).sort()),
  ).toEqual([5, 6, 6, 6, 8]);
});

test('wall tools keep resource costs and touch controls reachable on narrow and landscape phones', async ({
  page,
}) => {
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gold = m.state.elixir = 1000000;
    for (const b of m.state.buildings.filter((b) => b.kind === 'wall')) {
      b.level = 5;
      b.hp = b.maxHp = 1000;
    }
    m.changed();
  });
  for (const [width, height] of [
    [320, 740],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((width) => window.__game.scene.cameras.main.width === width, width);
    await selectWall(page);
    await page.locator('[data-action="wall-count:10"]').tap();
    const card = page.locator('.wall-context');
    for (const action of [
      'wall-upgrade:gold',
      'wall-upgrade:elixir',
      'wall-count:1',
      'wall-count:-1',
      'cancel',
    ]) {
      const button = card.locator(`[data-action="${action}"]`);
      await expect(button).toBeInViewport({ ratio: 1 });
      expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    // Read one DOM snapshot so an economy refresh cannot detach a child between measurements.
    const purchases = await card.locator('.wall-upgrade-actions > button').evaluateAll((buttons) =>
      buttons.map((button) => {
        const rect = button.getBoundingClientRect();
        return {
          left: rect.left,
          right: rect.right,
          children: [...button.querySelectorAll(':scope > span, :scope > small')].map((child) => {
            const content = child.getBoundingClientRect();
            return { left: content.left, right: content.right, width: content.width };
          }),
        };
      }),
    );
    expect(purchases).toHaveLength(2);
    for (const purchase of purchases) {
      expect(purchase.children).toHaveLength(2);
      for (const content of purchase.children) {
        expect(content.width).toBeGreaterThan(0);
        expect(content.left).toBeGreaterThanOrEqual(purchase.left);
        expect(content.right).toBeLessThanOrEqual(purchase.right);
      }
    }
    const box = (await card.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (height > 600)
      expect(box.y).toBeGreaterThan(
        (await page.locator('.resources').boundingBox())!.y +
          (await page.locator('.resources').boundingBox())!.height,
      );
    await page.screenshot({
      path: `output/playtest/wall-tools-${width}-${test.info().project.name}.png`,
    });
    await card.locator('[data-action="cancel"]').tap();
    await expect(card).toHaveCount(0);
  }
});

test('the Info panel upgrades only its displayed wall when a row is selected', async ({ page }) => {
  await selectWall(page);
  await expect(page.locator('[data-action="wall-row"]')).toHaveAttribute('data-face', 'select_more');
  await page.locator('[data-action="wall-row"]').tap();
  const before = await page.evaluate(() => {
    const m = window.__game.model;
    const anchor = m.selectedWalls.find((b) => b.id === m.selected)!;
    return {
      id: anchor.id,
      cost: m.upgradeCost(anchor),
      gold: m.state.gold,
      walls: m.selectedWalls.map((b) => ({ id: b.id, level: b.level })),
    };
  });
  await page.locator('.wall-context').getByRole('button', { name: 'Info', exact: true }).tap();
  await expect(page.locator('.info-cost')).toContainText('Instant');
  await page.locator(`[data-action="wall-info-upgrade:${before.id}"]`).tap();
  const after = await page.evaluate(
    (ids) => {
      const m = window.__game.model;
      return {
        gold: m.state.gold,
        walls: m.state.buildings
          .filter((b) => ids.includes(b.id))
          .map((b) => ({ id: b.id, level: b.level })),
      };
    },
    before.walls.map((b) => b.id),
  );
  expect(after.gold).toBe(before.gold - before.cost);
  expect(after.walls).toEqual(
    before.walls.map((b) => ({ ...b, level: b.level + Number(b.id === before.id) })),
  );
});

test('phone Wall Ring upgrades work with every builder busy while resource upgrades stay blocked', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const m = window.__game.model;
    const wall = m.state.buildings.find((b) => b.kind === 'wall' && b.x === 11 && b.y === 19)!;
    wall.level = 4;
    for (const b of m.state.buildings.filter((b) => b.kind === 'cannon')) {
      b.upgradeStart = m.clock;
      b.upgradeEnd = m.clock + 3600000;
    }
    m.addMagicItem('wall-ring', 1);
    m.changed();
  });
  await selectWall(page);
  const before = await page.evaluate(() => {
    const m = window.__game.model;
    return {
      gold: m.state.gold,
      elixir: m.state.elixir,
      busy: m.busy,
      builders: m.builders,
      id: m.selected,
    };
  });
  expect(before.busy).toBe(before.builders);
  await expect(page.locator('[data-action="wall-upgrade:gold"]')).toBeDisabled();
  await expect(page.locator('[data-action="wall-upgrade:elixir"]')).toBeDisabled();
  const ring = page.locator(`[data-action="wall-ring:${before.id}"]`);
  await expect(ring).toBeEnabled();
  await ring.tap();
  await expect
    .poll(() =>
      page.evaluate((id) => {
        const m = window.__game.model,
          wall = m.state.buildings.find((b) => b.id === id)!;
        return {
          level: wall.level,
          rings: m.magicItemCount('wall-ring'),
          gold: m.state.gold,
          elixir: m.state.elixir,
          busy: m.busy,
        };
      }, before.id),
    )
    .toEqual({ level: 5, rings: 0, gold: before.gold, elixir: before.elixir, busy: before.busy });
  await page.screenshot({ path: `output/playtest/wall-ring-busy-builders-${browserName}.png` });
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(
    await page.evaluate((id) => {
      const m = window.__game.model;
      return {
        level: m.state.buildings.find((b) => b.id === id)!.level,
        rings: m.magicItemCount('wall-ring'),
      };
    }, before.id),
  ).toEqual({ level: 5, rings: 0 });
});

test('Wall Rings fund a multi-wall upgrade on a phone with no free builders', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gold = m.state.elixir = 0;
    for (const b of m.state.buildings.filter((b) => b.kind === 'cannon')) {
      b.upgradeStart = m.clock;
      b.upgradeEnd = m.clock + 3600000;
    }
    m.addMagicItem('wall-ring', 2);
    m.changed();
  });
  await selectWall(page);
  await page.getByRole('button', { name: 'Add 1 wall', exact: true }).tap();
  await expect(page.locator('.wall-context h2')).toHaveText('2 Walls');
  const ids = await page.evaluate(() => window.__game.model.selectedWalls.map((wall) => wall.id));
  await expect(page.locator('[data-action="wall-upgrade:gold"]')).toBeDisabled();
  const rings = page.getByRole('button', { name: 'Upgrade with 2 Wall Rings' });
  await expect(rings).toBeEnabled();
  await page.screenshot({ path: 'output/playtest/wall-ring-batch.png' });
  await rings.tap();
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(
    await page.evaluate((ids) => {
      const m = window.__game.model;
      return {
        levels: ids.map((id) => m.state.buildings.find((b) => b.id === id)!.level),
        rings: m.magicItemCount('wall-ring'),
        gold: m.state.gold,
        elixir: m.state.elixir,
      };
    }, ids),
  ).toEqual({ levels: [3, 3], rings: 0, gold: 0, elixir: 0 });
});

test('an open wall offer keeps its quoted pieces when the Town Hall finishes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 650 });
  const now = Date.now();
  await page.clock.setFixedTime(now);
  await page.evaluate((now) => {
    const { model } = window.__game;
    const hall = model.townhall!;
    hall.level = 3;
    hall.upgradeEnd = now + 10000;
    model.state.gold = 100;
    model.state.gems = 100;
    for (const wall of model.state.buildings.filter((b) => b.kind === 'wall')) {
      wall.level = wall.x === 11 && wall.y === 19 ? 2 : 3;
    }
    model.changed();
  }, now);
  await selectWall(page);
  await expect(page.locator('[data-action="wall-row"]')).toHaveAttribute('data-face', 'select_more');
  await page.locator('[data-action="wall-row"]').tap();
  await expect(page.locator('.wall-context h2')).toHaveText('5 Walls');
  await page.locator('[data-action="wall-upgrade:gold"]').tap();
  const buy = page.locator('[data-action="shortfall-buy"]');
  await expect(buy).toHaveAccessibleName('Buy 4,900 Gold for 12 gems');

  await page.clock.setFixedTime(now + 11000);
  await expect.poll(() => page.evaluate(() => window.__game.model.townhallLevel)).toBe(4);
  await expect(buy).toHaveAccessibleName('Buy 4,900 Gold for 12 gems');
  await buy.tap();

  const read = () =>
    page.evaluate(() => {
      const { model } = window.__game;
      return {
        gold: model.state.gold,
        gems: model.state.gems,
        levels: model.state.buildings.filter((b) => b.kind === 'wall').map((b) => b.level),
      };
    });
  const after = await read();
  expect(after.gold).toBe(0);
  expect(after.gems).toBe(88);
  expect(new Set(after.levels)).toEqual(new Set([3]));
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await read()).toEqual(after);
});

test('single and connected wall prices use separate amount and currency slots', async ({
  page,
}, info) => {
  await page.evaluate(() => {
    const { model: m, scene, hud } = window.__game;
    scene.paused = true;
    m.townhall!.level = 18;
    const row = m.state.buildings.filter((b) => b.kind === 'wall' && b.y === 19 && b.x <= 12);
    for (const wall of row) wall.level = 17;
    m.selected = row.find((b) => b.x === 11)!.id;
    hud.render();
  });
  for (const [width, height] of [
    [1280, 800],
    [568, 320],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    for (const multi of [false, true]) {
      if (multi) await page.locator('[data-action="wall-row"]').tap();
      const menu = page.locator('.wall-context');
      await expect(menu).toHaveAttribute('data-wall-row', String(multi));
      await expect(menu.locator('.wall-upgrade-actions [data-quote-state]')).toHaveCount(2);
      const positions = await menu
        .locator('.wall-upgrade-actions [data-quote-state]')
        .evaluateAll((cards) =>
          cards.map((card) => {
            const base = card.getBoundingClientRect();
            const fields = ['.upgrade-amount', '.action-price', ':scope > span:first-child'].map(
              (selector) => {
                const b = card.querySelector(selector)!.getBoundingClientRect();
                return [
                  b.left - base.left,
                  b.top - base.top,
                  b.right - base.left,
                  b.bottom - base.top,
                ];
              },
            );
            const amount = card.querySelector('.upgrade-amount')!;
            const text = document.createRange();
            text.selectNodeContents(amount);
            return {
              amount: amount.textContent,
              face: card.getAttribute('data-face'),
              width: base.width,
              fields,
              clear: text.getBoundingClientRect().right <= base.left + fields[1][0] + 0.5,
            };
          }),
        );
      const sheet = width === 1280 ? standard : phone;
      const key = multi ? 'upgrade_multi' : 'upgrade';
      const face = sheet.faces[key];
      for (const [i, kind] of (['gold', 'elixir'] as const).entries()) {
        const result = positions[i];
        expect(result.amount).toBe(multi ? '30,000,000' : '6,000,000');
        expect(result.face).toBe(key);
        expect(result.clear).toBe(true);
        const frames = prices.assets[kind].frames;
        const currency = frames[face.export as keyof typeof frames];
        const boxes = [
          face.slots.amount.bounds,
          currency.bounds,
          face.slots.TID_BUTTON_UPGRADE.bounds,
        ];
        for (const [field, box] of boxes.entries()) {
          for (const [edge, value] of box.entries()) {
            const offset = result.width * (0.5 + value / sheet.cell);
            expect(Math.abs(result.fields[field][edge] - offset)).toBeLessThan(0.06);
          }
        }
      }
      await menu.screenshot({ path: info.outputPath(`wall-${width}-${multi}.png`) });
      if (multi) {
        await page.locator('[data-action="wall-single"]').tap();
        await expect(menu).toHaveAttribute('data-wall-row', 'false');
      }
    }
  }
});
