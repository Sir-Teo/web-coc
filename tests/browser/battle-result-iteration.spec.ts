import { expect, test, type Page } from '@playwright/test';
import resultData from '../../reference/hud/battle-result-19.json' with { type: 'json' };

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});
const action = (page: Page, name: string) => page.locator(`[data-action="${name}"]`);
const result = (page: Page) => page.locator('.result-modal');

async function captureResult(page: Page, name: string) {
  // A viewport resize clears the canvas before Phaser presents the new battlefield.
  await result(page).evaluate(async (el) => {
    await document.fonts.ready;
    await Promise.all(Array.from(el.querySelectorAll('img'), (img) => img.decode()));
    const frame = () => new Promise<void>((resolve) => window.__game.game.events.once('postrender', resolve));
    await frame();
    await frame();
  });
  await page.screenshot({ path: `output/menu-evidence/battle-result-19/${name}.png` });
}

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
    m.townhall!.level = 18;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(1);
    m.state.army = { ...emptyArmy(), swordsman: 20, archer: 10, battleblimp: 1 };
    m.state.spells = { ...emptySpells(), lightning: 2 };
    m.state.gold = m.resourceCap('gold');
    m.state.elixir = 0;
    m.state.dark = 0;
    m.state.king = undefined;
    m.state.heroes = {};
    m.state.heroLineup = [];
    m.changed();
    hud.render();
  });
}

test('all 156 mounted result receipts show exact score, loot, mode, saved record and appropriate actions', async ({
  page,
}) => {
  test.setTimeout(90000);
  await boot(page);
  const errors = await page.evaluate(async () => {
    const { model: m, hud } = window.__game,
      { NATIVE_CAMPAIGN } = await import('/src/game/native-campaign.ts'),
      { battleResultView } = await import('/src/ui/battle-result-view.ts'),
      { isTrap } = await import('/src/game/data.ts');
    const initial = structuredClone(m.state),
      errors: string[] = [];
    for (let i = 0; i < NATIVE_CAMPAIGN.length; i++) {
      m.battle = null;
      m.practiceGuide = null;
      m.state = structuredClone(initial);
      m.startCampaign(i, false);
      const b = m.battle!;
      b.started = true;
      b.elapsed = 25.2;
      m.discardRecording();
      for (const building of b.buildings)
        if (building.kind !== 'wall' && !isTrap(building.kind))
          building.hp = building.kind === 'townhall' ? 0 : Math.floor(building.maxHp / 2);
      m.refreshBattleScore();
      m.finishBattle();
      hud.render();
      const v = battleResultView(m)!,
        panel = document.querySelector<HTMLElement>('.result-modal')!;
      if (
        panel.querySelectorAll('.result-milestone.earned').length !== v.result.stars ||
        !!panel.querySelector('.result-milestone.earned[data-milestone="th"]') !==
          (v.result.stars > Number(b.destruction >= 50) + Number(b.destruction >= 100)) ||
        panel.querySelectorAll('.result-stars .result-star').length !== 3 ||
        panel.querySelectorAll('.result-stars .result-star.earned').length !== v.result.stars ||
        panel.dataset.resultMode !== v.mode ||
        Number(panel.dataset.resultRecord) !== v.recordId ||
        panel.querySelector('#result-title')?.textContent !== v.title ||
        !panel.querySelector('.result-opponent')?.textContent?.includes(v.name) ||
        panel.querySelector('.result-time')?.textContent !== 'Elapsed 0:25' ||
        panel.querySelector('.result-stars')?.getAttribute('aria-label') !==
          `${v.result.stars} of 3 stars`
      )
        errors.push(`${i}: title/score/mode`);
      for (const row of v.loot) {
        const el = panel.querySelector<HTMLElement>(`[data-result-loot="${row.kind}"] b`);
        if (
          !el ||
          Number(el.dataset.count) !== row.received ||
          Number(el.textContent?.replace(/,/g, '')) !== Math.floor(row.received)
        )
          errors.push(`${i}: ${row.kind}`);
      }
      if (
        !!panel.querySelector('.loot-overflow-note') !== v.lost ||
        panel.querySelector('[data-result-best]')?.textContent !==
          `Best stars: ${v.campaign!.bestBefore} → ${v.campaign!.bestAfter} of 3`
      )
        errors.push(`${i}: overflow/record`);
      if (
        panel.querySelector('[data-action^="replay:"]') ||
        !panel.querySelector('[data-result-replay-reason]') ||
        !!panel.querySelector('[data-action^="practice-next:"]') !== (v.nextLesson !== undefined) ||
        panel.querySelector('[data-action="raid-again"]')?.textContent?.trim() !== v.repeatLabel ||
        !panel.querySelector('[data-action="home"]')
      )
        errors.push(`${i}: actions`);
    }
    return errors;
  });
  expect(errors).toEqual([]);
});

