import { expect, test, type Page } from '@playwright/test';
import reference from '../../reference/hud/phone-raid-hud.json' with { type: 'json' };

test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });

async function findOpponent(page: Page) {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({timeout: 60_000});
  await page.locator('[data-action="skip-tutorial"]').tap();
  const cap = await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.townhall.level = 14;
    m.state.gold = 18000;
    m.state.buildings.push(makeBuilding(m.state.nextId++, 'herohall', 4, 30, 7),
      makeBuilding(m.state.nextId++, 'pethouse', 10, 30, 1));
    m.state.king = {level: 5};
    m.state.heroLineup = ['king'];
    m.state.pets = {levels: {lassi: 1}, assigned: {king: 'lassi'}};
    m.addMagicItem('hero-potion', 2);
    m.changed();
    return m.townHallHeroLevel('king');
  });
  await page.locator('.attack-btn').tap();
  await page.getByRole('button', {name: /Find a Match for/}).tap();
  await page.getByRole('button', {name: 'Attack!', exact: true}).tap();
  await expect(page.locator('.cloud-veil')).toBeHidden();
  await page.waitForFunction(() => window.__game.model.battle && !window.__game.scene.battleArtPending());
  return cap;
}

test('the scouting potion confirms on the field, deploys a boosted King and retains his level in Battle Log playback', async ({page}) => {
  const cap = await findOpponent(page);
  const boost = page.getByRole('button', {name: 'Boost Heroes', exact: true});
  const card = page.locator('[data-action="hero-select:king"]');
  await expect(card.locator('.troop-level')).toHaveText('★ 5');
  await expect(card.locator('.raid-pet')).toHaveAttribute('title', 'L.A.S.S.I, level 1');
  await expect(card.locator('.hero-health')).toBeHidden();
  const face = await boost.locator('.raid-boost-face').boundingBox();
  const bounds = reference.widePhone.heroBoostAt844x390.face;
  for (const [i, key] of (['x','y','width','height'] as const).entries())
    expect(Math.abs(face![key] - bounds[i]), key).toBeLessThanOrEqual(2);
  expect((await boost.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await card.tap();
  await boost.tap();
  const dialog = page.getByRole('dialog', {name: 'Boost Heroes?'});
  await expect(dialog).toContainText('Use Hero Potion to temporarily boost all Heroes and Pets');
  await expect(dialog).toContainText('1h');
  await expect(page.locator('#hud')).toHaveAttribute('inert','');
  await dialog.getByRole('button', {name: 'Cancel'}).tap();
  await expect(boost).toBeFocused();
  await expect(card).toHaveClass(/selected/);
  expect(await page.evaluate(() => window.__game.model.magicItemCount('hero-potion'))).toBe(2);
  await boost.tap();
  await dialog.getByRole('button', {name: 'Okay'}).tap();
  await expect(dialog).toHaveCount(0);
  await expect(boost).toHaveCount(0);
  await expect(card).toBeFocused();
  await expect(card).toHaveAccessibleDescription('Level ' + cap + ' with Hero Potion. L.A.S.S.I, level 10');
  await expect(card.locator('.hero-level-boost')).toHaveCSS('background-image', /raid-hero-level-boost/);
  await expect(card.locator('.troop-level')).toHaveText('★ ' + cap);
  const point = await page.evaluate(() => {
    const {model, scene, game} = window.__game;
    for (let x=2.5; x<46; x++) for (let y=2.5; y<46; y++) {
      const p = scene.screenFor(x,y);
      if (!model.deployBlocked(x,y) && document.elementFromPoint(p.x,p.y) === game.canvas) return p;
    }
    throw Error('No open deployment tile');
  });
  await page.touchscreen.tap(point.x,point.y);
  await expect.poll(() => page.evaluate(() => window.__game.model.battle.units.find(u => u.hero === 'king')?.level)).toBe(cap);
  await expect(card.locator('.hero-health')).toBeVisible();
  await page.locator('[data-action="surrender"]').tap();
  await page.locator('[data-action="end"]').tap();
  await page.locator('.result-modal [data-action="home"]').tap();
  await page.locator('[data-action="battle-log"]').tap();
  await page.locator('.battle-log-body [data-action^="replay:"]').first().tap();
  await expect(page.locator('[data-replay-stock="hero"][data-kind="king"] small')).toHaveText(String(cap));
  await expect(page.locator('[data-replay-stock="hero"][data-kind="king"] .hero-level-boost')).toHaveCSS('background-image', /raid-hero-level-boost/);
  await expect(page.locator('[data-replay-stock="hero"][data-kind="king"]')).toHaveAccessibleDescription('L.A.S.S.I, level 10');
  await expect(boost).toHaveCount(0);
  expect(await page.evaluate(() => window.__game.model.magicItemCount('hero-potion'))).toBe(1);
});

test('rotation keeps the three scout actions reachable and a stale review cannot spend a potion', async ({page}) => {
  await findOpponent(page);
  // Hold the simulation clock for the four rotations. Expire preparation explicitly below.
  await page.evaluate(() => window.__game.game.loop.sleep());
  const boost = page.getByRole('button', {name: 'Boost Heroes', exact: true});
  const dialog = page.getByRole('dialog', {name: 'Boost Heroes?'});
  for (const viewport of [{width:568,height:320}, {width:320,height:568}, {width:1024,height:768}, {width:844,height:390}]) {
    await page.setViewportSize(viewport);
    const buttons = [page.locator('#battle-exit'), boost, page.locator('[data-action="next-regular"]')];
    const boxes = [];
    for (const button of buttons) {
      await expect(button).toBeInViewport({ratio:.98});
      boxes.push((await button.boundingBox())!);
    }
    expect(boxes[0].x + boxes[0].width).toBeLessThanOrEqual(boxes[1].x + 1);
    expect(boxes[1].x + boxes[1].width).toBeLessThanOrEqual(boxes[2].x + 1);
    await boost.tap();
    await expect(dialog.getByRole('button', {name:'Okay'})).toBeInViewport({ratio:.98});
    await page.keyboard.press('Escape');
    await expect(boost).toBeFocused();
  }
  await boost.tap();
  await page.evaluate(() => window.__game.model.findRegularMatch(true));
  await expect(dialog).toHaveCount(0);
  await boost.tap();
  await page.evaluate(() => { const m = window.__game.model; for (let i=0;i<3;i++) m.step(10); });
  await expect(dialog).toHaveCount(0);
  await expect(boost).toHaveCount(0);
  await expect(page.locator('#battle-exit')).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.magicItemCount('hero-potion'))).toBe(2);
});
