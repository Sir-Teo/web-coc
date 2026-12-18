import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });
const dir = 'output/menu-evidence/battle-score-19';

test('a tray rebuild preserves star feedback, socket order and compact damage placement', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openVillage(page);
  await expect(page.locator('#loading')).toBeHidden();
  await page.evaluate(() => {
    const { model: m, scene, hud } = window.__game;
    scene.paused = true;
    m.state.army.swordsman = 10;
    m.townhall!.level = 7;
    m.startLadder();
    m.activeTroop = 'swordsman';
    m.deploy(2, 2);
    hud.render();
    scene.sync();
  });
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  await expect(page.locator('.cloud-veil')).toBeHidden();
  const plate = page.locator('.score-plate');
  await expect(plate).toContainText('Overall Damage');
  await expect(plate.locator('img')).toHaveCount(3);
  const progression = await page.evaluate(() => {
    const { model, hud } = window.__game;
    const b = model.battle!;
    const hall = b.buildings.find(({ kind }) => kind === 'townhall')!;
    hall.hp = 0;
    model.refreshBattleScore();
    hud.render();
    const callout = document.querySelector('#star-callout')!;
    const first = callout.firstElementChild;
    hud.render();
    return {
      count: b.stars,
      same: !!first && callout.firstElementChild === first,
      spin: callout.querySelector('img')?.getAnimations()[0]?.effect?.getTiming().duration,
    };
  });
  expect(progression).toEqual({ count: 1, same: true, spin: 2000 });
  const flash = plate.locator('.score-flash');
  await expect(flash).toHaveCount(1);
  const glow = await flash.evaluate(async el => {
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 67;
    }
    const rays = getComputedStyle(el, '::after');
    const img = new Image();
    img.src = rays.backgroundImage.split('"')[1];
    await img.decode();
    return [rays.mixBlendMode, img.naturalWidth, img.naturalHeight];
  });
  expect(glow).toEqual(['plus-lighter', 22 * 64, 64]);
  await expect(page.locator('#star-callout')).toHaveText('Awesome!');
  await expect(plate.locator('img').first()).toHaveAttribute('src', /score-earned.png/);
  await expect(plate.locator('img').last()).toHaveAttribute('src', /score-empty.png/);
  await page.locator('#star-callout').evaluate((el) => {
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 600;
    }
  });
  await page.screenshot({ path: `${dir}/first-star.png` });
  const fade = await page.locator('#star-callout b').evaluate(el => {
    const animation = el.getAnimations()[0];
    return [600, 1450, 1850, 2000].map(time => {
      animation.currentTime = time;
      return Number(getComputedStyle(el).opacity);
    });
  });
  expect(fade).toEqual([1, 0, 0, 0]);
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.state.settings.reducedMotion = true;
    const b = model.battle!;
    for (const building of b.buildings) {
      if (b.destruction >= 50) break;
      if (building.kind !== 'wall') building.hp = 0;
      model.refreshBattleScore();
    }
    hud.render();
  });
  await expect(flash).toHaveCount(0);
  await expect(page.locator('#star-callout')).toHaveText('Excellent!');
  await expect(page.locator('#battle-stars')).toHaveAttribute('data-stars', '2');
  expect(
    await page
      .locator('#star-callout')
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
  await expect(page.locator('#star-callout')).toBeHidden();
  for (const [width, height] of [
    [844, 390],
    [568, 320],
    [390, 844],
    [320, 480],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    const score = page.locator('.destruction');
    await expect(score).toBeInViewport({ ratio: 1 });
    if (width < height) {
      const hit = await score.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const y = box.top + box.height / 2;
        return {
          center: document.elementFromPoint(innerWidth / 2, y)?.tagName,
          protected: el.contains(document.elementFromPoint(box.left + box.width / 2, y)),
        };
      });
      expect(hit).toEqual({ center: 'CANVAS', protected: true });
    }
    const conflicts = await score.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return Array.from(
        document.querySelectorAll(
          '.deploy-tray,.battle-bottom button,.battle-clock,.battle-enemy,.prep-banner',
        ),
      )
        .filter((other) => {
          const o = other.getBoundingClientRect();
          return (
            o.width &&
            o.height &&
            o.bottom > r.top &&
            o.right > r.left &&
            o.top < r.bottom &&
            o.left < r.right
          );
        })
        .map((other) => other.className);
    });
    expect(conflicts).toEqual([]);
    await page.evaluate(async () => {
      const frame = () =>
        new Promise<void>((resolve) => window.__game.game.events.once('postrender', resolve));
      await frame();
      await frame();
    });
    await page.screenshot({ path: `${dir}/live-${width}.png` });
  }
});

test('replay inspection works after deployment with touch and keyboard, and a seek clears it', async ({
  page,
}) => {
  await openVillage(page);
  await expect(page.locator('#loading')).toBeHidden();
  await page.evaluate(() => {
    const { model: m, scene, hud } = window.__game;
    scene.paused = true;
    m.state.army.swordsman = 10;
    m.startCampaign(0, false);
    m.activeTroop = 'swordsman';
    m.deploy(2, 2);
    for (let i = 0; i < 80; i++) m.step(0.05);
    m.finishBattle();
    m.returnHome();
    m.startReplay(m.state.raidLog![0].id);
    m.replay!.paused = true;
    m.seekReplay(1);
    while (m.replay!.seeking) m.step(0.05);
    scene.paused = false;
    scene.sync();
    hud.render();
  });
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  await expect(page.locator('.cloud-veil')).toBeHidden();
  const target = await page.evaluate(() => {
    const { model: m, scene } = window.__game;
    const cannon = m.battle!.buildings.find((b) => b.kind === 'cannon')!;
    scene.focusBuilding(cannon.id);
    scene.cameras.main.preRender();
    const point = scene.screenFor(cannon.x + 1.5, cannon.y + 1.5);
    return {
      x: point.x,
      y: point.y,
      id: cannon.id,
      tile: { x: cannon.x, y: cannon.y },
      started: m.battle!.started,
      before: JSON.stringify([m.state.army, m.state.raidLog, m.battle, m.replay]),
    };
  });
  expect(target.started).toBe(true);
  await expect(page.locator('.battle-clock')).toContainText('Replay ends in:');
  await expect(page.locator('#battle-timer')).toHaveText('3s');
  await page.touchscreen.tap(target.x, target.y);
  await expect(page.locator('#toast')).toContainText('Cannon');
  await expect(page.locator('#toast')).toContainText('Range');
  expect(await page.evaluate(() => window.__game.model.selected)).toBe(target.id);
  await page.screenshot({ path: `${dir}/inspect.png` });
  await page.keyboard.press('m');
  await page.evaluate((tile) => {
    const { model, scene } = window.__game;
    model.selected = null;
    scene.keyCursor = tile;
  }, target.tile);
  await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.__game.model.selected)).toBe(target.id);
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      return JSON.stringify([m.state.army, m.state.raidLog, m.battle, m.replay]);
    }),
  ).toEqual(target.before);
  await page.evaluate(() => window.__game.model.seekReplay(0.5));
  expect(await page.evaluate(() => window.__game.model.selected)).toBeNull();
  await expect(page.locator('#star-callout')).toBeHidden();
});