test('Practice training actions put Next Level below Return Home and launch the next lesson', async ({ page }) => {
  await boot(page);
  const initial = await page.evaluate(() => {
    const { model: m, hud, scene, game } = window.__game;
    m.state.nativeCampaign!.stars.fill(0);
    game.loop.wake();
    m.startCampaign(90, true);
    scene.sync();
    const { x, y } = m.practiceGuide!.spot!;
    m.deploy(x, y);
    for (const building of m.battle!.buildings) m.damage(building, building.hp);
    m.finishBattle();
    hud.render();
    return { army: m.state.army, gold: m.state.gold, log: m.state.raidLog!.length };
  });
  const actions = result(page).locator('.result-actions button');
  await expect(actions).toHaveText(['Play Again', 'Return Home', 'Watch Replay', 'Next Level']);
  await expect(result(page).locator('.result-scene .result-winnings')).toHaveCount(0);
  await expect(result(page).locator('#battle-receipt .result-winnings')).toHaveCount(1);
  for (const [width, height] of [[320, 480], [568, 320], [844, 390], [1440, 960]]) {
    await page.setViewportSize({ width, height });
    const boxes = await actions.evaluateAll((buttons) => buttons.map((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return { x, y, width, height };
    }));
    const labels = await actions.locator('span').evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    );
    const faces = resultData.actions;
    for (const [i, face] of [faces.retry, faces.home, faces.replay, faces.next].entries()) {
      const { x, y, width: w, height: h } = boxes[i];
      const [l, t, r, b] = face.bounds;
      const label = labels[i];
      expect(label.x).toBeCloseTo(x + w * (face.text[0] - l) / (r - l), 0);
      expect(label.y).toBeCloseTo(y + h * (face.text[1] - t) / (b - t), 0);
      expect(label.right).toBeCloseTo(x + w * (face.text[2] - l) / (r - l), 0);
      expect(label.bottom).toBeCloseTo(y + h * (face.text[3] - t) / (b - t), 0);
    }
    const [retry, home, replay, next] = boxes;
    expect(retry.x).toBeLessThan(home.x);
    expect(home.x).toBeLessThan(replay.x);
    expect(next.x).toBeCloseTo(home.x);
    expect(next.y).toBeGreaterThan(home.y + home.height);
    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await captureResult(page, `lesson-${width}`);
  }
  await action(page, 'practice-next:91').tap();
  await expect(result(page)).toHaveCount(0);
  expect(await page.evaluate(() => {
    const m = window.__game.model;
    return { army: m.state.army, gold: m.state.gold, log: m.state.raidLog!.length,
      stage: m.battle?.index, guide: m.practiceGuide?.index };
  })).toEqual({ ...initial, stage: 91, guide: 0 });
});

