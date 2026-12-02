import { test, expect, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').click();
});

function villageLedger(page: Page) {
  return page.evaluate(() => {
    const s = window.__game.model.state;
    return { gold: s.gold, elixir: s.elixir, trophies: s.trophies, army: s.army, spells: s.spells,
      log: s.raidLog?.map(row => [row.id, row.result]), remaining: s.nativeCampaign?.remaining };
  });
}

async function watchToEnd(page: Page) {
  const range = page.getByRole('slider', { name: 'Replay position' });
  await range.focus();
  await range.press('End');
  await expect(page.getByRole('region', { name: 'Replay results' })).toBeVisible({ timeout: 30_000 });
}

test('campaign replay separates storage overflow from loot left and returns to its Battle Log entry', async ({ page }) => {
  test.setTimeout(120_000);
  const id = await page.evaluate(async () => {
    const { model: m } = window.__game;
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    m.state.chiefName = 'Oakheart';
    m.state.army = { ...emptyArmy(), wizard: 3 };
    m.state.spells = { ...emptySpells(), lightning: 8 };
    m.state.spellLevels = { ...m.state.spellLevels!, lightning: 9 };
    m.state.gold = 0;
    m.state.elixir = m.resourceCap('elixir') - 123;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(3, 0, 8);
    m.startBattle(8, false, 'goblin-v1');
    m.activeTroop = 'wizard';
    for (let i = 0; i < 3; i++) if (!m.deploy(2.5, 2.5)) throw Error('Wizard deployment failed');
    m.step(.05);
    const targets = m.battle!.buildings.filter(v => ['goldstorage', 'elixirstorage', 'townhall'].includes(v.kind))
      .sort((a, b) => Number(a.kind === 'townhall') - Number(b.kind === 'townhall'));
    m.activeSpell = 'lightning';
    for (const v of targets) {
      for (let i = 0; i < 3 && m.battle!.spells.lightning; i++) {
        if (!m.castSpell(v.x + 1.5, v.y + 1.5)) throw Error('Lightning deployment failed');
      }
    }
    for (let i = 0; i < 320 && !m.battle!.finished; i++) m.step(.05);
    m.finishBattle();
    m.state.chiefName = 'Ironleaf';
    return m.state.raidLog![0].id;
  });
  const ledger = await villageLedger(page);
  expect(ledger.log![0][1]).toMatchObject({ elixir: 123, lostLoot: { elixir: 5210 }, destruction: 50, stars: 1 });
  await page.getByRole('button', { name: 'Return Home' }).click();
  await page.locator('[data-action="battle-log"]').click();
  const watch = page.locator(`[data-action="replay:${id}"]`);
  await watch.click();
  const field = page.getByRole('region', { name: 'Attack replay' });
  const remaining = field.getByRole('region', { name: 'Defender' });
  const gained = field.getByRole('region', { name: 'Attacker' });
  await expect(remaining.getByRole('heading', { name: 'Maginot Line' })).toBeVisible();
  await expect(gained.getByRole('heading', { name: 'Oakheart' })).toBeVisible();
  await page.getByRole('slider', { name: 'Replay position' }).press('Home');
  await expect(remaining.locator('[data-loot="elixir"]')).toHaveText('8,000');
  await expect(gained.locator('[data-replay-gain="elixir"]')).toHaveText('0');
  for (const [width, height] of [[1024, 768], [844, 390], [568, 320], [320, 568]]) {
    await page.setViewportSize({ width, height });
    for (const part of [remaining, gained, field.locator('.replay-countdown'), field.locator('.live-score')])
      await expect(part).toBeInViewport({ ratio: .99 });
    const left = (await remaining.boundingBox())!, right = (await gained.boundingBox())!;
    expect(left.x + left.width).toBeLessThanOrEqual(right.x);
    const score = (await field.locator('.live-score').boundingBox())!;
    const transport = (await page.getByRole('region', { name: 'Replay playback' }).boundingBox())!;
    expect(score.y + score.height).toBeLessThanOrEqual(transport.y);
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  const range = page.getByRole('slider', { name: 'Replay position' });
  await range.evaluate(el => {
    const slider = el as HTMLInputElement;
    slider.value = '12';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(field.locator('#destruction-value')).toHaveText('41%', { timeout: 30_000 });
  await expect(remaining.locator('[data-loot="elixir"]')).toHaveText('5,334');
  await expect(gained.locator('[data-replay-gain="elixir"]')).toHaveText('123');
  await range.press('Home');
  await expect(remaining.locator('[data-loot="elixir"]')).toHaveText('8,000');
  await expect(gained.locator('[data-replay-gain="elixir"]')).toHaveText('0');
  await watchToEnd(page);
  const board = page.getByRole('region', { name: 'Replay results' });
  const defender = board.getByRole('region', { name: 'Defender' });
  const attacker = board.getByRole('region', { name: 'Attacker' });
  await expect(defender.getByRole('heading', { name: 'Maginot Line' })).toBeVisible();
  await expect(attacker.getByRole('heading', { name: 'Oakheart' })).toBeVisible();
  await expect(defender.getByRole('group', { name: 'Elixir: 2,667' })).toBeVisible();
  await expect(attacker.getByRole('group', { name: 'Elixir: 123' })).toBeVisible();
  await expect(defender.getByRole('group', { name: 'Gold: 8,000' })).toBeVisible();
  await expect(attacker.getByRole('group', { name: 'Gold: 0' })).toBeVisible();
  const stars = board.getByRole('img', { name: '1 of 3 stars' });
  await expect(stars).toBeVisible();
  await expect(stars.locator('.earned')).toHaveCount(1);
  await expect(stars.locator('i')).toHaveCount(3);
  await expect(board.locator('.replay-score-total')).toContainText('50%');
  const troops = board.getByRole('group', { name: 'Troops expended' });
  await expect(troops.getByRole('img', { name: 'Wizard, level 1, 3 deployed' })).toBeVisible();
  await expect(troops.getByRole('img', { name: 'Lightning Spell, level 9, 8 deployed' })).toBeVisible();
  const controls = page.getByRole('region', { name: 'Replay playback' });
  for (const [width, height] of [[1024, 768], [844, 390], [568, 320], [320, 568]]) {
    await page.setViewportSize({ width, height });
    for (const item of [defender.locator('h2'), attacker.locator('h2'), troops, controls]) {
      await expect(item).toBeInViewport({ ratio: .99 });
    }
    if (width === 320) {
      const status = (await controls.locator('.replay-status').boundingBox())!;
      const track = (await controls.getByRole('slider').boundingBox())!;
      expect(status.y + status.height + 5).toBeLessThanOrEqual(track.y);
    }
    const army = (await troops.boundingBox())!, transport = (await controls.boundingBox())!;
    expect(army.y + army.height).toBeLessThanOrEqual(transport.y + 1);
    const left = (await defender.boundingBox())!, right = (await attacker.boundingBox())!;
    const score = (await board.locator('.replay-score-total').boundingBox())!;
    expect(left.x + left.width).toBeLessThanOrEqual(score.x);
    expect(score.x + score.width).toBeLessThanOrEqual(right.x);
    for (const item of await controls.locator('button, input').all()) {
      await expect(item).toBeInViewport({ ratio: .99 });
      const rect = (await item.boundingBox())!;
      expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44);
    }
  }
  await page.getByRole('slider', { name: 'Replay position' }).press('Home');
  await expect(board).toBeHidden();
  await expect(page.locator('#destruction-value')).toHaveText('0%');
  await controls.getByRole('button', { name: '4×' }).click();
  if (await controls.getByRole('button', { name: 'Play', exact: true }).count())
    await controls.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(board).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#star-callout')).toBeHidden({ timeout: 200 });
  await expect(attacker.getByRole('group', { name: 'Elixir: 123' })).toBeVisible();
  await controls.getByRole('button', { name: 'Back to log' }).click();
  await expect(watch).toBeFocused();
  expect(await villageLedger(page)).toEqual(ledger);
});

test('Ladder replay shows the local settled loss and the exported match stake', async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const match = await page.evaluate(async () => {
    const { emptyArmy } = await import('/src/game/army.ts');
    const { replayFileText } = await import('/src/game/replay-file.ts');
    const { model: m } = window.__game;
    m.state.chiefName = 'Oakheart';
    m.state.trophies = 2;
    m.state.army = { ...emptyArmy(), swordsman: 1 };
    m.startLadder();
    m.activeTroop = 'swordsman';
    if (!m.deploy(2.5, 2.5)) throw Error('Barbarian deployment failed');
    for (let i = 0; i < 40; i++) m.step(.05);
    m.finishBattle();
    const r = m.state.raidLog![0];
    return { id: r.id, change: r.result.trophies, ...r.ladder!, file: replayFileText(r.replay!) };
  });
  expect(match.file).not.toContain('Oakheart');
  expect(match.change).toBe(-2);
  expect(match.loss).toBeGreaterThan(2);
  const ledger = await villageLedger(page);
  await page.getByRole('button', { name: 'Watch replay', exact: true }).click();
  await watchToEnd(page);
  const board = page.getByRole('region', { name: 'Replay results' });
  await expect(board.locator('.replay-attacker .replay-trophy b')).toHaveText('-2');
  await expect(board.locator('.replay-attacker .replay-trophy small')).toHaveText('Trophy change');
  await expect(board.locator('.replay-defender .replay-trophy b')).toHaveText(String(match.opponent));
  await expect(board.locator('.replay-loot-row')).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to log' }).click();
  const imported = page.getByRole('button', { name: 'Open shared replay' });
  const choose = page.waitForEvent('filechooser');
  await imported.click();
  await (await choose).setFiles({ name: 'ladder.crown-replay.json', mimeType: 'application/json', buffer: Buffer.from(match.file) });
  await watchToEnd(page);
  await expect(board.getByRole('heading', { name: 'Shared army' })).toBeVisible();
  await expect(board.locator('.replay-attacker .replay-trophy small')).toHaveText('Trophy stake');
  await expect(board.locator('.replay-attacker .replay-trophy b')).toHaveText(String(-match.loss));
  const stars = board.getByRole('img', { name: '0 of 3 stars' });
  await expect(stars).toBeVisible();
  await expect(stars).not.toHaveClass(/reveal/);
  await page.getByRole('button', { name: 'Back to log' }).click();
  await expect(imported).toBeFocused();
  expect(await villageLedger(page)).toEqual(ledger);
});

test('an empty practice replay shows the village and the unused army without a reward', async ({ page }) => {
  await page.evaluate(() => {
    const { model } = window.__game;
    model.startBattle(0, true);
    for (let i = 0; i < 40; i++) model.step(.05);
    model.finishBattle();
    model.returnHome();
  });
  await page.locator('[data-action="battle-log"]').click();
  const watch = page.getByRole('button', { name: 'Watch replay', exact: true });
  await watch.click();
  await watchToEnd(page);
  const board = page.getByRole('region', { name: 'Replay results' });
  await expect(board.getByRole('heading', { name: 'Your village' })).toBeVisible();
  await expect(board.getByRole('heading', { name: 'Your army' })).toBeVisible();
  await expect(board.getByRole('group', { name: 'Troops expended' })).toHaveText('None');
  await expect(board.locator('.replay-trophy, .replay-side-loot')).toHaveCount(0);
  await expect(board.locator('.replay-score-total')).toContainText('0%');
  await page.getByRole('button', { name: 'Back to log' }).click();
  await expect(watch).toBeFocused();
});
