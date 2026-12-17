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