test('Watch replay belongs to the finished battle, not an unrelated history row, with no duplicate settlement', async ({
  page,
}) => {
  await boot(page);
  const fixture = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.startCampaign(0, false);
    m.activeTroop = 'swordsman';
    if (!m.deploy(2, 2)) throw Error('could not deploy');
    for (let i = 0; i < 8; i++) m.step(0.05);
    m.finishBattle();
    hud.render();
    const record = m.state.raidLog![0],
      other = { ...structuredClone(record), id: record.id + 999 };
    if (!record.replay) throw Error('no recording');
    m.state.raidLog!.unshift(other);
    hud.render();
    hud.action(`replay:${other.id}`);
    if (m.replay) throw Error('wrong recording started');
    return {
      id: record.id,
      result: record.result,
      home: structuredClone(
        Object.fromEntries(Object.entries(m.state).filter(([k]) => k !== 'saveRevision')),
      ),
    };
  });
  await expect(result(page).getByRole('button', { name: 'Watch replay' })).toHaveAttribute(
    'data-action',
    `replay:${fixture.id}`,
  );
  await expect(result(page).locator('[data-result-usage]')).toHaveText(
    '1 troop · 0 siege machines · 0 spells',
  );
  const version = await page.evaluate((id) => {
    const { model: m, hud } = window.__game;
    const replay = m.state.raidLog!.find((r) => r.id === id)!.replay!;
    const version = replay.version;
    replay.version = 1;
    hud.render();
    return version;
  }, fixture.id);
  await expect(result(page).getByRole('button', { name: 'Watch replay' })).toHaveCount(0);
  await expect(result(page).locator('[data-result-replay-reason]')).toContainText('incompatible');
  await page.evaluate(
    ({ id, version }) => {
      const { model: m, hud } = window.__game;
      m.state.raidLog!.find((r) => r.id === id)!.replay!.version = version;
      hud.render();
    },
    { id: fixture.id, version },
  );
  await result(page).getByRole('button', { name: 'Watch replay' }).tap();
  await expect(result(page)).toHaveCount(0);
  await page.getByRole('slider', { name: 'Replay position' }).press('End');
  const replay = await page.evaluate(() => {
    const { model: m } = window.__game;
    while (m.replay!.seeking) m.step(0.05);
    return m.battle!.result;
  });
  expect(replay).toEqual(fixture.result);
  await action(page, 'replay-exit').tap();
  expect(
    await page.evaluate(() =>
      Object.fromEntries(
        Object.entries(window.__game.model.state).filter(([k]) => k !== 'saveRevision'),
      ),
    ),
  ).toEqual(fixture.home);
});

test('result changes keep exact credited values, focus, and scroll after the initial animation', async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 320, height: 480 });
  await boot(page);
  const fixture = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    m.state.nativeCampaign!.stars.fill(0);
    m.startCampaign(1, false);
    m.discardRecording();
    const b = m.battle!;
    b.started = true;
    for (const building of b.buildings) if (building.kind !== 'wall') building.hp = 0;
    m.refreshBattleScore();
    m.finishBattle();
    hud.render();
    window.__game.game.loop.wake();
    const heading = document.querySelector('.result-heading')!;
    const animations = heading.getAnimations({ subtree: true });
    const rolls = animations.filter(
      (animation) => animation instanceof CSSAnimation && animation.animationName === 'result-roll',
    );
    const glints = animations.filter(
      (a) => a instanceof CSSAnimation && a.animationName === 'result-glint',
    );
    const rays = [...document.querySelectorAll('.result-rays')].flatMap((el) => el.getAnimations());
    for (const a of animations) {
      a.pause();
      a.currentTime = 305;
    }
    return {
      iconX: document.querySelector('[data-result-loot="elixir"] img')!.getBoundingClientRect().x,
      elixir: b.result!.elixir,
      rolls: rolls.length,
      glints: glints.map((a) => a.effect!.getTiming().duration),
      turns: rays.map((a) => a.effect!.getTiming().duration),
    };
  });
  const loot = result(page).locator('[data-result-loot="elixir"] b');
  expect(fixture.rolls).toBe(3);
  expect(fixture.glints).toHaveLength(3);
  for (const duration of fixture.glints)
    expect(duration).toBeCloseTo(1000 * resultData.glint.frames / resultData.spin.fps, 1);
  const cycle = 1000 * resultData.rays.frames / resultData.rays.fps;
  expect(fixture.turns).toEqual([cycle, cycle]);
  await expect(page.locator('.cloud-veil')).toBeHidden();
  const star = result(page).locator('.result-star.earned').first();
  await captureResult(page, 'star-glint');
  expect(await star.evaluate((el) => getComputedStyle(el, '::after').visibility)).toBe('visible');
  await page.evaluate(() => {
    const heading = document.querySelector('.result-heading')!;
    for (const a of heading.getAnimations({ subtree: true })) a.play();
  });
  expect(fixture.elixir).toBeGreaterThan(0);
  await expect(loot).toHaveText(fixture.elixir.toLocaleString('en-US'));
  const icon = result(page).locator('[data-result-loot="elixir"] img');
  expect((await icon.boundingBox())!.x).toBeCloseTo(fixture.iconX, 1);
  await expect(result(page).locator('.result-star.earned img').last()).toBeVisible();
  await expect.poll(() => star.evaluate((el) => getComputedStyle(el, '::after').visibility)).toBe('hidden');
  await expect(result(page).getByRole('button', { name: 'Scout Goblin Outpost' })).toBeVisible();
  const home = result(page).getByRole('button', { name: 'Return Home' });
  await home.focus();
  const initialScroll = await result(page)
    .locator('#result-details')
    .evaluate((el) => {
      el.scrollTop = 50;
      return el.scrollTop;
    });
  expect(initialScroll).toBeGreaterThan(0);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.nativeCampaign!.stars[2] = 1;
    hud.render();
  });
  await expect(loot).toHaveText(fixture.elixir.toLocaleString('en-US'));
  await expect(home).toBeFocused();
  expect(
    await result(page)
      .locator('#result-details')
      .evaluate((el) => el.scrollTop),
  ).toBe(initialScroll);
  await expect(result(page).getByRole('button', { name: 'Scout Goblin Outpost' })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('settled-result.png') });
  await home.tap();
  await expect(result(page)).toHaveCount(0);
});

