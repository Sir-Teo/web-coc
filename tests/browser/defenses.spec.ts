import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { openHomeArmyEditor } from '../../scripts/open-home-army-editor.mjs';
import { test, expect, type Page } from '@playwright/test';

async function boot(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
}
async function placeBomb(page: Page) {
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall.level = 3;
    // A bomb and its upgrade: more than the starter village's 750 gold.
    m.state.gold = 100_000;
    m.changed();
  });
  await page.locator('.shop-btn').click();
  await page.locator('[data-action="tab:Traps"]').click();
  await page.locator('[data-action="build:bomb"]').click();
  const point = await page.evaluate(() => window.__game.scene.screenFor(2.5, 13.5));
  await page.mouse.click(point.x, point.y);
  const id = await page.evaluate(() => {
    const m = window.__game.model;
    const bomb = m.state.buildings.find((b) => b.kind === 'bomb')!;
    m.changed();
    return bomb.id;
  });
  await page.keyboard.press('Escape');
  return id;
}

test('all defense artwork loads and locked buildings show their actual unlock', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/assets/')) errors.push(r.url());
  });
  await boot(page);
  await page.locator('.shop-btn').click();
  await page.locator('[data-action="tab:Traps"]').click();
  // Bomb, Giant Bomb, Air Bomb, Spring Trap, Skeleton Trap, Seeking Air Mine, Tornado Trap and
  // Giga Bomb.
  await expect(page.locator('.shop-tile')).toHaveCount(8);
  await expect(page.locator('.shop-tile').filter({ hasText: 'Giant Bomb' })).toContainText(
    'Town Hall 6',
  );
  await expect(page.locator('[data-action="build:airbomb"]')).toBeDisabled();
  await page.screenshot({ animations: 'disabled', path: 'output/playtest/traps-shop-desktop.png' });
  await page.locator('[data-action="tab:Defenses"]').click();
  await expect(
    page
      .locator('.shop-tile')
      .filter({ has: page.getByRole('heading', { name: 'Wizard Tower', exact: true }) }),
  ).toContainText('Level 5 Town Hall');
  // Their Shop pictures load; the scene loads a kind's sprite once the village owns one.
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLImageElement>('.shop-tile img')].every(
          (img) => img.complete && img.naturalWidth > 0,
        ),
      ),
    )
    .toBe(true);
  expect(errors).toEqual([]);
});

test('build, inspect, upgrade and reload a trap through the village controls', async ({ page }) => {
  await boot(page);
  const id = await placeBomb(page);
  const p = await page.evaluate(() => window.__game.scene.screenFor(2.5, 13.5));
  await page.mouse.click(p.x, p.y - 8);
  await expect(page.locator('.building-context')).toContainText('Armed');
  await page.locator('[data-action="info"]').click();
  await expect(page.locator('.info-table')).toContainText('Trigger radius');
  await expect(page.locator('.info-table')).not.toContainText('Hitpoints');
  await expect(page.locator('.trap-note')).toContainText('automatically armed');
  await page.screenshot({ animations: 'disabled', path: 'output/playtest/trap-info-desktop.png' });
  await page.locator(`.info-body [data-action="upgrade:${id}"]`).click();
  await page.evaluate((id) => {
    const m = window.__game.model;
    m.tick(m.state.buildings.find((b) => b.id === id)!.upgradeEnd! + 1);
    m.changed();
  }, id);
  await page.waitForTimeout(300);
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(
    await page.evaluate(
      (id) => window.__game.model.state.buildings.find((b) => b.id === id)?.level,
      id,
    ),
  ).toBe(2);
});

test('practice conceals traps, reveals a pointer-triggered bomb, and rearms on repeat', async ({
  page,
}) => {
  await boot(page);
  const id = await placeBomb(page);
  const army = await page.evaluate(() => window.__game.model.state.army);
  // Drawn: in its client art (whose views stand in for the fallback sprite) or by the fallback
  // where that art has none.
  const drawn = (id: number) =>
    page.evaluate((id) => {
      const scene = window.__game.scene as unknown as {
        sprites: Map<number, { visible: boolean }>;
        villageNativePresentation: {
          views: Map<number, Map<string, { view: { objects: { visible: boolean }[] } }>>;
        };
      };
      const views = scene.villageNativePresentation.views.get(id);
      return (
        !!scene.sprites.get(id)?.visible ||
        [...(views?.values() ?? [])].some((e) => e.view.objects.some((o) => o.visible))
      );
    }, id);
  await openHomeArmyEditor(page);
  await page.locator('[data-action="practice"]').click();
  await expect.poll(() => drawn(id)).toBe(false);
  expect(
    await page.evaluate(
      (id) => JSON.parse(window.render_game_to_text()).buildings.some((b) => b.id === id),
      id,
    ),
  ).toBe(false);
  await page.locator('[data-action="troop:swordsman"]').click();
  // Once the camera is still, bring the bomb's corner on screen and deploy beside it.
  let view = '';
  await expect
    .poll(async () => {
      const next = await page.evaluate(() => {
        const c = window.__game.scene.cameras.main;
        return `${c.scrollX.toFixed(1)},${c.scrollY.toFixed(1)},${c.zoom.toFixed(3)}`;
      });
      const still = next === view;
      view = next;
      return still;
    })
    .toBe(true);
  const point = await page.evaluate(async (id) => {
    const scene = window.__game.scene,
      bomb = window.__game.model.state.buildings.find((b) => b.id === id)!,
      // Beside the bomb, just outside the field: its own tile sits on the edge of the red
      // boundary around the buildings next to it.
      x = bomb.x - 0.5,
      y = bomb.y + 0.5;
    scene.cameras.main.centerOn(896 + (x - y) * 32, 112 + (x + y) * 24);
    scene.clampCamera();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return scene.screenFor(x, y);
  }, id);
  await page.mouse.click(point.x, point.y);
  await expect
    .poll(() => page.evaluate((id) => window.__game.model.battle!.traps[id]?.resolved, id))
    .toBe(true);
  await expect.poll(() => drawn(id)).toBe(true);
  await page.screenshot({
    animations: 'disabled',
    path: 'output/playtest/trap-trigger-practice.png',
  });
  await page.locator('[data-action="surrender"]').click();
  await page.locator('[data-action="end"]').click();
  await page.locator('[data-action="raid-again"]').click();
  await expect.poll(() => drawn(id)).toBe(false);
  expect(await page.evaluate(() => window.__game.model.battle!.traps)).toEqual({});
  expect(await page.evaluate(() => window.__game.model.state.army)).toEqual(army);
});

