import { expect, test, type Page } from '@playwright/test';

test.use({ hasTouch: true, viewport: {width: 1200, height: 675} });

async function scout(page: Page) {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({timeout:60000});
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall.level = 10;
    m.state.gold = 18000;
    m.state.regularMatchSeed = 1;
    m.changed();
  });
  await page.locator('.attack-btn').tap();
  await page.getByRole('button', {name:'Find a Match for 900 gold'}).tap();
  await page.getByRole('button', {name:'Attack!',exact:true}).tap();
  await expect(page.locator('.battle-enemy h2')).toHaveText('Lava & Loons');
  await expect(page.locator('.cloud-veil')).toBeHidden();
  await page.waitForFunction(() => !window.__game.scene.battleArtPending());
}

async function tapBuilding(page: Page, kind: string) {
  const point = await page.evaluate(kind => {
    const { model, scene, game } = window.__game;
    for (const b of model.buildings.filter(b => b.kind === kind)) {
      for (let x=b.x+.25; x<b.x+2.9; x+=.5) for (let y=b.y+.25; y<b.y+2.9; y+=.5) {
        const p = scene.screenFor(x,y);
        if (document.elementFromPoint(p.x,p.y) !== game.canvas) continue;
        const world = scene.cameras.main.getWorldPoint(p.x,p.y);
        if (scene.pickBuilding(world.x,world.y,{x,y})?.id === b.id) return p;
      }
    }
    throw Error('No exposed ' + kind);
  }, kind);
  await page.touchscreen.tap(point.x,point.y);
}

test('touch inspection shows all matching ranges and labels until the first legal deployment', async ({page}) => {
  await scout(page);
  const troop = page.locator('[data-action="troop:archer"]');
  await troop.tap();
  const summary = page.locator('.tactical-summary');
  await tapBuilding(page, 'airdefense');
  await expect(summary).toHaveText('Air Defense. Level 7. Range 10 tiles. 4 matching buildings');
  await expect(page.locator('.raid-placement-hint')).toBeVisible();
  await expect(page.locator('.prep-banner')).toHaveCSS('clip-path','inset(50%)');
  await expect(troop.locator('.troop-count')).toHaveText('x10');
  const field = () => page.evaluate(() => {
    const {scene,model} = window.__game;
    const rings = scene.children.getByName('Tactical ranges').list.filter(child => child.type === 'Image');
    const letters = Array.from(document.querySelectorAll<HTMLElement>('.tactical-field-target'));
    return {
      ids: [...new Set(rings.map(r => Number(r.name)))].sort(),
      matching: model.tacticalTargets.map(t => t.building.id).sort(),
      diameters: rings.map(r => Math.round(r.displayWidth / (64 * Math.SQRT2))),
      labels: letters.reduce((n, l) => n + l.children.length, 0),
      nameWidths: letters.map(l => l.firstElementChild!.getBoundingClientRect().width),
    };
  });
  await expect.poll(async () => (await field()).diameters).toEqual([10,10,10,10]);
  const air = await field();
  expect(air.ids).toEqual(air.matching);
  expect(air.diameters).toEqual([10,10,10,10]);
  expect(air.labels).toBe(8);
  expect(Math.max(...air.nameWidths)-Math.min(...air.nameWidths)).toBeLessThan(1);
  await tapBuilding(page, 'mortar');
  await expect(summary).toContainText('Range 4–11 tiles. 4 matching buildings');
  await expect.poll(async () => (await field()).diameters.length).toBe(8);
  const mortars = await field();
  expect(mortars.ids).toEqual(mortars.matching);
  expect(mortars.diameters.sort((a,b) => a-b)).toEqual([4,4,4,4,11,11,11,11]);
  expect(air.ids.some(id => mortars.ids.includes(id))).toBe(false);
  await tapBuilding(page, 'goldstorage');
  await expect(summary).toContainText('60,000 Gold. 4 matching buildings');
  await expect.poll(async () => (await field()).diameters).toHaveLength(0);
  const placement = await page.evaluate(() => {
    const {scene,model,game}=window.__game;
    for(let x=2.5;x<46;x++) for(let y=2.5;y<46;y++) {
      const p=scene.screenFor(x,y);
      if(!model.deployBlocked(x,y) && document.elementFromPoint(p.x,p.y)===game.canvas) return p;
    }
    throw Error('No exposed deployment tile');
  });
  await page.touchscreen.tap(placement.x,placement.y);
  await expect(troop.locator('.troop-count')).toHaveText('x9');
  await expect(summary).toBeEmpty();
  await expect.poll(async () => (await field()).labels).toBe(0);
  await tapBuilding(page, 'airdefense');
  await expect(summary).toBeEmpty();
});

test('the map cursor inspects a group and a paid skip clears it on the next village', async ({page}) => {
  await page.setViewportSize({width:844,height:390});
  await scout(page);
  await page.keyboard.press('m');
  const offset = await page.evaluate(() => {
    const {scene,model}=window.__game;
    const t = model.buildings.filter(b => b.kind === 'archertower')
      .sort((a,b) => Math.hypot(a.x-scene.keyCursor.x,a.y-scene.keyCursor.y)-Math.hypot(b.x-scene.keyCursor.x,b.y-scene.keyCursor.y))[0];
    return {x:t.x+1-scene.keyCursor.x,y:t.y+1-scene.keyCursor.y};
  });
  for(let i=0;i<Math.abs(offset.x);i++) await page.keyboard.press(offset.x>0?'ArrowRight':'ArrowLeft');
  for(let i=0;i<Math.abs(offset.y);i++) await page.keyboard.press(offset.y>0?'ArrowDown':'ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.locator('.tactical-summary')).toContainText('6 matching buildings');
  await page.getByRole('button',{name:'Next opponent for 900 gold'}).tap();
  await expect(page.locator('.battle-enemy h2')).not.toHaveText('Lava & Loons');
  await expect(page.locator('.tactical-summary')).toBeEmpty();
  await expect.poll(() => page.evaluate(() => document.querySelectorAll('.tactical-field-target').length)).toBe(0);
});

test('the scouting labels follow the field when the player pans, zooms and rotates the screen', async ({page}) => {
  await scout(page);
  await tapBuilding(page, 'airdefense');
  const label = page.locator('.tactical-field-target').first();
  await expect(label).toBeVisible();
  const alignment = () => page.evaluate(() => {
    const {model,scene}=window.__game;
    const labels=Array.from(document.querySelectorAll<HTMLElement>('.tactical-field-target'));
    return Math.max(...labels.map(l => {
      const rect=l.getBoundingClientRect();
      const building=model.buildings.find(b => b.id===Number(l.dataset.building))!;
      const centre=scene.screenFor(building.x+1.5,building.y+1.5);
      return Math.abs(centre.x-rect.left-rect.width/2);
    }));
  });
  await expect.poll(alignment).toBeLessThan(1);
  const start=await label.boundingBox();
  await page.mouse.move(610,270);
  await page.mouse.down();
  await page.mouse.move(690,290,{steps:7});
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await label.boundingBox())!.x-start!.x)).toBeGreaterThan(12);
  await expect.poll(alignment).toBeLessThan(1);
  const width=(await label.boundingBox())!.width;
  await page.mouse.wheel(0,-230);
  await expect.poll(async () => (await label.boundingBox())!.width).toBeGreaterThan(width+2);
  await expect.poll(alignment).toBeLessThan(1);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(alignment).toBeLessThan(1);
  await expect(page.locator('.tactical-field-target')).toHaveCount(4);
  await expect(page.locator('.prep-banner')).toHaveCSS('clip-path','inset(50%)');
});
