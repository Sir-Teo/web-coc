import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import buttons from '../../reference/hud/buttons-19.json' with { type: 'json' };

const evidence = 'output/menu-evidence/buttons-19';
test.use({ viewport: { width: 844, height: 480 } });

test('shared button grids retain their corners, press frames and original click area', async ({
  page,
}) => {
  await openVillage(page);
  await page.locator('#loading').waitFor({ state: 'detached' });
  const colors = ['green', 'blue', 'gold', 'red', 'orange', 'purple', 'stone', 'disabled'];
  await page.evaluate((colors) => {
    const controls = document.createElement('section');
    controls.id = 'samples';
    controls.style.cssText =
      'display:grid;grid-template-columns:repeat(2, 104px 210px);gap:12px;padding:20px;background:#e5e2db;position:fixed;top:60px;left:60px;z-index:200000;pointer-events:auto';
    for (const color of colors) {
      for (const label of ['OK', color === 'disabled' ? 'Unavailable' : 'Confirm upgrade']) {
        const button = document.createElement('button');
        button.className = 'game-btn ' + color;
        button.textContent = label;
        button.disabled = color === 'disabled';
        button.onclick = () => (button.dataset.activated = 'yes');
        controls.append(button);
      }
    }
    document.body.append(controls);
  }, colors);
  const samples = page.locator('#samples');
  for (const color of colors) {
    const button = samples.locator('.' + color).first();
    await expect(button).toHaveCSS('border-image-source', new RegExp('button-' + color + '[.]png'));
    await expect(button).toHaveCSS('border-image-slice', /fill/);
  }
  await samples.screenshot({ path: evidence + '/faces.png' });
  const first = samples.locator('button').first();
  const box = (await first.boundingBox())!;
  await page.mouse.move(box.x + 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect
    .poll(async () => (await first.boundingBox())!.width / box.width)
    .toBeCloseTo(buttons.motion.Down.at(-1)!.x, 3);
  await samples.screenshot({ path: evidence + '/pressed.png' });
  await page.mouse.up();
  await expect(first).toHaveAttribute('data-activated', 'yes');
  await expect(first).toHaveCSS('scale', 'none');
  await samples.evaluate((el) => el.remove());
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  await settings.click();
  const panel = page.locator('[data-panel=settings]');
  await expect(panel).toBeVisible();
  await page.screenshot({ path: evidence + '/settings.png', animations: 'disabled' });
  await panel.locator('.close-btn').click();
  await expect(panel).toBeHidden();

  await page.locator('.attack-btn').click();
  const navigation = page.locator('.campaign-modal .close-btn');
  const face = (el: Element) => getComputedStyle(el, '::before').backgroundImage;
  expect(await navigation.evaluate(face)).toContain(buttons.assets.close.path);
  await page.locator('[data-action="campaign-log"]').click();
  const back = page.locator('.panel-back-btn');
  await expect(back).toHaveAccessibleName(/^Back to /);
  expect(await back.evaluate(face)).toContain(buttons.assets.back.path);
  await page.setViewportSize({ width: 320, height: 480 });
  await page.locator('.modal-header').screenshot({ path: evidence + '/navigation.png' });
  await back.press('Enter');
  await expect(navigation).toBeVisible();
  await navigation.click();
  await expect(navigation).toBeHidden();
});

test('reduced motion leaves the native village controls stationary', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openVillage(page);
  await page.locator('#loading').waitFor({ state: 'detached' });
  const settings = page.getByRole('button', { name: 'Settings', exact: true });
  const box = (await settings.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(settings).toHaveCSS('scale', 'none');
  expect(await settings.boundingBox()).toEqual(box);
  await page.mouse.up();
  await expect(page.locator('[data-panel=settings]')).toBeVisible();
});

test('building actions sample the APK press and click frames at the source rate', async ({ page }) => {
  await openVillage(page);
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.selected = model.townhall!.id;
    hud.render();
  });
  const info = page.locator('#context [data-face="info"]');
  await expect(info).toBeVisible();
  const playback = await info.evaluate((button, motion) => {
    // Inspect the real delegated player without navigating away from the selected building.
    button.addEventListener('click', (event) => event.stopPropagation(), { once: true });
    function sample(count: number) {
      const animation = button.getAnimations().find((a) => a.effect instanceof KeyframeEffect &&
        a.effect.getKeyframes().some((frame) => frame.scale))!;
      animation.pause();
      const scales = Array.from({ length: count }, (_, i) => {
        animation.currentTime = ((i + 0.5) * 1000) / motion.fps;
        const [x, y = x] = getComputedStyle(button).scale.split(' ').map(Number);
        return { x, y };
      });
      return { scales, duration: Number(animation.effect!.getTiming().duration) };
    }
    const press = () => button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 12 }));
    press();
    const down = sample(motion.Down.length);
    button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 12 }));
    button.click();
    const clicked = sample(motion.Clicked.length);
    press();
    window.dispatchEvent(new Event('resize'));
    const reset = getComputedStyle(button).scale;
    button.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 12 }));
    return { down, clicked, reset };
  }, buttons.motion);
  for (const [actual, samples] of [
    [playback.down, buttons.motion.Down],
    [playback.clicked, buttons.motion.Clicked],
  ] as const) {
    expect(actual.duration).toBeCloseTo((samples.length * 1000) / buttons.motion.fps, 3);
    for (const [i, pose] of samples.entries()) {
      expect(actual.scales[i].x).toBeCloseTo(pose.x, 4);
      expect(actual.scales[i].y).toBeCloseTo(pose.y, 4);
    }
  }
  expect(playback.reset).toBe('none');
  await info.click();
  await expect(page.locator('[data-panel="info"]')).toBeVisible();
});

