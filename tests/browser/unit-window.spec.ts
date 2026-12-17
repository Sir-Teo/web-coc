import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce' });

test('profile details load only the chosen portrait and return through research', async ({
  page,
}, info) => {
  const requests: string[] = [];
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    if (path.startsWith('/assets/hud-native/v19/units/')) requests.push(path);
  });
  await page.setViewportSize({ width: 844, height: 390 });
  await openVillage(page, 'tap');
  await page.locator('.village-profile').tap();
  const profile = page.locator('.profile-overview');
  const first = profile.locator('[data-action="troop-info:swordsman"]');
  await first.scrollIntoViewIfNeeded();
  expect(requests).toEqual([]);
  await first.tap();
  const picture = page.locator('.troop-info-hero img');
  async function waitForArt() {
    await picture.evaluate((img: HTMLImageElement) => img.decode());
    await page.locator('.unit-stat').evaluateAll(async (cards) => {
      await Promise.all(
        cards.map(async (card) => {
          const background = getComputedStyle(card, '::before').backgroundImage;
          if (!background.startsWith('url("'))
            throw new Error('Missing icon for ' + card.textContent);
          const image = new Image();
          image.src = background.slice(5, -2);
          await image.decode();
        }),
      );
    });
  }
  await waitForArt();
  expect(requests).toEqual(['/assets/hud-native/v19/units/barbarian.webp']);
  await expect(page.locator('.unit-meter')).toHaveCount(2);
  await expect(page.getByRole('dialog').getByText('Barbarian', { exact: true })).toHaveCount(1);
  await expect(page.locator('.troop-info-hero .eyebrow')).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath('barbarian.png') });
  const review = page.locator('[data-action="research-view:swordsman"]');
  await review.tap();
  await expect(page.locator('[data-panel="research"]')).toBeVisible();
  const back = page.locator('[data-action="panel-back"]');
  await back.tap();
  await expect(review).toBeFocused();
  await expect(back).toHaveCSS('background-image', /unit-back\.png/);
  await expect(page.locator('.panel-badge')).toHaveCount(0);
  await back.tap();
  await expect(first).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  const spell = profile.locator('[data-action="spell-info:lightning"]');
  await spell.tap();
  await expect(picture).toHaveAttribute('src', '/assets/catalog-native/roster/spell-lightning.png');
  await waitForArt();
  await expect(page.locator('.unit-meter')).toHaveCount(1);
  await page.screenshot({ path: info.outputPath('lightning.png') });
  await back.tap();
  await expect(spell).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 960 });
  const siege = profile.locator('[data-action="troop-info:trooplauncher"]');
  await siege.tap();
  await expect(picture).toHaveAttribute('src', '/assets/hud-native/v19/units/troop-launcher.webp');
  await waitForArt();
  const order = await page
    .locator('.unit-stat')
    .evaluateAll((cards) =>
      cards
        .sort((a, b) => Number(getComputedStyle(a).order) - Number(getComputedStyle(b).order))
        .map((node) => node.querySelector('dt')?.textContent),
    );
  expect(order).toEqual(['Hitpoints', 'Siege reserve space', 'Base lifetime', 'Barrel stock']);
  const fields = await page.locator('.troop-stats > div').evaluateAll((cells) =>
    cells
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
      .slice(4, 9)
      .map((cell) => cell.querySelector('dt')?.textContent),
  );
  expect(fields).toEqual([
    'Giants per barrel',
    'Barbarians per barrel',
    'Archers per barrel',
    'Wall Breakers per barrel',
    'Payload troop levels',
  ]);
  await page.screenshot({ path: info.outputPath('troop-launcher.png') });
});
