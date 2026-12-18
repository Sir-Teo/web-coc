import { expect, test } from '@playwright/test';
import deployment from '../../reference/hud/deployment-19.json' with { type: 'json' };
import settings from '../../reference/hud/settings-19.json' with { type: 'json' };
import { openVillage } from './open-village';

test.use({
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
  viewport: { width: 1200, height: 800 },
});

test('Use Two Rows persists, keeps both ranks playable and pages to spells', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openVillage(page, 'tap');
  const tap = (name: string) => page.locator(`[data-action="${name}"]`).first().tap();
  await tap('settings');
  const toggle = page.getByRole('switch', { name: 'Use Two Rows' });
  await expect(toggle).not.toBeChecked();
  const music = page.locator('#music-volume'),
    sound = page.locator('#effects-volume');
  await expect(music).toBeVisible();
  const left = (await music.boundingBox())!,
    right = (await sound.boundingBox())!;
  expect(left.y).toBe(right.y);
  expect(left.width).toBe(300);
  expect(right.x - left.x).toBeCloseTo(358, 0);
  const help = page.locator('[data-setting="two-row-deployment"] summary');
  await help.tap();
  await expect(page.locator('#setting-two-row-deployment-note')).toBeVisible();
  await expect(toggle).not.toBeChecked();
  await help.tap();
  await toggle.tap();
  await expect(toggle).toBeChecked();
  await page.screenshot({ path: 'output/menu-evidence/settings/settings.png' });
  await tap('deployment-size');
  await expect(toggle).toBeChecked();
  const scale = page.getByRole('slider', { name: 'Deployment Bar Size' });
  const sample = page.locator('.size-samples img').first();
  const [slotWidth, slotHeight] = deployment.assets.unit.size;
  const frame = page.locator('[data-panel="deployment-size"]');
  const box = (await frame.boundingBox())!;
  await expect(frame.locator('#modal-title')).toHaveCSS(
    'font-size',
    settings.textSizes.adjust + 'px',
  );
  await expect(frame.locator('.size-rows h2')).toHaveCSS(
    'font-size',
    settings.textSizes.twoRows + 'px',
  );
  const slider = (await scale.boundingBox())!;
  expect(slider.width).toBeCloseTo(settings.assets['size-track'].size[0] * settings.sliderScale, 0);
  expect(slider.x - box.x - box.width / 2).toBeCloseTo(settings.adjust.slider.x, 0);
  for (const [selector, slot] of [
    ['.size-reset', settings.adjust.reset_button],
    ['.size-state', settings.adjust.on_off_button],
  ] as const) {
    const face = (await frame.locator(selector).boundingBox())!;
    expect(Math.abs(face.x + face.width / 2 - box.x - box.width / 2 - slot.x)).toBeLessThan(1);
    expect(Math.abs(face.y + face.height / 2 - box.y - box.height / 2 - slot.y)).toBeLessThan(1);
  }
  const original = (await sample.boundingBox())!.width;
  await scale.press('End');
  await expect(scale).toHaveValue('135');
  expect((await sample.boundingBox())!.width).toBeGreaterThan(original);
  await tap('reset-deployment-size');
  await expect(scale).toHaveValue('100');
  await toggle.tap();
  await expect(page.locator('.size-preview')).toHaveAttribute('data-rows', '1');
  await toggle.tap();
  await scale.press('Home');
  await expect(scale).toHaveValue('60');
  await expect(page.locator('.size-controls output')).toHaveText('60%');
  await page.screenshot({ path: 'output/menu-evidence/settings/size.png' });
  for (const [width, height] of [
    [320, 480],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(scale).toHaveValue('80');
    await expect(scale).toHaveAttribute('max', '150');
    await expect(page.locator('.size-controls output')).toHaveText('80%');
    expect(await page.evaluate(() => window.__game.model.state.settings.deploymentSize)).toBe(60);
    await expect(scale).toBeInViewport({ ratio: 1 });
    await expect(toggle).toBeInViewport({ ratio: 1 });
    const face = (await page.locator('.size-samples .deployment-face').first().boundingBox())!;
    expect(face.width / face.height).toBeCloseTo(slotWidth / slotHeight, 2);
    await page.screenshot({ path: `output/menu-evidence/settings/size-${width}.png` });
  }
  await page.getByRole('button', { name: 'Back to Settings' }).tap();
  await expect(page.locator('[data-action="deployment-size"]')).toBeFocused();
  await page.evaluate(async () => {
    const { saveGame } = await import('/src/game/save.ts');
    if (!(await saveGame(window.__game.model.state))) throw Error('could not save village');
  });
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await tap('settings');
  await expect(toggle).toBeChecked();
  await tap('deployment-size');
  await expect(scale).toHaveValue('80');
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    const { model: m, scene } = window.__game;
    m.state.obstacles = [];
    m.state.buildings = [
      makeBuilding(1, 'townhall', 36, 36, 18),
      makeBuilding(2, 'herohall', 36, 30, 1),
      makeBuilding(3, 'pethouse', 30, 36, 1),
    ];
    m.state.king = { level: 1 };
    m.state.pets = { levels: { lassi: 1 }, assigned: { king: 'lassi' } };
    m.state.heroLineup = ['king'];
    m.state.army = {
      ...emptyArmy(),
      swordsman: 5,
      archer: 1,
      giant: 1,
      goblin: 1,
      wallbreaker: 1,
      balloon: 1,
      wizard: 1,
      healer: 1,
      dragon: 1,
    };
    m.state.spells = { ...emptySpells(), lightning: 1, heal: 1, rage: 1 };
    m.state.nextId = 100;
    m.startBattle(0, true);
    m.changed();
    scene.sync();
  });
  const tray = page.locator('#deployment-cards');
  await expect(tray).toHaveAttribute('data-rows', '2');
  await expect(tray.locator('.troop-card').first()).toHaveCSS('zoom', '0.8');
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
  await page.evaluate(() => (window.__game.scene.paused = true));
  for (const [width, height] of [
    [1200, 800],
    [844, 390],
    [568, 320],
    [390, 844],
    [320, 480],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await tray.evaluate((el) => {
      el.scrollLeft = 0;
    });
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await expect(tray.locator('.troop-card').first()).toHaveCSS(
      'zoom',
      width === 1200 ? '0.6' : '0.8',
    );
    const hit = await tray.evaluate((el, ratio) => {
      const cards = Array.from(el.querySelectorAll<HTMLButtonElement>('.troop-card'));
      const rects = cards.map((c) => c.getBoundingClientRect());
      const badge = (selector: string) => cards[0].querySelector(selector)!.getBoundingClientRect();
      const pet = badge('.slot-pet'),
        level = badge('.troop-level'),
        health = badge('.hero-health');
      const { scene, game, model } = window.__game;
      const villageVisible = model.battle!.buildings.every((building) => {
        const p = scene.screenFor(building.x + 1.5, building.y + 1.5);
        return document.elementFromPoint(p.x, p.y) === game.canvas;
      });
      return {
        villageVisible,
        count: cards.length,
        proportional: cards.every((card, i) => {
          const face = card.querySelector('.deployment-face')!.getBoundingClientRect();
          const target = rects[i];
          return (
            Math.abs(face.width - face.height * ratio) < 0.5 &&
            Math.abs(face.left + face.right - target.left - target.right) < 1
          );
        }),
        petClear: pet.bottom <= level.top && pet.right <= health.left,
        packed: rects.every((r, i) => i % 2 === 0 || r.x === rects[i - 1].x),
        sameColumn: rects[0].x === rects[1].x && rects[1].top >= rects[0].bottom,
        sameRow: rects[2].x >= rects[0].right && Math.abs(rects[2].top - rects[0].top) <= 5,
        inBounds: rects.every((r) => r.width >= 44 && r.height >= 44 && r.bottom <= innerHeight),
        reachable: cards.slice(0, 4).every((c, i) => {
          const r = rects[i];
          return c.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }),
        noVerticalScroll: el.scrollHeight <= el.clientHeight + 1,
        field:
          document.elementFromPoint(innerWidth / 2, innerHeight * 0.45) ===
          window.__game.game.canvas,
      };
    }, slotWidth / slotHeight);
    expect(hit, width + 'px').toEqual({
      villageVisible: true,
      count: 13,
      proportional: true,
      petClear: true,
      packed: true,
      sameColumn: true,
      sameRow: true,
      inBounds: true,
      reachable: true,
      noVerticalScroll: true,
      field: true,
    });
    await page.screenshot({ path: `output/menu-evidence/settings/attack-${width}.png` });
  }
  // Rotation should preserve a player's pan once they leave the opening view.
  const center = await page.evaluate(() => {
    const camera = window.__game.scene.cameras.main;
    camera.scrollX += 60;
    return camera.scrollX + camera.width / 2;
  });
  for (const [width, height] of [
    [568, 320],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      () => window.__game.scene.cameras.main.width === Math.floor(innerWidth * devicePixelRatio),
    );
    expect(
      await page.evaluate(() => {
        const camera = window.__game.scene.cameras.main;
        return camera.scrollX + camera.width / 2;
      }),
    ).toBeCloseTo(center, 2);
  }
  const strip = page.locator('.deployment-strip');
  const cards = tray.locator('.troop-card');
  await expect(strip).toHaveAttribute('data-overflow-right', '');
  await expect(strip).not.toHaveAttribute('data-overflow-left', '');
  await expect(cards.first().locator('.slot-pet')).toBeVisible();
  await expect(cards.first().locator('.deployment-face')).toHaveCSS(
    'background-image',
    /deployment-hero[.]png/,
  );
  await expect(cards.nth(1).locator('.deployment-face')).toHaveCSS(
    'background-image',
    /deployment-unit[.]png/,
  );
  await expect(cards.last().locator('.deployment-face')).toHaveCSS(
    'background-image',
    /deployment-spell[.]png/,
  );
  const selected = () => tray.locator('.troop-card.selected').getAttribute('data-action');
  const initial = await selected();
  await cards.first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(cards.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(cards.nth(3)).toBeFocused();
  await page.keyboard.press('End');
  await expect(cards.last()).toBeFocused();
  await expect(cards.last()).toBeInViewport({ ratio: 1 });
  await expect(strip).toHaveAttribute('data-overflow-left', '');
  await expect(strip).not.toHaveAttribute('data-overflow-right', '');
  await page.keyboard.press('Home');
  await expect(cards.first()).toBeFocused();
  await expect(strip).not.toHaveAttribute('data-overflow-left', '');
  expect(await selected()).toBe(initial);
  await tray.locator('.troop-card').nth(1).tap();
  await expect(tray.locator('.troop-card').nth(1)).toHaveClass(/selected/);
  const scrollRight = page.getByRole('button', { name: 'Scroll army right' });
  const scrollLeft = page.getByRole('button', { name: 'Scroll army left' });
  await scrollRight.tap();
  await expect(tray.locator('.spell-card').first()).toBeInViewport({ ratio: 1 });
  await tap('spell:rage');
  await expect(tray.locator('[data-action="spell:rage"]')).toHaveClass(/selected/);
  const point = await page.evaluate(() => {
    const { scene, game, model } = window.__game;
    const hall = model.battle!.buildings.find((b) => b.kind === 'townhall')!;
    for (let x = hall.x; x < hall.x + 4; x++)
      for (let y = hall.y; y < hall.y + 4; y++) {
        // Mobile WebKit sends integer touch coordinates. Leave room for
        // rounding and contact near the lower edge of the scout banner.
        const position = scene.screenFor(x + 0.5, y + 0.5);
        const p = { x: Math.round(position.x), y: Math.round(position.y) };
        if (
          p.y > innerHeight * 0.3 &&
          p.y < innerHeight * 0.55 &&
          [-12, 0, 12].every((dy) => document.elementFromPoint(p.x, p.y + dy) === game.canvas)
        )
          return p;
      }
    throw Error('No visible cast point');
  });
  await page.touchscreen.tap(point.x, point.y);
  await expect(tray.locator('[data-action="spell:rage"]')).toBeDisabled();
  await expect(scrollRight).toBeHidden();
  await scrollLeft.tap();
  await expect(tray.locator('.hero-card')).toBeInViewport({ ratio: 1 });
  expect(errors).toEqual([]);
});

