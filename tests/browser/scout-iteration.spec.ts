import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { openVillage } from './open-village';
import { test, expect, type Page } from '@playwright/test';

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});

async function boot(page: Page) {
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { model: m, scene, game } = window.__game;
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    scene.paused = true;
    game.loop.sleep();
    m.townhall!.level = 18;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(1);
    m.clearArmy();
    m.state.gold = m.state.elixir = m.state.dark = 0;
    m.changed();
  });
}

test('all scout panels render the actual stage and applicable controls', async ({ page }) => {
  await boot(page);
  const problems = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { scoutView } = await import('/src/ui/scout-view.ts');
    const { NATIVE_CAMPAIGN, nativeBuildings } = await import('/src/game/native-campaign.ts');
    const { isTrap } = await import('/src/game/data.ts');
    const errors: string[] = [];
    m.state.army.swordsman = 1;
    for (let i = 0; i < NATIVE_CAMPAIGN.length; i++) {
      const view = scoutView(m, i)!;
      hud.scoutedStage = i;
      hud.show('campaign-scout');
      hud.render();
      const panel = document.querySelector('.campaign-scout')!;
      const actual = Array.from(panel.querySelectorAll('[data-scout-defense-heading]')).map((e) =>
        e.textContent?.trim(),
      );
      const expected = view.defenses.map((d) => `${d.count}× ${d.name}`);
      if (JSON.stringify(actual) !== JSON.stringify(expected)) errors.push(`${i}: defenses`);
      const visible = view.row.gate.pending
        ? []
        : nativeBuildings(i).filter(
            (b) => b.kind !== 'tesla' && b.kind !== 'wall' && !isTrap(b.kind),
          );
      if (panel.querySelectorAll('.scout-marker:not([data-scout-post])').length !== visible.length)
        errors.push(`${i}: concealed or missing marker`);
      const banners = view.row.gate.pending ? [] : view.row.drill?.heroFlags ?? [];
      if (panel.querySelectorAll('[data-scout-post]').length !== banners.length)
        errors.push(`${i}: banner count`);
      for (const post of banners) {
        const marker = panel.querySelector<HTMLImageElement>(`[data-scout-post="${post.kind}"]`);
        const control = panel.querySelector(`[data-action="scout-highlight:hero-${post.kind}"]`);
        if (!marker || !control || !marker.src.endsWith(`banner-${post.kind}.png`))
          errors.push(`${i}: missing ${post.kind}`);
      }
      view.defenses.forEach(({ count }, group) => {
        if (panel.querySelectorAll(`[data-defense-group="${group}"]`).length !== count)
          errors.push(`${i}: defense highlights for group ${group}`);
      });
      if (panel.querySelector('h2')?.textContent !== view.row.stage.name) errors.push(`${i}: name`);
      if (
        panel.querySelector('[data-scout-state]')?.getAttribute('data-scout-state') !== view.state
      )
        errors.push(`${i}: state`);
      const primary = panel.querySelector<HTMLButtonElement>('[data-scout-primary]')!;
      if (primary.disabled === (view.canAttack || view.state === 'prepare'))
        errors.push(`${i}: primary gate`);
      if (!!panel.querySelector(`[data-action="attack-guided:${i}"]`) !== view.canGuide)
        errors.push(`${i}: guide gate`);
      if (panel.querySelectorAll('[data-scout-reward]').length !== view.rewards.length)
        errors.push(`${i}: resources`);
      for (const r of view.rewards) {
        const row = panel.querySelector(`[data-scout-reward="${r.kind}"]`)!;
        if (
          Number(row.querySelector('[data-scout-fits]')?.textContent?.replace(/[^0-9]/g, '')) !==
          r.fits
        )
          errors.push(`${i}: ${r.kind} payout`);
      }
    }
    return errors;
  });
  expect(problems).toEqual([]);
});

