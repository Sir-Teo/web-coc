import { expect, test, type Page } from '@playwright/test';
import { openVillage } from './open-village';

async function prepare(page: Page) {
  await openVillage(page);
  await page.evaluate(async () => {
    const { model, scene } = window.__game;
    const { emptySpells } = await import('/src/game/army.ts');
    scene.paused = true;
    model.state.army.giant = 2;
    model.state.spells = { ...emptySpells(), rage: 1 };
    model.startBattle(0, true);
    model.changed();
    scene.sync();
  });
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.locator('[data-action="spell:rage"]').click();
}

// Put the chosen grid point on exposed canvas without changing any targeting rules.
async function target(page: Page, x: number) {
  return page.evaluate(async (x) => {
    const { scene } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    const center = iso(x, 24);
    scene.setZoom(0.8);
    scene.cameras.main.centerOn(center.x, center.y);
    scene.clampCamera();
    const point = scene.screenFor(x, 24);
    if (!scene.isMapScreenPoint(point.x, point.y)) throw Error('Aim is covered by the HUD');
    return point;
  }, x);
}

test('pointer preview and spell impact share the off-board limit', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await prepare(page);
  for (const x of [-8.5, -1.5]) {
    const p = await target(page, x);
    await page.mouse.move(p.x, p.y);
    const ring = await page.evaluate(async () => {
      const { scene } = window.__game;
      const { uniso } = await import('/src/game/scene.ts');
      const probe = scene.add.graphics();
      let center;
      const fill = probe.fillEllipse.bind(probe);
      probe.fillEllipse = (x, y, w, h) => {
        center = uniso(x, y);
        return fill(x, y, w, h);
      };
      scene.drawSpellTargetPreview(probe);
      probe.destroy();
      scene.drawOverlay(0);
      return center;
    });
    if (x < -8) expect(ring).toBeUndefined();
    else {
      expect(ring.x).toBeCloseTo(x, 1);
      expect(ring.y).toBeCloseTo(24, 1);
      await page.screenshot({ path: `output/menu-evidence/spell-bounds/aim-${browserName}.png` });
    }
    await page.mouse.click(p.x, p.y);
    const state = await page.evaluate(() => {
      const { model } = window.__game;
      const b = model.battle!;
      return {
        started: b.started,
        stock: b.spells.rage,
        cast: b.nativeSpells?.find((c) => c.name === 'Rage'),
      };
    });
    if (x < -8) {
      expect(state).toMatchObject({ started: false, stock: 1 });
      await expect(page.locator('#toast')).toContainText('within 8 tiles');
    } else {
      expect(state).toMatchObject({ started: true, stock: 0 });
      expect(state.cast!.x).toBeCloseTo(ring.x, 4);
      expect(state.cast!.y).toBeCloseTo(ring.y, 4);
      await expect(page.locator('#toast.show')).toHaveCount(0);
    }
  }

  // The ring crosses the edge. Land a real troop inside before Rage pulses again.
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    const b = model.battle!;
    const cast = b.nativeSpells!.find((c) => c.name === 'Rage')!;
    while (!b.finished && b.elapsed < cast.firstHit + 0.05 - 1e-9) model.step(0.05);
    scene.sync();
  });
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.locator('[data-action="troop:giant"]').click();
  const spot = await target(page, 1.5);
  await page.mouse.click(spot.x, spot.y);
  const applied = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const b = model.battle!;
    const unit = b.units.find((u) => u.kind === 'giant');
    scene.sync();
    scene.drawOverlay(0);
    return {
      hits: b.nativeSpells!.find((c) => c.name === 'Rage')!.hits,
      damage: unit?.native?.effects?.boost?.damage,
      x: unit?.x,
    };
  });
  expect(applied.hits).toBe(1);
  expect(applied.damage).toBeCloseTo(1.3);
  expect(applied.x).toBeCloseTo(1.5, 1);
  await page.screenshot({ path: `output/menu-evidence/spell-bounds/arrival-${browserName}.png` });
});

test('keyboard aiming can reach the last eight tile centers only with a spell', async ({
  page,
}) => {
  await prepare(page);
  await target(page, 0.5);
  await page.keyboard.press('m');
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#map-announcer')).toContainText(
    'Rage Spell target outside the battlefield at -7.5',
  );
  await page.keyboard.press('Enter');
  const cast = await page.evaluate(() =>
    window.__game.model.battle!.nativeSpells?.find((c) => c.name === 'Rage'),
  );
  expect(cast?.x).toBe(-7.5);
  await page.keyboard.press('ArrowLeft');
  expect(await page.evaluate(() => window.__game.scene.keyCursor!.x)).toBe(0);
});

test.describe('touch input', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  test('a near-edge touch casts once and keeps the original coordinates', async ({ page }) => {
    await prepare(page);
    const p = await target(page, -2);
    await page.touchscreen.tap(p.x, p.y);
    const casts = await page.evaluate(() =>
      window.__game.model.battle!.nativeSpells?.filter((c) => c.name === 'Rage'),
    );
    expect(casts).toHaveLength(1);
    expect(casts![0].x).toBeCloseTo(-2, 1);
    expect(casts![0].y).toBeCloseTo(24, 1);
  });
});
