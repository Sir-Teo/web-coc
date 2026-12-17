import { test, expect, type Page } from '@playwright/test';
import source from '../../reference/hud/chief-name-19.json' with { type: 'json' };
import { openVillage } from './open-village';

test.use({
  viewport: { width: 390, height: 650 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const dir = 'output/menu-evidence/chief-name-19';
const launcher = '[data-action="change-name"]';
const next = '.chief-next';
const input = '#chief-input';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(Date.now());
  await openVillage(page, 'tap');
});

async function settings(page: Page, paid = false) {
  await page.evaluate((paid) => {
    const { model: m, hud } = window.__game;
    m.townhall!.level = 4;
    m.state.gems = 505;
    if (paid) m.state.chief = { name: 'Fern', changes: 1, changedAt: m.clock - 168 * 3600000 };
    m.changed();
    hud.render();
  }, paid);
  await page.getByRole('button', { name: 'Settings', exact: true }).tap();
  await page.locator(launcher).tap();
}

async function screen(page: Page, step: string) {
  const dialog = page.locator('[data-panel="change-name"]');
  await expect(dialog.locator('.chief-change')).toHaveAttribute('data-name-step', step);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
  });
  await expect(page.locator(next)).toBeInViewport({ ratio: 1 });
  const issues = await dialog.evaluate((el) => {
    const root = el.getBoundingClientRect();
    return Array.from(el.querySelectorAll('button,input'))
      .filter((node) => {
        const box = node.getBoundingClientRect();
        return (
          box.height < 43.9 ||
          box.width < 43.9 ||
          box.right > root.right + 1 ||
          box.bottom > root.bottom + 1 ||
          !node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
        );
      })
      .map((n) => n.className || n.id);
  });
  const width = page.viewportSize()!.width;
  await page.screenshot({ path: `${dir}/${width}-${step}.png` });
  expect(issues).toEqual([]);
}

test('name unlocks at Town Hall 4, catches mismatches, confirms once, updates the profile and reloads', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Settings', exact: true }).tap();
  await expect(page.locator(launcher)).toBeDisabled();
  await expect(page.locator('#chief-name-note')).toContainText('Town Hall level 4');
  await page.keyboard.press('Escape');
  await settings(page);
  await screen(page, 'free');
  await page.locator(next).tap();
  await screen(page, 'enter');
  await page.locator(input).press('Enter');
  await expect(page.locator('#name-error')).toContainText('too short');
  const name = 'Ash & <Fir>';
  await page.locator(input).fill(name);
  await page.locator(input).press('Enter');
  await screen(page, 'repeat');
  await page.locator(input).fill('ash');
  await page.locator(next).tap();
  await expect(page.locator('#name-error')).toContainText("don't match");
  await page.locator(input).fill(name);
  await page.locator(next).tap();
  await screen(page, 'confirm');
  await expect(page.locator('.chief-change strong')).toHaveText(name);
  await page.locator(input).fill('no');
  await page.locator(next).tap();
  await expect(page.locator('#name-error')).toContainText('CONFIRM');
  await page.locator(input).fill('CONFIRM');
  await page.locator(input).press('Enter');
  await expect(page.locator(launcher)).toBeDisabled();
  await expect(page.locator('#chief-name-note')).toContainText('168h');
  await page.keyboard.press('Escape');
  await expect(page.locator('.player-name')).toHaveText(name);
  await page.locator('.village-profile').tap();
  await expect(page.locator('.chief-identity h2')).toHaveText(name);
  await page.reload();
  await expect(page.locator('.player-name')).toHaveText(name);
  expect(
    await page.evaluate(() => {
      const { state } = window.__game.model;
      return [state.gems, state.chief?.changes];
    }),
  ).toEqual([505, 1]);
});

test('paid change cancels cleanly and spends only at confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await settings(page, true);
  await screen(page, 'paid');
  await expect(page.locator(next)).toContainText('500');
  await page.locator(next).tap();
  await screen(page, 'enter');
  await page.locator(input).fill('Test');
  await page.keyboard.press('Escape');
  await expect(page.locator(launcher)).toBeFocused();
  await page.locator(launcher).tap();
  await page.locator(next).tap();
  await expect(page.locator(input)).toHaveValue('');
  const name = 'W'.repeat(32);
  for (let i = 0; i < 2; i++) {
    await page.locator(input).fill(name);
    await page.locator(next).tap();
  }
  await screen(page, 'confirm');
  await page.setViewportSize({ width: 320, height: 480 });
  await screen(page, 'confirm');
  const balance = () => page.evaluate(() => window.__game.model.state.gems);
  expect(await balance()).toBe(505);
  await page.locator(input).fill('CONFIRM');
  await page.locator(next).tap();
  await expect(page.locator(launcher)).toBeDisabled();
  expect(await balance()).toBe(5);
  await page.keyboard.press('Escape');
  await expect(page.locator('.player-name')).toHaveText(name);
  await page.screenshot({ path: `${dir}/320-home.png` });
});

test('stale wallet at the last step cannot spend', async ({ page }) => {
  await settings(page, true);
  await page.locator(next).tap();
  for (let i = 0; i < 2; i++) {
    await page.locator(input).fill('Birch');
    await page.locator(next).tap();
  }
  await page.locator(input).fill('CONFIRM');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gems = 499;
    hud.updateLive();
  });
  await expect(page.locator(next)).toBeDisabled();
  await expect(page.locator('#name-error')).toContainText('offer changed');
  await page.locator('.close-btn').tap();
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      return [m.chiefName, m.state.gems];
    }),
  ).toEqual(['Fern', 499]);
});

test('full size name change actions retain the package geometry', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 540 });
  await settings(page);
  const { slots, assets } = source;
  const [x0, y0] = slots.window.item_area.bounds;
  const [left, top] = assets.frame.source.bounds;
  for (const step of ['free', 'enter', 'repeat', 'confirm'] as const) {
    await screen(page, step);
    const panel = (await page.locator('[data-panel="change-name"]').boundingBox())!;
    expect([panel.width, panel.height]).toEqual(assets.frame.size);
    const face = (await page.locator(next).boundingBox())!;
    const { x, y } =
      step === 'confirm' ? slots.confirm.button_confirm : slots[step].button_continue;
    const [l, t] = step === 'confirm' ? assets.okay.source.bounds : [-94, -25];
    expect(face.x - panel.x).toBeCloseTo(x0 - left + x + l, 0);
    expect(face.y - panel.y).toBeCloseTo(y0 - top + y + t, 0);
    expect([face.width, face.height]).toEqual(
      step === 'confirm' ? assets.okay.size : assets.continue.size,
    );
    if (step === 'confirm') break;
    if (step !== 'free') await page.locator(input).fill('Lark');
    await page.locator(next).tap();
  }
});
