import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs/promises';
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const action = (page: Page, name: string) => page.locator(`[data-action="${name}"]`);
const transport = (page: Page) => page.getByRole('region', { name: 'Replay playback' });

async function boot(page: Page) {
  await page.clock.setFixedTime(Date.now());
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  if (await action(page, 'skip-tutorial').count()) await action(page, 'skip-tutorial').tap();
  await page.evaluate(async () => {
    const { model: m, hud, scene, game } = window.__game,
      { freshNativeCampaign } = await import('/src/game/native-campaign.ts'),
      { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    scene.paused = true;
    game.loop.sleep();
    scene.scoutingArtNotice = () => null;
    scene.replayNeedsConnection = () => false;
    m.townhall!.level = 18;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(1);
    m.state.army = { ...emptyArmy(), swordsman: 20, archer: 10, goblin: 10 };
    m.state.spells = { ...emptySpells(), lightning: 2 };
    m.state.king = undefined;
    m.state.heroes = {};
    m.state.heroLineup = [];
    m.state.gold = m.resourceCap('gold');
    m.state.elixir = 0;
    m.state.dark = 0;
    m.changed();
    hud.render();
  });
}
async function openPractice(page: Page) {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.startBattle(0, true);
    for (let i = 0; i < 50; i++) m.step(0.05);
    m.activeTroop = 'swordsman';
    if (!m.deploy(2, 2)) throw Error('fixture deployment refused');
    for (let i = 0; i < 1200; i++) m.step(0.05);
    m.finishBattle();
    m.returnHome();
    hud.render();
  });
  await action(page, 'battle-log').tap();
  await page.getByRole('button', { name: 'Watch replay' }).tap();
}
const settle = async (page: Page) =>
  page.evaluate(() => {
    const { model: m, hud } = window.__game;
    while (m.replay!.seeking) m.step(0.05);
    hud.render();
    hud.updateLive();
    return { time: m.replay!.time, paused: m.replay!.paused };
  });

test('all 154 mounted replay headers and zero-duration controls agree with the recorded state', async ({
  page,
}) => {
  test.setTimeout(90000);
  await boot(page);
  const failures = await page.evaluate(async () => {
    const { model: m, hud } = window.__game,
      { NATIVE_CAMPAIGN } = await import('/src/game/native-campaign.ts'),
      { replayTransportView } = await import('/src/ui/replay-transport-view.ts');
    const initial = structuredClone(m.state),
      errors: string[] = [];
    for (let i = 0; i < NATIVE_CAMPAIGN.length; i++) {
      m.returnHome();
      m.state = structuredClone(initial);
      m.startCampaign(i, false);
      m.finishBattle();
      const id = m.state.raidLog![0].id;
      if (!m.startReplay(id)) throw Error('replay refused ' + i);
      hud.render();
      hud.updateLive();
      const v = replayTransportView(m)!,
        top = document.querySelector<HTMLElement>('.battle-replay-top')!,
        panel = document.querySelector('.replay-transport')!;
      if (
        top.dataset.replayMode !== v.mode ||
        top.querySelector('.battle-enemy h2')?.textContent !== v.name ||
        top.querySelector('.replay-mode-label')?.textContent !== v.modeLabel ||
        panel.querySelector('.replay-status strong')?.textContent !== 'Replay complete'
      )
        errors.push(`${i}: mode or status`);
      for (const row of v.loot) {
        const selector = `[data-replay-loot="${row.kind}"]`;
        const el = top.querySelector(`.battle-enemy ${selector}`);
        const gained = top.querySelector(`.replay-attacker ${selector}`);
        if (
          !el ||
          Number(el.querySelector('[data-replay-remaining]')?.textContent?.replace(/,/g, '')) !==
            Math.floor(row.remaining) ||
          !gained ||
          Number(gained.querySelector('[data-replay-received]')?.textContent?.replace(/,/g, '')) !==
            Math.floor(row.received)
        )
          errors.push(`${i}: ${row.kind}`);
      }
      for (const name of [
        'replay-position',
        'replay-pause',
        'replay-jump:-10',
        'replay-jump:10',
        'replay-skip',
      ])
        if (!panel.querySelector(`[data-action="${name}"]:disabled`)) errors.push(`${i}: ${name}`);
      for (const name of ['replay-restart', 'replay-export', 'replay-exit', 'replay-speed'])
        if (!panel.querySelector(`[data-action="${name}"]:enabled`)) errors.push(`${i}: ${name}`);
    }
    return errors;
  });
  expect(failures).toEqual([]);
});