test('phone maximum keeps the two-row tray reachable without covering the field', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openVillage(page, 'tap');
  const tap = (name: string) => page.locator(`[data-action="${name}"]`).first().tap();
  await tap('settings');
  await tap('deployment-size');
  const size = page.locator('#deployment-size');
  await size.press('End');
  await expect(size).toHaveValue('150');
  await tap('two-row-deployment');
  await expect(page.locator('.size-preview')).toHaveAttribute('data-rows', '2');
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(size).toHaveValue('135');
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(size).toHaveValue('150');
  await tap('close');
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    scene.paused = true;
    model.state.army.swordsman = 10;
    model.state.army.archer = 10;
    model.startBattle(0, true);
    model.changed();
    scene.sync();
  });
  const cards = page.locator('#deployment-cards .troop-card');
  await expect(cards.first()).toBeVisible();
  for (const [width, height] of [
    [568, 320],
    [844, 390],
    [390, 844],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(cards.first()).toHaveCSS('zoom', width === 1200 ? '1.35' : '1.5');
    await expect(cards.nth(1)).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath(`maximum-${width}.png`) });
    const hit = await cards.evaluateAll(
      (list) =>
        list.slice(0, 2).every((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.width >= 44 &&
            r.height >= 44 &&
            el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          );
        }) &&
        document.elementFromPoint(innerWidth / 2, innerHeight * 0.45) === window.__game.game.canvas,
    );
    expect(hit, width + 'px').toBe(true);
  }
});
