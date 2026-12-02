import { test, expect } from '@playwright/test';

test('attack rows show the recorded names, army, result and available actions across viewport sizes', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').click();
  const id = await page.evaluate(async () => {
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    const { model: m } = window.__game;
    m.state.army.swordsman = 1;
    m.startBattle(0, true);
    m.step(.05);
    m.finishBattle();
    m.returnHome();
    const old = m.state.raidLog![0];
    delete old.replay;
    delete old.attackerName;
    old.replayUnavailable = 'limit';

    m.state.chiefName = 'Oakheart';
    m.state.trophies = 2;
    const army = emptyArmy();
    const kinds = ['swordsman', 'archer', 'giant', 'goblin', 'wallbreaker', 'balloon', 'wizard', 'healer', 'dragon', 'pekka'] as const;
    for (const k of kinds) army[k] = 1;
    m.state.army = army;
    m.state.spells = { ...emptySpells(), lightning: 1 };
    m.startLadder();
    for (const k of kinds) {
      m.activeTroop = k;
      if (!m.deploy(2.5, 2.5)) throw Error(`Deployment failed for ${k}`);
    }
    m.activeSpell = 'lightning';
    if (!m.castSpell(2.5, 2.5)) throw Error('Lightning failed');
    for (let i = 0; i < 20; i++) m.step(.05);
    m.finishBattle();
    m.returnHome();
    m.state.chiefName = 'Ironleaf';
    const latest = m.state.raidLog![0];
    latest.at = m.clock - 7_200_000;
    m.changed();
    return latest.id;
  });
  await page.getByRole('button', { name: 'Battle log', exact: true }).click();
  const log = page.getByRole('region', { name: 'Attack Log' });
  const row = log.locator(`[data-raid-id="${id}"]`);
  await expect(log.locator('article')).toHaveCount(2);
  await expect(row.locator('.log-players b')).toHaveText('Oakheart');
  await expect(row.locator('time')).toHaveText('2h ago');
  await expect(row.locator('.raid-score')).toContainText('Defeat');
  await expect(row.locator('.raid-loot')).toHaveText('-2');
  await expect(row.getByRole('img', { name: '0 of 3 stars' })).toBeVisible();
  const army = row.getByRole('group', { name: 'Troops and spells deployed' });
  await expect(army.locator('.composition > span')).toHaveCount(11);
  await expect(army.locator('.composition-level').first()).toHaveText('Lvl 1');
  const archive = log.locator('article').last();
  await expect(archive.locator('.log-players b')).toHaveText('Your army');
  await expect(archive.getByRole('button', { name: 'Replay unavailable' })).toBeDisabled();
  await expect(archive.locator('.replay-unavailable')).toContainText('recording limit');
  for (const [width, height] of [[1024,768],[844,390],[568,320],[320,568]]) {
    await page.setViewportSize({ width, height });
    await log.evaluate(el => { el.scrollTop = 0; });
    const watch = row.getByRole('button', { name: 'Watch replay' });
    const stats = row.getByRole('button', { name: 'Stats' });
    for (const el of [row.locator('h3'), row.locator('.raid-score'), watch, stats, row.getByRole('button', { name: 'Export replay' })]) {
      await expect(el).toBeInViewport({ ratio: .99 });
    }
    for (const el of [watch, stats, row.getByRole('button', { name: 'Export replay' })]) {
      const box = (await el.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    }
    const plate = (await row.locator('.log-entry').boundingBox())!;
    const score = (await row.locator('.log-outcome-face').boundingBox())!;
    const strip = (await army.boundingBox())!, replay = (await watch.boundingBox())!;
    expect(strip.y + strip.height).toBeLessThanOrEqual(replay.y + 1);
    if (width >= 568) {
      expect((score.x - plate.x) / plate.width).toBeCloseTo(.664, 2);
      expect((replay.x - plate.x) / plate.width).toBeCloseTo(.012, 2);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await army.focus();
  await army.press('End');
  const last = army.locator('.composition > span').last();
  const lastBox = (await last.boundingBox())!, stripBox = (await army.boundingBox())!;
  expect(lastBox.x + lastBox.width).toBeLessThanOrEqual(stripBox.x + stripBox.width + 1);
  await army.press('Home');
  expect(await army.evaluate(el => el.scrollLeft)).toBe(0);
  const stats = row.getByRole('button', { name: 'Stats' });
  await stats.click();
  await expect(stats).toHaveAttribute('aria-expanded', 'true');
  await expect(row.getByRole('region', { name: 'Attack stats' })).toContainText('LADDER');
  await stats.click();
  await expect(stats).toHaveAttribute('aria-expanded', 'false');
  const watch = row.getByRole('button', { name: 'Watch replay' });
  await watch.click();
  await expect(page.getByRole('slider', { name: 'Replay position' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to log' }).click();
  await expect(watch).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.state.trophies)).toBe(0);
});

test('the first practice attack records the deployed hero and its ability in the empty log', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.state.buildings = [makeBuilding(1, 'townhall', 36, 36, 12), makeBuilding(2, 'herohall', 36, 30)];
    m.state.king = { level: 5 };
    m.state.heroLineup = ['king'];
    m.state.army.swordsman = 1;
    m.changed();
  });
  const open = page.getByRole('button', { name: 'Battle log', exact: true });
  await open.click();
  const log = page.getByRole('region', { name: 'Attack Log' });
  await expect(log.getByRole('heading', { name: 'No attacks yet' })).toBeVisible();
  await log.getByRole('button', { name: 'Practice your defense' }).click();
  await page.evaluate(() => {
    const m = window.__game.model;
    if (!m.battle?.practice) throw Error('Practice did not open');
    if (!m.deployHero(2.5, 2.5) || !m.activateHeroAbility()) throw Error('King ability failed');
    m.step(.05);
    m.finishBattle();
  });
  await page.locator('.result-modal [data-action="home"]').click();
  await open.click();
  const attack = log.locator('.raid-record');
  await expect(attack).toHaveCount(1);
  const hero = attack.getByRole('img', { name: 'Barbarian King · Level 5 · Ability used' });
  for (const [width, height] of [[320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await expect(hero).toBeVisible();
    const gap = await attack.locator('.log-heroes').evaluate(section => {
      const label = section.querySelector('small')!.getBoundingClientRect();
      const card = section.querySelector('[role="img"]')!.getBoundingClientRect();
      return card.top - label.bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(-1);
  }
  await expect(attack.locator('.raid-loot')).toHaveText('Practice · no army losses or rewards');
  await attack.getByRole('button', { name: 'Stats' }).click();
  await expect(attack.getByRole('region', { name: 'Attack stats' })).toContainText('Barbarian King · Level 5 · Ability used');
});