test('playback and the timeline stay mounted, pending seek intent is exact, Restart preserves speed', async ({
  page,
}, info) => {
  await openPractice(page);
  const range = transport(page).getByRole('slider', { name: 'Replay position' }),
    play = action(page, 'replay-pause'),
    speed = action(page, 'replay-speed');
  const slider = await range.elementHandle(),
    playNode = await play.elementHandle();
  await expect(action(page, 'replay-jump:-10')).toBeDisabled();
  await expect(action(page, 'replay-skip')).toHaveAttribute('title', /0:02/);
  await play.tap();
  await expect(transport(page).getByRole('button', { name: 'Play', exact: true })).toBeEnabled();
  const liveSpeed = await page.evaluate(() => window.__game.model.state.settings.battleSpeed);
  for (const value of [2, 4, 1, 2, 4]) {
    await speed.tap();
    await expect(speed).toHaveAccessibleName(`Replay Speed: ${value}×`);
    expect(await page.evaluate(() => window.__game.model.replay!.speed)).toBe(value);
  }
  expect(await page.evaluate(() => window.__game.model.state.settings.battleSpeed)).toBe(liveSpeed);
  await action(page, 'replay-skip').tap();
  expect((await settle(page)).time).toBeCloseTo(2.5);
  await action(page, 'replay-jump:10').tap();
  expect((await settle(page)).time).toBeCloseTo(12.5);
  await action(page, 'replay-jump:-10').tap();
  expect((await settle(page)).time).toBeCloseTo(2.5);
  await range.focus();
  await range.press('End');
  await expect(transport(page)).toHaveAttribute('data-replay-phase', 'seeking');
  await expect(transport(page).locator('#replay-time')).toContainText('→');
  await transport(page).getByRole('button', { name: 'Play', exact: true }).tap();
  await expect(transport(page).locator('.replay-status')).toContainText('then playing');
  // A new keyboard selection cancels queued playback, just like a fresh touch scrub.
  await range.focus();
  await range.press('Home');
  expect(await settle(page)).toEqual({ time: 0, paused: true });
  await expect(transport(page)).toHaveAttribute('data-replay-phase', 'paused');
  expect(await slider!.evaluate((el) => el === document.querySelector('#replay-progress'))).toBe(
    true,
  );
  expect(
    await playNode!.evaluate((el) => el === document.querySelector('[data-action="replay-pause"]')),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath('stable-transport.png') });
  await action(page, 'replay-restart').tap();
  await expect(speed).toHaveText('4×');
  await expect(transport(page).locator('.replay-status')).toContainText('Watching replay');
  expect(await page.evaluate(() => window.__game.model.replay!.time)).toBe(0);
  await range.focus();
  await range.press('End');
  await settle(page);
  await expect(play).toBeDisabled();
  await expect(play).toBeHidden();
  await expect(transport(page).locator('.replay-status')).toContainText('Replay complete');
  await expect(action(page, 'replay-jump:10')).toBeDisabled();
  const again = transport(page).getByRole('button', { name: 'Play Again', exact: true });
  await expect(again).toHaveCSS('background-image', /replay-again.png/);
  await again.tap();
  await expect(speed).toHaveText('4×');
  await expect(play).toBeVisible();
  await expect(transport(page).locator('.replay-status')).toContainText('Watching replay');
});

test('art gates are explicit, and held Play/Pause or Back actions cannot affect a changed replay', async ({
  page,
}) => {
  await openPractice(page);
  const original = await transport(page).getByRole('slider').elementHandle();
  await page.evaluate(() => {
    const { scene, hud } = window.__game;
    scene.scoutingArtNotice = () => 'Loading village art…';
    hud.updateLive();
  });
  await expect(transport(page).locator('.replay-status')).toContainText('Loading replay art');
  await page.evaluate(() => {
    const { scene, hud } = window.__game;
    scene.replayNeedsConnection = () => true;
    hud.updateLive();
  });
  await expect(transport(page).locator('.replay-status')).toContainText(
    'Reconnect to load replay art',
  );
  await page.evaluate(() => {
    const { scene, hud } = window.__game;
    scene.replayNeedsConnection = () => false;
    scene.scoutingArtNotice = () => null;
    hud.updateLive();
  });
  await expect(transport(page).locator('.replay-status')).toContainText('Watching replay');
  expect(await original!.evaluate((el) => el === document.querySelector('#replay-progress'))).toBe(
    true,
  );
  const pause = transport(page).getByRole('button', { name: 'Pause', exact: true });
  const p = (await pause.boundingBox())!;
  await page.mouse.move(p.x + p.width / 2, p.y + p.height / 2);
  await page.mouse.down();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.pauseReplayForScrub();
    hud.render();
  });
  await page.mouse.up();
  expect(await page.evaluate(() => window.__game.model.replay!.paused)).toBe(true);
  await expect(transport(page).getByRole('button', { name: 'Play', exact: true })).toBeEnabled();
  await transport(page).getByRole('button', { name: 'Play', exact: true }).tap();
  const back = transport(page).getByRole('button', { name: 'Back to log' });
  const b = (await back.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.restartReplay();
    hud.render();
  });
  await page.mouse.up();
  await expect(transport(page)).toBeVisible();
  expect(await page.evaluate(() => !!window.__game.model.replay)).toBe(true);
  await back.tap();
  await expect(page.getByRole('button', { name: 'Watch replay' })).toBeFocused();
});

