import camp from '../../reference/troops/camp-metrics-19.json' with { type: 'json' };
import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { test, expect } from '@playwright/test';

test('starter army, troop details and saved additions use the Barbarian presentation', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  const roster = page.locator('[data-action="toggle-roster"]');
  await roster.click();
  const card = page.getByRole('button', { name: /^Barbarian, / });
  await expect(card).toHaveAccessibleName(/Barbarian/);
  const rosterArt = '/assets/catalog-native/roster/troop-barbarian.png';
  await expect(card.locator('img')).toHaveAttribute('src', rosterArt);
  await roster.click();
  await page.locator('.train-add').click();
  await page.locator('[data-action="train:swordsman"]').click();
  await page.getByRole('button', { name: 'About Barbarian', exact: true }).click();
  await expect(page.locator('#modal-title')).toHaveText('Barbarian');
  await expect(page.locator('.troop-info-hero img')).toHaveAttribute(
    'src',
    '/assets/hud-native/v19/units/barbarian.webp',
  );
  await page.locator('.modal').evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((animation) => animation.finished));
  });
  await page.screenshot({
    path: `output/playtest/barbarian-details-${browserName}.png`,
  });
  await page.evaluate(async () => {
    const { saveGame } = await import('/src/game/save.ts');
    await saveGame(window.__game.model.state);
  });
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await page.evaluate(() => window.__game.model.state.army.swordsman)).toBe(13);
  await roster.click();
  await expect(card).toHaveAccessibleName(/Barbarian/);
  await expect(page.locator('body')).not.toContainText('Swordsman');
  await openCampaignList(page);
  await page.locator('[data-action="attack:0"]').click();
  const deploy = page.locator('[data-action="troop:swordsman"]');
  await expect(deploy.locator('img')).toHaveAttribute('src', rosterArt);
  await deploy.click();
  await expect(deploy).toHaveClass(/selected/);
  await expect(deploy.locator('img')).toHaveAttribute('src', rosterArt);
});

test('camp Barbarians use the new atlas and rest on a fixed frame with reduced motion', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.locator('#loading').waitFor({ state: 'detached' });
  await page.waitForFunction(() => window.__game.scene.textures.exists('camp-swordsman-walk'));
  const result = await page.evaluate(() => {
    const { model: m, scene } = window.__game;
    m.state.settings.reducedMotion = true;
    scene.sync();
    const camp = m.state.buildings.find((b) => b.kind === 'camp');
    scene.setZoom(1.8);
    scene.cameras.main.centerOn(896 + (camp.x - camp.y) * 32, 112 + (camp.x + camp.y + 4) * 16);
    scene.drawCampUnits();
    return scene.ambientUnits
      .filter((im) => im.getData('kind') === 'swordsman')
      .map((im) => ({
        texture: im.texture.key,
        frame: im.frame.name,
        width: im.displayWidth,
        originY: im.originY,
      }));
  });
  expect(result).toHaveLength(12);
  for (const r of result) {
    expect(r.texture).toBe('camp-swordsman-walk');
    expect(r.frame).toBe(camp.troops.swordsman.walkFrames);
    expect(r.width).toBeCloseTo(camp.troops.swordsman.span * 1.2);
    expect(r.originY).toBe(camp.troops.swordsman.origin);
  }
  // Phaser revokes its temporary blob URL after decoding. Compare loaded pixels
  // against the shipping atlas rather than relying on the image's source URL.
  expect(
    await page.evaluate(async () => {
      const loaded = window.__game.scene.textures
        .get('camp-swordsman-walk')
        .getSourceImage() as HTMLImageElement;
      const canvas = document.createElement('canvas');
      const { width, height } = Object.assign(canvas, {
        width: loaded.width,
        height: loaded.height,
      });
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(loaded, 0, 0);
      const actual = ctx.getImageData(0, 0, width, height).data;
      const image = new Image();
      image.src = '/assets/camp-troops/swordsman.webp';
      await image.decode();
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0);
      const expected = ctx.getImageData(0, 0, width, height).data;
      return actual.length === expected.length && actual.every((v, i) => v === expected[i]);
    }),
  ).toBe(true);
  await page.screenshot({
    path: `output/playtest/barbarian-camp-phone-${browserName}.png`,
  });
});
