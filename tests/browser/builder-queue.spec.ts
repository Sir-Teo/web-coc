import { useDevelopedVillage } from './developed-village';
import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import queue from '../../reference/builder-menu/queue-19.json' with { type: 'json' };

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});
const evidence = 'output/menu-evidence/builder-queue-19';

test('the builder counter points to the queue across rotations and the plus opens the hut', async ({
  page,
}) => {
  await page.clock.setFixedTime(Date.now());
  await openVillage(page, 'tap');
  const counter = page.getByRole('button', { name: /^Builders:/ });
  const plus = page.getByRole('button', { name: 'More builders', exact: true });
  const panel = page.getByRole('dialog', { name: 'Builders' });
  await expect(counter.locator('img')).toHaveAttribute('src', '/' + queue.assets.worker.path);
  await expect(page.locator('[data-hud-face="log"]')).toHaveAttribute(
    'src',
    '/' + queue.assets.log.path,
  );
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
    mine.upgradeStart = m.clock - 60000;
    mine.upgradeEnd = m.clock + 60000;
    m.changed();
    hud.render();
  });
  await page.screenshot({ path: evidence + '/hud844.png' });
  await counter.tap();
  await expect(panel.locator('progress')).toHaveAttribute('value', '50');
  await page.evaluate(async (assets) => {
    await Promise.all(
      Object.values(assets).map((a) => {
        const im = new Image();
        im.src = '/' + a.path;
        return im.decode();
      }),
    );
  }, queue.assets);
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [320, 568],
    [568, 320],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const counter = document.querySelector('.worker-count')!.getBoundingClientRect();
          const el = document.querySelector('[data-panel="builders"]')!;
          const panel = el.getBoundingClientRect();
          const tip =
            panel.left + parseFloat(getComputedStyle(el, '::before').borderLeftWidth) + 14;
          return Math.abs(tip - counter.left - counter.width / 2);
        }),
      )
      .toBeLessThan(2);
    await page.evaluate(async () => {
      const game = window.__game.game;
      await new Promise<void>((resolve) => game.events.once('postrender', resolve));
    });
    await page.screenshot({ path: evidence + '/queue' + width + '.png' });
  }
  await page.keyboard.press('Escape');
  await expect(counter).toBeFocused();
  await plus.tap();
  await expect(page.locator('[data-action="build:builder"]')).toBeInViewport({ ratio: 0.8 });
  await page.locator('[data-action="close-drawer"]').tap();
  await expect(counter).toBeFocused();
});

test('builder options distinguish Supercharge stages and do not spend before review', async ({
  page,
}) => {
  await page.clock.setFixedTime(Date.now());
  await openVillage(page, 'tap');
  const id = await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, hud } = window.__game;
    m.townhall!.level = 18;
    m.state.dark = 500000;
    const a = makeBuilding(m.state.nextId++, 'monolith', 30, 30, 5);
    const b = makeBuilding(m.state.nextId++, 'monolith', 35, 30, 5);
    b.supercharge = 1;
    m.state.buildings.push(a, b);
    m.changed();
    hud.render();
    return b.id;
  });
  const counter = page.locator('.worker-count');
  await counter.tap();
  const first = page.locator('[data-action="builder-option:monolith,5,1"]');
  const second = page.locator('[data-action="builder-option:monolith,5,2"]');
  await expect(first).toContainText('Supercharge 1');
  await expect(second).toContainText('Supercharge 2');
  await expect(second.locator('b img')).toHaveAttribute('src', '/' + queue.assets.bolt.path);
  await second.scrollIntoViewIfNeeded();
  await page.screenshot({ path: evidence + '/stages844.png' });
  await second.tap();
  expect(await page.evaluate(() => window.__game.model.selected)).toBe(id);
  await page.locator('[data-action="supercharge:' + id + '"]').tap();
  expect(await page.evaluate(() => window.__game.model.state.dark)).toBe(500000);
  await page.locator('[data-action="confirm-upgrade"]').tap();
  await counter.tap();
  const job = page.locator('[data-builder-job="building:' + id + '"]');
  await expect(job).toContainText('Supercharge 2');
  await expect(job.locator('progress')).toHaveAttribute('value', '0');
  await page.evaluate(async () => {
    const image = new Image();
    image.src = '/assets/hud-native/v19/queue-empty.png';
    await image.decode();
  });
  await expect(job.locator('img')).toHaveAttribute('src', '/' + queue.assets.bolt.path);
  await expect(second).toHaveCount(0);
  await expect(first).toHaveCount(1);
  await page.screenshot({ path: evidence + '/active844.png' });
});

for (const lab of [false, true])
  test(`worker counters clear the village controls and wallet (lab=${lab})`, async ({ page }) => {
    await openVillage(page, 'tap');
    if (lab) await useDevelopedVillage(page);
    await page.evaluate(() => {
      const { model: m, hud } = window.__game;
      m.state.dark = 100000;
      m.changed();
      hud.render();
    });
    const counter = page.locator('.worker-count');
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [667, 375],
      [670, 400],
      [768, 1024],
      [792, 540],
      [844, 390],
      [1024, 768],
      [1440, 960],
    ]) {
      await page.setViewportSize({ width, height });
      await expect(counter).toBeInViewport({ ratio: 1 });
      if (lab) await expect(page.locator('.researcher-count')).toBeInViewport({ ratio: 1 });
      const overlaps = await page.evaluate(() => {
        const blocks = Array.from(
          document.querySelectorAll<HTMLElement>('#hud .worker-counter button'),
        );
        const others = document.querySelectorAll<HTMLElement>(
          '#hud button:not(.worker-counter button),.resource-bar,.player-hud',
        );
        const problems = [];
        for (const button of blocks) {
          const a = button.getBoundingClientRect();
          if (!a.width) continue;
          if (a.width < 44 || a.height < 44) problems.push([button.dataset.action, 'too small']);
          for (const other of [...others, ...blocks]) {
            if (other === button) continue;
            const b = other.getBoundingClientRect();
            if (
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
            )
              problems.push([button.dataset.action, other.dataset.action ?? other.className]);
          }
        }
        return problems;
      });
      if (lab && [320, 390, 568, 844].includes(width))
        await page.screenshot({
          path: 'output/menu-evidence/research-queue-19/hud' + width + '.png',
        });
      expect.soft(overlaps, `${width} x ${height}`).toEqual([]);
    }
  });