test('Scout live loot, stale preparation and exact return action', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gold = m.resourceCap('gold') - 100;
    m.state.elixir = m.resourceCap('elixir');
    hud.scoutedStage = 0;
    hud.show('campaign-scout');
    hud.render();
  });
  const scout = page.locator('.campaign-scout');
  const primary = scout.locator('[data-scout-primary]');
  const fits = scout.locator('[data-scout-reward="gold"] [data-scout-fits]');
  await expect(primary).toHaveText('Prepare army');
  await expect(fits).toHaveText('100');
  const preserved = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const mounted = document.querySelector('[data-scout-reward="gold"] [data-scout-fits]');
    m.state.gold = m.resourceCap('gold') - 0.5;
    hud.updateLive();
    return mounted === document.querySelector('[data-scout-reward="gold"] [data-scout-fits]');
  });
  expect(preserved).toBe(true);
  await expect(fits).toHaveText('0');
  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.state.army.swordsman = 1;
    const el = document.querySelector<HTMLButtonElement>('[data-scout-primary]')!;
    el.focus();
    el.click();
  });
  await expect(page.locator('.drawer-sheet')).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.battle)).toBeNull();
  await page.locator('[data-action="close-drawer"]').tap();
  await expect(primary).toHaveAccessibleName('Attack');
  await expect(primary).toBeFocused();
  const manage = scout.getByRole('button', { name: 'Manage army', exact: true });
  await manage.tap();
  await expect(page.locator('.drawer-sheet')).toBeVisible();
  await page.locator('[data-action="close-drawer"]').tap();
  await expect(manage).toBeFocused();
  await page.evaluate(() => window.__game.hud.action('attack:1'));
  expect(await page.evaluate(() => window.__game.model.battle)).toBeNull();
  await primary.tap();
  expect(
    await page.evaluate(() => ({
      index: window.__game.model.battle?.index,
      gold: window.__game.model.battle?.lootRoom?.gold,
    })),
  ).toEqual({ index: 0, gold: 0 });
});

test('scout guide replay is stage-specific and uses the supplied army', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    const { hud } = window.__game;
    hud.scoutedStage = 90;
    hud.show('campaign-scout');
    hud.render();
  });
  const scout = page.locator('.campaign-scout');
  await expect(scout).toContainText('Army provided');
  const guided = scout.locator('[data-action="attack-guided:90"]');
  await expect(guided).toBeEnabled();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    const sizes = await scout
      .locator('.campaign-scout-actions button')
      .evaluateAll((els) =>
        els.map((e) => [e.getBoundingClientRect().width, e.getBoundingClientRect().height]),
      );
    expect(sizes.every(([w, h]) => w >= 44 && h >= 44)).toBe(true);
  }
  await page.evaluate(() => window.__game.hud.action('attack-guided:91'));
  expect(await page.evaluate(() => window.__game.model.battle)).toBeNull();
  await guided.tap();
  expect(
    await page.evaluate(() => ({
      index: window.__game.model.battle?.index,
      fixed: window.__game.model.battle?.fixedArmy,
      guided: !!window.__game.model.practiceGuide,
      home: window.__game.model.state.army.giant,
    })),
  ).toEqual({ index: 90, fixed: true, guided: true, home: 0 });
});

test('scout Close dismisses the preview while Back restores the campaign row', async ({ page }) => {
  await boot(page);
  await openCampaignList(page, 'tap');
  const thumbnail = page.locator('[data-action="campaign-scout:1"]');
  await thumbnail.tap();
  await page.locator('.modal[data-panel="campaign-scout"] [data-action="close"]').tap();
  await expect(page.locator('.modal[data-panel="campaign-scout"]')).toHaveCount(0);
  await expect(page.locator('.modal[data-panel="campaign"]')).toHaveCount(0);
  await openCampaignList(page, 'tap');
  await thumbnail.tap();
  await page.locator('.campaign-scout').getByRole('button', { name: 'Back to campaign' }).tap();
  await expect(thumbnail).toBeFocused();
});