test('a pressed old result action cannot rematch a replacement result; current rematch routes to Army when needed', async ({
  page,
}) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.startCampaign(0, false);
    m.battle!.started = true;
    m.finishBattle();
    hud.render();
  });
  const retry = result(page).getByRole('button', { name: 'Prepare & attack again' });
  const box = (await retry.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const record = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.returnHome();
    m.startCampaign(1, false);
    m.battle!.started = true;
    m.finishBattle();
    hud.render();
    return m.battleReceipt!.recordId;
  });
  await page.mouse.up();
  await expect(result(page)).toHaveAttribute('data-result-record', String(record));
  expect(await page.evaluate(() => window.__game.model.battle!.finished)).toBe(true);
  await retry.tap();
  // A rematch of this fixture cannot restore the oversized/siege army into the starter capacities.
  await expect(
    page.locator('.drawer[data-panel="army"], .drawer-sheet:has(.army-ready-label)'),
  ).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.battle)).toBeNull();
});

test('Ladder result shows the actual post-promotion payout and overflow, a stable trophy receipt, and Return home', async ({
  page,
}, info) => {
  await boot(page);
  const receipt = await page.evaluate(async () => {
    const { model: m, hud } = window.__game,
      { makeBuilding } = await import('/src/game/model.ts'),
      { STAR_BONUS_STARS } = await import('/src/game/leagues.ts'),
      { battleResultView } = await import('/src/ui/battle-result-view.ts');
    m.state.trophies = 1399;
    m.state.starBonus = { stars: STAR_BONUS_STARS - 1, readyAt: 0 };
    m.state.buildings.push(makeBuilding(991, 'clancastle', 23, 23, 1));
    m.state.treasury = { gold: m.treasuryCapacity.gold, elixir: 0, dark: 0 };
    window.__game.game.loop.wake();
    m.startLadder();
    window.__game.scene.sync();
    m.battle!.started = true;
    m.discardRecording();
    for (const building of m.battle!.buildings) if (building.kind === 'townhall') building.hp = 0;
    m.refreshBattleScore();
    m.finishBattle();
    hud.render();
    return battleResultView(m)!;
  });
  await expect(result(page)).toHaveAttribute('data-result-mode', 'ladder');
  await expect(result(page).locator('.ladder-result')).toContainText(
    `now ${receipt.ladder!.after.toLocaleString('en-US')}`,
  );
  await expect(result(page).locator('.result-loot')).toHaveCount(0);
  await expect(result(page).locator('.result-bonus')).toContainText('Star Bonus collected');
  await expect(result(page).locator('.result-bonus')).toContainText('the Treasury');
  for (const row of receipt.bonus!.rows) {
    const el = result(page).locator(`[data-result-bonus="${row.kind}"]`);
    await expect(el.locator('[data-result-bonus-received]')).toHaveText(
      row.received.toLocaleString('en-US'),
    );
    await expect(el.locator('[data-result-bonus-lost]')).toHaveText(
      row.lost.toLocaleString('en-US'),
    );
  }
  await captureResult(page, 'ladder');
  for (const [width, height] of [
    [568, 320],
    [320, 480],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(result(page).locator('.loot-overflow-note')).toBeInViewport({ ratio: 1 });
    await expect(result(page).locator('.result-army')).toBeInViewport({ ratio: 1 });
    await expect(result(page).locator('.result-star').nth(1)).toBeInViewport({ ratio: 1 });
    await captureResult(page, `ladder-${width}`);
  }
  await action(page, 'result-breakdown').tap();
  await page.screenshot({ path: info.outputPath('ladder-payout.png') });
  const before = await page.evaluate(() =>
    structuredClone(
      Object.fromEntries(
        Object.entries(window.__game.model.state).filter(([k]) => k !== 'saveRevision'),
      ),
    ),
  );
  await result(page).getByRole('button', { name: 'Return Home' }).tap();
  await expect(result(page)).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      Object.fromEntries(
        Object.entries(window.__game.model.state).filter(([k]) => k !== 'saveRevision'),
      ),
    ),
  ).toEqual(before);
});

