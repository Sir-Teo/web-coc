import { expect, test, type Page } from '@playwright/test';
import layout from '../../reference/hud/building-items-19.json' with { type: 'json' };
import { openVillage } from './open-village';

const proof = 'output/menu-evidence/building-items-19';
test.use({
  viewport: { width: 390, height: 650 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(Date.now());
  await openVillage(page, 'tap');
});

async function checkButtons(page: Page, name: string) {
  const buttons = page.locator('.building-item');
  await buttons.first().waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  for (const [width, height] of [
    [390, 650],
    [320, 480],
    [568, 320],
    [844, 390],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    const results = await buttons.evaluateAll(async (buttons) => {
      await Promise.all(buttons.map((b) => b.querySelector('img')!.decode()));
      await new Promise(requestAnimationFrame);
      return buttons.map((button) => {
        const box = button.getBoundingClientRect();
        const scale = box.width;
        const rect = (selector: string) => {
          const r = button.querySelector(selector)!.getBoundingClientRect();
          return [r.x - box.x, r.y - box.y, r.right - box.x, r.bottom - box.y].map(
            (v) => v / scale - 0.5,
          );
        };
        const caption = button.querySelector('.item-slots > span:last-child')!;
        return {
          role: button.getAttribute('data-item-role')!,
          size: scale,
          height: box.height,
          icon: rect('.inventory-icon'),
          amount: rect('b'),
          caption: rect('.item-slots > span:last-child'),
          label: caption.textContent,
          overflow: caption.scrollHeight - caption.clientHeight,
          reachable: button.contains(
            document.elementFromPoint(box.x + scale / 2, box.y + scale / 2),
          ),
        };
      });
    });
    await page.screenshot({ path: `${proof}/${name}-${width}.png` });
    const clipped = await page.locator('.building-menu').evaluate((menu) => {
      const rect = menu.getBoundingClientRect();
      return [...menu.querySelectorAll('.context-actions button')]
        .filter((button) => {
          const b = button.getBoundingClientRect();
          return b.top < rect.top - 1 || b.bottom > rect.bottom + 1;
        })
        .map((button) => button.getAttribute('data-action'));
    });
    expect(clipped, `${width} ${name}`).toEqual([]);
    for (const item of results) {
      const action = layout.actions[item.role as keyof typeof layout.actions];
      const variant = width <= 700 || height <= 550 ? action.phone : action.standard;
      expect(item.label).toBe(action.label);
      expect(item.size).toBeGreaterThanOrEqual(44);
      expect(item.height).toBeCloseTo(item.size, 0);
      expect(item.overflow).toBeLessThanOrEqual(1);
      expect(item.reachable).toBeTruthy();
      for (const slot of ['icon', 'amount', 'caption'] as const)
        item[slot].forEach((v, i) =>
          expect(
            Math.abs(v * variant.size - variant[slot][i]),
            `${width} ${item.role} ${slot}`,
          ).toBeLessThan(0.5),
        );
    }
  }
  await page.setViewportSize({ width: 390, height: 650 });
}

test('storage Fill returns to its source, rejects a changed payout and persists one Rune', async ({
  page,
}) => {
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.selected = m.state.buildings.find((b) => b.kind === 'goldstorage')!.id;
    m.state.gold = m.resourceCap('gold') - 99;
    m.addMagicItem('rune-of-gold');
    m.changed();
    hud.render();
  });
  const fill = page.locator('[data-item-role="fill"]');
  const confirm = page.locator('.inventory-confirm');
  const wallet = () =>
    page.evaluate(() => {
      const { model: m } = window.__game;
      return [m.magicItemCount('rune-of-gold'), m.resourceCap('gold') - m.state.gold];
    });
  await checkButtons(page, 'storage');
  await fill.tap();
  await expect(page.locator('.inventory-question')).toContainText('99');
  await page.locator('.inventory-review footer button').evaluateAll(async (buttons) => {
    await Promise.all(
      buttons.map((button) => {
        const image = new Image();
        image.src =
          getComputedStyle(button).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1] ?? '';
        return image.decode();
      }),
    );
  });
  await page.screenshot({ path: `${proof}/almost-full.png` });
  await page.keyboard.press('Escape');
  await expect(fill).toBeFocused();
  expect(await wallet()).toEqual([1, 99]);
  await fill.tap();
  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.state.gold--;
    m.changed();
  });
  await expect(confirm).toBeDisabled();
  await page.locator('.inventory-cancel').tap();
  expect(await wallet()).toEqual([1, 100]);
  await fill.tap();
  await confirm.tap();
  await expect(fill).toHaveCount(0);
  await expect(page.locator('.building-menu')).toBeVisible();
  expect(await wallet()).toEqual([0, 0]);
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await wallet()).toEqual([0, 0]);
});