test('Practice banners locate the same four defenders in Scout and battle', async ({ page, browserName }) => {
  await boot(page);
  const out = 'output/menu-evidence/practice-posts';
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.locator('.attack-btn').tap();
  await page.getByRole('tab', { name: 'Practice', exact: true }).tap();
  await page.getByRole('button', { name: 'Scout Bane of the Ring' }).tap();
  const board = page.locator('.scout-board');
  await expect(board.locator('[data-scout-post]')).toHaveCount(4);
  const queen = page.getByRole('button', { name: 'Locate Archer Queen, level 70' });
  const warden = page.getByRole('button', { name: 'Locate Grand Warden, level 50' });
  const tower = page.locator('[data-action="scout-highlight:0"]');
  await tower.tap();
  await expect(board.locator('.located')).toHaveCount(8);
  const circle = board.locator('.scout-alert:visible');
  await expect(circle).toHaveCount(0);
  await queen.tap();
  await expect(circle).toHaveCount(1);
  await expect(page.locator('[data-map-caption]')).toContainText('Alert radius · 13 tiles');
  const geometry = await board.evaluate((map) => {
    const post = map.querySelector<HTMLElement>('[data-scout-post="queen"]')!;
    const ring = post.nextElementSibling as HTMLElement;
    const p = post.getBoundingClientRect(), r = ring.getBoundingClientRect();
    return {
      dx: r.x + r.width / 2 - p.x - p.width / 2,
      dy: r.y + r.height / 2 - p.y - p.height / 2,
      diameter: 2 * parseFloat(ring.style.width) / parseFloat(post.style.width),
    };
  });
  expect(geometry.dx).toBeCloseTo(0, 1);
  expect(geometry.dy).toBeCloseTo(0, 1);
  expect(geometry.diameter).toBeCloseTo(26, 1);
  await expect(tower).toHaveAttribute('aria-pressed', 'false');
  await expect(board.locator('.located')).toHaveAttribute('data-scout-post', 'queen');
  await expect(board).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: `${out}/queen-${browserName}.png` });
  await page.setViewportSize({ width: 844, height: 390 });
  await warden.tap();
  await expect(queen).toHaveAttribute('aria-pressed', 'false');
  await expect(board.locator('.located')).toHaveAttribute('data-scout-post', 'warden');
  await expect(page.locator('[data-map-caption]')).toContainText('Grand Warden · Level 50');
  await page.screenshot({ path: `${out}/warden-${browserName}.png` });
  await warden.tap();
  await expect(circle).toHaveCount(0);
  await page.evaluate(() => {
    const { scene, game } = window.__game;
    scene.paused = false;
    game.loop.wake();
  });
  await page.locator('[data-scout-primary]').tap();
  await page.waitForFunction(() => {
    const { model, scene } = window.__game;
    return model.battle?.heroBanners?.length === 4 && scene.artSettled && !scene.scoutingArtNotice();
  });
  await expect.poll(() => page.evaluate(() => {
    const { scene, model } = window.__game;
    return model.battle!.heroBanners!.map(({ kind }, i) => {
      const image = scene.decorationSprites.get(-i - 1);
      return image?.visible && image.texture.key === 'hero-banner-' + kind;
    });
  })).toEqual([true, true, true, true]);
  await page.evaluate(async () => {
    const { scene } = window.__game;
    const { iso } = await import('/src/game/scene.ts');
    // Grand Warden at source tile (33, 37) plus border and half a footprint.
    const point = iso(36, 40);
    scene.setZoom(1);
    scene.cameras.main.centerOn(point.x, point.y);
    scene.clampCamera();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await expect.poll(() => page.evaluate(() => {
    const { scene, model } = window.__game;
    return model.battle.defenders.filter(d => d.kind === 'hero').map(d => {
      const bar = scene.defenderBars.get(d.id);
      return bar?.group.visible && bar.fill.scaleX === 0.699219 &&
        !scene.defenderSprites.get(d.id)?.texture.key.startsWith('skeleton-')
        ? bar.label.text : '';
    }).sort();
  })).toEqual(['20', '50', '70', '70']);
  await page.screenshot({ path: `${out}/battle-${browserName}.png` });
  expect(await page.evaluate(() => {
    const { scene, model } = window.__game;
    const d = model.battle.defenders.find(d => d.kind === 'hero' && d.hero === 'warden');
    const bar = scene.defenderBars.get(d.id);
    const hp = d.hp;
    d.hp = d.maxHp / 2;
    scene.drawOverlay(0);
    const sample = [bar.fill.x, bar.fill.y, bar.fill.scaleX, bar.fill.scaleY];
    d.hp = 0;
    scene.drawOverlay(0);
    const dead = bar.group.visible;
    d.hp = hp;
    scene.drawOverlay(0);
    return { sample, dead, restored: bar.group.visible };
  })).toEqual({ sample: [-18.25, -24.050001, 0.353516, 0.699219], dead: false, restored: true });
  await page.locator('#battle-exit').tap();
  await page.waitForFunction(() => !window.__game.model.battle);
  // The model exits immediately. Phaser clears the battle objects in its next scene sync.
  await expect.poll(() => page.evaluate(() => window.__game.scene.defenderBars.size)).toBe(0);
  expect(errors).toEqual([]);
});