test('cargo Practice again preserves the local garrison and explains an unavailable recording', async ({
  page,
}) => {
  await boot(page);
  const fixture = await page.evaluate(async () => {
    const { model: m, hud } = window.__game,
      { makeBuilding } = await import('/src/game/model.ts');
    m.state.buildings.push(makeBuilding(991, 'clancastle', 23, 23, 14));
    const cargo = [{ kind: 'archer' as const, count: 2, level: 1 }];
    const army = structuredClone(m.state.army);
    window.__game.game.loop.wake();
    m.startBattle(0, true, 'valley-v1', undefined, cargo);
    window.__game.scene.sync();
    m.battle!.started = true;
    m.discardRecording();
    m.finishBattle();
    hud.render();
    return { cargo: m.battle!.siegeCargo!.troops, army };
  });
  await expect(result(page)).toHaveAttribute('data-result-mode', 'cargo');
  await page.setViewportSize({ width: 568, height: 320 });
  await expect(result(page).locator('.result-archer')).toBeInViewport({ ratio: 0.99 });
  await expect(result(page).locator('.result-wizard')).toBeInViewport({ ratio: 0.99 });
  await captureResult(page, 'training-568');
  await expect(result(page)).toContainText('same local siege cargo');
  await expect(result(page).locator('.result-loot')).toHaveCount(0);
  await result(page).getByRole('button', { name: 'Practice again' }).tap();
  const repeated = await page.evaluate(() => {
    const { model: m } = window.__game;
    return {
      cargo: m.battle!.siegeCargo!.troops,
      army: m.state.army,
      finished: m.battle!.finished,
    };
  });
  expect(repeated).toEqual({ ...fixture, finished: false });
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.battle!.started = true;
    m.discardRecording();
    m.recordingLimitReached = true;
    m.finishBattle();
    hud.render();
  });
  await expect(result(page).locator('[data-result-replay-reason]')).toContainText(
    'exceeded the recording limit',
  );
  await expect(result(page).getByRole('button', { name: 'Watch replay' })).toHaveCount(0);
  await result(page).getByRole('button', { name: 'Return Home' }).tap();
  expect(await page.evaluate(() => window.__game.model.state.army)).toEqual(fixture.army);
});