// The opening window scales independently of its controls.
async function settleWindow(button: import('@playwright/test').Locator) {
  await button.evaluate(async (el) => {
    await Promise.all(el.closest('.modal')!.getAnimations().map((a) => a.finished));
  });
  await button.hover();
}

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`Settings switch keeps its center and outer edge during a press (${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await openVillage(page);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    const sound = page.locator('[data-panel=settings] [data-action=sound]');
    await settleWindow(sound);
    const before = await sound.getAttribute('aria-checked');
    const box = (await sound.boundingBox())!;
    const x = box.x + 1;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    const scale = reducedMotion === 'reduce' ? 1 : buttons.motion.Down.at(-1)!.x;
    await expect.poll(async () => (await sound.boundingBox())!.width / box.width).toBeCloseTo(scale, 3);
    if (reducedMotion === 'reduce') {
      await expect(sound).toHaveCSS('filter', /contrast.*brightness/);
    }
    const pressed = (await sound.boundingBox())!;
    expect.soft(pressed.y + pressed.height / 2).toBeCloseTo(y, 1);
    expect.soft(await sound.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [x, y])).toBe(true);
    await page.mouse.up();
    await expect(sound).toHaveAttribute('aria-checked', String(before !== 'true'));
  });
}

test('upgrade and refund buttons use one press timeline and retain edge clicks', async ({ page }) => {
  await openVillage(page);
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.state.elixir = 3000;
    model.selected = model.state.buildings.find((b) => b.kind === 'goldmine')!.id;
    hud.render();
  });
  await page.locator('#context [data-action^="upgrade:"]').click();
  const pressEdge = async (selector: string) => {
    const button = page.locator(selector);
    await settleWindow(button);
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x + 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect.poll(async () => (await button.boundingBox())!.width / box.width)
      .toBeCloseTo(buttons.motion.Down.at(-1)!.x, 3);
    await page.mouse.up();
  };
  await pressEdge('[data-action="confirm-upgrade"]');
  await page.locator('#context [data-action^="stop-upgrade:"]').click();
  await pressEdge('.decision-no');
  await expect(page.locator('[data-panel="stop-upgrade"]')).toBeHidden();
  await expect(page.locator('#context [data-action^="stop-upgrade:"]')).toBeVisible();
});