test('phone shop categories and trap info stay usable in portrait and landscape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await boot(page);
  await page.evaluate(() => {
    const camera = window.__game.scene.cameras.main;
    camera.centerOn(896 + (2.5 - 13.5) * 32, 112 + (2.5 + 13.5) * 24);
  });
  const id = await placeBomb(page);
  // Select the placed object at phone camera scale, then use its real context control.
  const p = await page.evaluate(() => window.__game.scene.screenFor(2.5, 13.5));
  await page.mouse.click(p.x, p.y - 3);
  await page.locator('[data-action="info"]').click();
  await expect(page.locator('.info-table')).toContainText('Ground only');
  await page.screenshot({ animations: 'disabled', path: 'output/playtest/trap-info-mobile.png' });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator(`.info-body [data-action="upgrade:${id}"]`).scrollIntoViewIfNeeded();
  await expect(page.locator(`.info-body [data-action="upgrade:${id}"]`)).toBeInViewport();
  await page.screenshot({
    animations: 'disabled',
    path: 'output/playtest/trap-info-landscape.png',
  });
  await page.locator('[data-action="close"]').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.shop-btn').click();
  await page.locator('[data-action="tab:Traps"]').click();
  // Bomb, Giant Bomb, Air Bomb, Spring Trap, Skeleton Trap, Seeking Air Mine, Tornado Trap and
  // Giga Bomb.
  await expect(page.locator('.shop-tile')).toHaveCount(8);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(
    await page.evaluate(() => {
      const bounds = document.querySelector('.shop-tabs')!.getBoundingClientRect();
      const active = document.querySelector('.shop-tabs .active')!.getBoundingClientRect();
      return active.left >= bounds.left - 1 && active.right <= bounds.right + 1;
    }),
  ).toBe(true);
  await page.screenshot({ animations: 'disabled', path: 'output/playtest/traps-shop-mobile.png' });
});

test('campaign overview hides traps and scouting shows the new Wizard Tower', async ({ page }) => {
  await boot(page);
  const stage = await page.evaluate(async () => {
    const { NATIVE_CAMPAIGN, freshNativeCampaign, nativeBuildings } =
      await import('/src/game/native-campaign.ts');
    const m = window.__game.model;
    m.state.nativeCampaign ??= freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(1);
    m.changed();
    return NATIVE_CAMPAIGN.findIndex((_, i) =>
      nativeBuildings(i).some((b) => b.kind === 'wizardtower'),
    );
  });
  expect(stage).toBeGreaterThan(0);
  await openSinglePlayer(page);
  const thumbnail = page.locator(`#campaign-stage-${stage} .campaign-map`);
  await thumbnail.scrollIntoViewIfNeeded();
  await expect(thumbnail).toHaveAttribute('src', /^(blob:|data:image)/);
  const rects = await thumbnail.evaluate(
    async (img: HTMLImageElement) =>
      (await fetch(img.src).then((r) => r.text())).split('<rect ').length - 1,
  );
  await page.locator(`[data-action="attack:${stage}"]`).first().click();
  await expect(page.locator('.cloud-veil')).toBeHidden();
  const counts = await page.evaluate(() => {
    const m = window.__game.model;
    return {
      visible: m.buildings.filter((b) => m.visibleBuilding(b)).length,
      tower: m.buildings.find((b) => b.kind === 'wizardtower')?.id,
    };
  });
  expect(rects).toBe(counts.visible + 1);
  expect(counts.tower).toBeDefined();
  await expect
    .poll(() => page.evaluate((id) => window.__game.scene.sprites.get(id!)?.visible, counts.tower))
    .toBe(true);
  await page.screenshot({
    animations: 'disabled',
    path: 'output/playtest/wizard-tower-campaign.png',
  });
});