test('recorded rewards and no-deployment Ladder gates remain independent of the viewing wallet; export is portable', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await boot(page);
  const receipt = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.startCampaign(0, false);
    const target =
      m.battle!.buildings.find((b) => b.kind === 'goldstorage') ??
      m.battle!.buildings.find((b) => b.kind === 'townhall')!;
    const points: { x: number; y: number; dist: number }[] = [];
    for (let x = 1.5; x < 47; x++)
      for (let y = 1.5; y < 47; y++)
        if (!m.deployBlocked(x, y))
          points.push({ x, y, dist: Math.hypot(x - target.x - 1.5, y - target.y - 1.5) });
    const p = points.sort((a, b) => a.dist - b.dist)[0];
    m.activeTroop = 'goblin';
    for (let i = 0; i < 6; i++) if (!m.deploy(p.x, p.y)) throw Error('deploy failed');
    for (let i = 0; i < 1200 && m.battle!.lootTaken!.gold === 0 && !m.battle!.finished; i++)
      m.step(0.05);
    m.finishBattle();
    const r = m.state.raidLog![0];
    m.startReplay(r.id);
    m.state.gold = 0;
    m.state.elixir = m.resourceCap('elixir');
    m.seekReplay(m.replay!.duration);
    while (m.replay!.seeking) m.step(0.05);
    hud.render();
    hud.updateLive();
    return r.result;
  });
  expect(receipt.lostLoot!.gold).toBeGreaterThan(0);
  await expect(page.locator('[data-replay-loot="gold"] [data-replay-received]')).toHaveText('0');
  await expect(page.locator('[data-replay-loss]')).toContainText(
    receipt.lostLoot!.gold.toLocaleString('en-US'),
  );
  await page.evaluate(() => {
    const { game, scene } = window.__game;
    scene.sync();
    game.loop.wake();
  });
  await expect(page.locator('.battle-enemy .eyebrow')).toHaveText('Defender');
  await expect(page.locator('.replay-attacker .eyebrow')).toHaveText('Attacker');
  await page.screenshot({ path: info.outputPath('recorded-loot.png') });
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const left = (await page.locator('.battle-replay-top .battle-enemy').boundingBox())!;
    const right = (await page.locator('.replay-attacker').boundingBox())!;
    const clock = (await page.locator('.battle-clock').boundingBox())!;
    const score = (await page.locator('.destruction').boundingBox())!;
    const controls = (await transport(page).boundingBox())!;
    const [available, gained] = await page
      .locator('.replay-loot-rows')
      .evaluateAll((columns) => columns.map((column) => column.getBoundingClientRect().top));
    expect(available).toBeCloseTo(gained, 1);
    expect(left.x + left.width).toBeLessThanOrEqual(clock.x);
    expect(clock.x + clock.width).toBeLessThanOrEqual(right.x);
    expect(right.y + right.height).toBeLessThanOrEqual(score.y);
    expect(score.y + score.height).toBeLessThanOrEqual(controls.y);
    await page.screenshot({ path: info.outputPath(`recorded-loot-${width}.png`) });
  }
  await page.evaluate(() => window.__game.game.loop.sleep());
  const downloadReady = page.waitForEvent('download');
  await transport(page).getByRole('button', { name: 'Export replay' }).click();
  const download = await downloadReady;
  expect(download.suggestedFilename()).toBe('crown-and-clan.crown-replay.json');
  const file = JSON.parse(await fs.readFile((await download.path())!, 'utf8'));
  expect(file.format).toBe('crown-clan-replay');
  expect(file.gold).toBeUndefined();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.returnHome();
    m.state.trophies = 0;
    m.startLadder();
    for (let i = 0; i < 620; i++) m.step(0.05);
    m.finishBattle();
    const id = m.state.raidLog![0].id;
    m.startReplay(id);
    hud.render();
  });
  await expect(action(page, 'replay-skip')).toBeDisabled();
  await expect(page.locator('.replay-safe-note')).toHaveText('No deployments recorded.');
  await expect(action(page, 'replay-skip')).toHaveAttribute(
    'aria-description',
    /No troop, hero or spell/,
  );
  await expect(action(page, 'replay-jump:-10')).toBeDisabled();
  await transport(page).getByRole('slider').press('End');
  await settle(page);
  await expect(page.locator('[data-replay-ladder]')).toHaveText('Recorded trophy change: 0');
});

test('opening raid cycles three speeds alongside the explicit return to village', async ({
  page,
}) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    if (!m.watchGoblinRaid()) throw Error('opening recording unavailable');
    hud.render();
  });
  const opening = page.getByRole('region', { name: 'Goblin raid' });
  await expect(opening.locator('button')).toHaveCount(2);
  await expect(opening.locator('input')).toHaveCount(0);
  await expect(page.locator('.battle-replay-top')).toHaveAttribute('data-replay-origin', 'opening');
  const speed = opening.getByRole('button', { name: /Replay Speed/ });
  for (const value of [2, 4, 1]) {
    await speed.tap();
    await expect(speed).toHaveText(`${value}×`);
  }
  await opening.getByRole('button', { name: 'Back to village' }).tap();
  expect(
    await page.evaluate(() => ({
      replay: window.__game.model.replay,
      seen: window.__game.model.state.goblinRaidSeen,
    })),
  ).toEqual({ replay: null, seen: true });
});