test('APK result layout fits the score, rewards, troop levels and controls before opening details', async ({
  page,
}) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const { scene, game } = window.__game;
    game.loop.wake();
    m.state.nativeCampaign!.stars.fill(0);
    m.state.gold = 0;
    m.startCampaign(1, false);
    m.activeTroop = 'swordsman';
    m.deploy(2, 2);
    const b = m.battle!;
    b.started = true;
    b.elapsed = 42;
    scene.sync();
    for (const building of b.buildings) if (building.kind !== 'wall') building.hp = 0;
    m.refreshBattleScore();
    m.finishBattle();
    hud.render();
  });
  await expect(page.locator('#hud')).toBeHidden();
  const screen = result(page);
  await expect(screen.locator('.result-unit')).toHaveCount(1);
  await expect(screen.locator('.result-unit')).toHaveAttribute('aria-label', /level [1-9]/);
  await expect(screen.locator('.result-star')).toHaveCount(3);
  await expect(screen.locator('.result-arrival')).toHaveCount(0);
  await expect(screen.locator('.result-rays')).toHaveCount(1);
  expect(await screen.locator('.result-rays').evaluate((el) => el.getAnimations().length)).toBe(0);
  await expect(screen.locator('.result-damage b')).toHaveText('100%');
  for (const [width, height] of [
    [1280, 800],
    [844, 390],
    [568, 320],
    [390, 844],
    [320, 480],
  ]) {
    await page.setViewportSize({ width, height });
    await captureResult(page, `raid-${width}`);
    if (width === 1280) {
      const { fields, slots, amounts } = resultData;
      const stage = slots.end_of_battle_screen;
      const header = (await screen.locator('.result-heading').boundingBox())!;
      const unit = header.width / resultData.assets.banner.size[0];
      for (const [selector, field] of [
        ['#result-title', fields.TID_VICTORY],
        ['.result-damage', fields.TID_TOTAL_DAMAGE],
        ['.result-damage b', fields.damage],
        ['.result-army h2', fields.TID_TROOPS_USED],
        ['.result-earned h2', fields.TID_WHAT_YOU_GOT],
      ] as const) {
        const style = await screen.locator(selector).evaluate((el) => {
          const css = getComputedStyle(el);
          return { size: parseFloat(css.fontSize), font: css.fontFamily, color: css.color };
        });
        expect(style.size / unit, selector).toBeCloseTo(field.size, 1);
        expect(style.font).toContain(field.font === 'CCBackBeat Light' ? 'Clash Text' : 'Clash Headline');
        const rgb = field.color.slice(1).match(/../g)!.map((pair) => parseInt(pair, 16));
        expect(style.color).toBe(`rgb(${rgb.join(', ')})`);
      }
      for (const kind of ['gold', 'elixir'] as const) {
        const row = screen.locator(`[data-result-loot="${kind}"]`);
        const amount = (await row.locator('b').boundingBox())!;
        const edge = (amount.x + amount.width - width / 2) / unit;
        const slot = kind === 'gold' ? stage.loot_gold : stage.loot_elixir;
        expect(edge).toBeCloseTo(slot.x + amounts[kind].bounds[2], 1);
        const size = await row.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
        expect(size / unit).toBeCloseTo(amounts[kind].size, 1);
      }
    }
    const failures = await screen.evaluate((root) => {
      const issues: string[] = [];
      const scroller = root.querySelector('#result-details')!.getBoundingClientRect();
      for (const el of root.querySelectorAll<HTMLElement>(
        '.result-star,#result-title,[data-result-loot],.result-unit,.result-actions button,.result-scene button',
      )) {
        const r = el.getBoundingClientRect();
        const button = el.tagName === 'BUTTON';
        if (
          r.top < -0.5 ||
          r.bottom > innerHeight + 0.5 ||
          r.left < -0.5 ||
          r.right > innerWidth + 0.5 ||
          (!button && r.bottom > scroller.bottom + 1) ||
          (button &&
            (r.height < 44 ||
              r.width < 44 ||
              el.scrollHeight > el.clientHeight + 1 ||
              !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))))
        )
          issues.push(el.className);
      }
      return issues;
    });
    expect.soft(failures, `${width} wide`).toEqual([]);
  }
  await action(page, 'result-breakdown').tap();
  await expect(screen.locator('#battle-receipt')).toBeFocused();
  await expect(screen.locator('[data-result-best]')).toBeInViewport();
  await action(page, 'result-score').tap();
  await expect(screen.locator('#result-title')).toBeFocused();
  await expect(screen.locator('#result-title')).toBeInViewport();
});