test('producer Potion uses no Gems and can extend while the Hammer stays available', async ({
  page,
}) => {
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
    m.townhall!.level = 10;
    mine.level = 5;
    m.state.buildings.push({ ...mine, id: m.state.nextId++, x: 26, y: 23 });
    m.selected = mine.id;
    m.state.gems = 25;
    m.state.elixir = m.upgradeCost(mine);
    m.addMagicItem('resource-potion', 2);
    m.addMagicItem('hammer-of-building');
    m.changed();
    hud.render();
  });
  const boost = page.locator('[data-item-role="resources"]');
  await expect(boost.locator('b')).toHaveText('2');
  await expect(page.locator('[data-item-role="upgrade"]')).toHaveCount(1);
  await expect(page.locator('[data-collector-boost="all"]')).toHaveCount(1);
  await checkButtons(page, 'producer');
  await boost.tap();
  await page.locator('.inventory-confirm').tap();
  await expect(boost.locator('b')).toHaveText('1');
  await boost.tap();
  await expect(page.locator('.inventory-confirm')).toHaveText('Extend');
  await page.locator('.inventory-confirm').tap();
  expect(
    await page.evaluate(() => {
      const { model: m } = window.__game;
      return [m.state.gems, m.magicItemCount('resource-potion'), m.boostLeft('resources')];
    }),
  ).toEqual([25, 0, 172800]);
});

test('Builder Potion reviews the running work and leaves its Book intact', async ({ page }) => {
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
    m.state.elixir = 100000;
    m.upgrade(mine.id);
    m.selected = mine.id;
    m.addMagicItem('builder-potion');
    m.addMagicItem('book-of-building');
    m.changed();
    hud.render();
  });
  const boost = page.locator('[data-item-role="builders"]');
  await expect(page.locator('[data-item-role="finish"]')).toHaveCount(1);
  await checkButtons(page, 'builder');
  await boost.tap();
  await expect(page.locator('[data-potion-estimate]')).toContainText('Gold Mine');
  await page.keyboard.press('Escape');
  await expect(boost).toBeFocused();
  await boost.tap();
  await page.locator('[data-action="confirm-work-potion"]').tap();
  await expect(boost).toHaveCount(0);
  expect(
    await page.evaluate(() => {
      const { model: m } = window.__game;
      return [
        m.magicItemCount('builder-potion'),
        m.boostLeft('builders'),
        m.magicItemCount('book-of-building'),
      ];
    }),
  ).toEqual([0, 3600, 1]);
});

test('the producer Potion counts all working resource types and rejects a changed roster', async ({
  page,
}) => {
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, hud } = window.__game;
    m.townhall!.level = 10;
    m.state.buildings = m.state.buildings.filter(
      (b) => !['goldmine', 'collector', 'darkdrill'].includes(b.kind),
    );
    const mine = makeBuilding(m.state.nextId++, 'goldmine', 5, 5);
    const pump = makeBuilding(m.state.nextId++, 'collector', 10, 5);
    const drill = makeBuilding(m.state.nextId++, 'darkdrill', 15, 5);
    const busy = makeBuilding(m.state.nextId++, 'goldmine', 20, 5);
    busy.upgradeEnd = m.clock + 600000;
    m.state.buildings.push(mine, pump, drill, busy);
    m.selected = mine.id;
    m.addMagicItem('resource-potion');
    m.changed();
    hud.render();
  });
  const control = page.locator('[data-item-role="resources"]');
  await control.tap();
  await expect(page.locator('.inventory-question')).toContainText(
    'Double the production of all 3 collectors for 24h?',
  );
  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.state.buildings.find((b) => b.kind === 'darkdrill')!.upgradeEnd = m.clock + 30000;
    m.changed();
  });
  await expect(page.locator('.inventory-confirm')).toBeDisabled();
  await page.locator('.inventory-confirm').dispatchEvent('click');
  expect(await page.evaluate(() => window.__game.model.magicItemCount('resource-potion'))).toBe(1);
  await page.locator('.inventory-cancel').tap();
  await control.tap();
  await expect(page.locator('.inventory-question')).toContainText('all 2 collectors');
  await page.locator('.inventory-confirm').tap();
  await expect(page.locator('[data-collector-boost="active"]')).toContainText('24h');
  expect(await page.evaluate(() => window.__game.model.magicItemCount('resource-potion'))).toBe(0);
});
