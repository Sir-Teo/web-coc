import { expect, test } from '@playwright/test';

test('live replay follows the recorded stock, hero ability, seek and speed without changing the village', async ({
  page,
}, info) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(async () => {
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.state.buildings = [
      makeBuilding(1, 'townhall', 36, 36, 12),
      makeBuilding(2, 'herohall', 36, 30),
    ];
    m.state.king = { level: 5 };
    m.state.heroLineup = ['king'];
    const army = emptyArmy();
    for (const kind of [
      'swordsman',
      'archer',
      'goblin',
      'giant',
      'healer',
      'dragon',
      'wizard',
      'wallbreaker',
      'balloon',
      'pekka',
      'minion',
      'hogrider',
      'valkyrie',
      'golem',
      'witch',
      'lavahound',
      'bowler',
    ] as const)
      army[kind] = 2;
    m.state.army = army;
    m.state.spells = { ...emptySpells(), lightning: 1, heal: 1, rage: 1, poison: 1 };
    m.startBattle(1, false, 'goblin-v1');
    m.activeTroop = 'swordsman';
    if (!m.deploy(2.5, 2.5)) throw Error('Could not start the recording');
    for (let i = 0; i < 40; i++) m.step(0.05);
    m.activeTroop = 'wizard';
    if (!m.deploy(2.5, 2.5)) throw Error('Wizard deployment failed');
    if (!m.deployHero(2.5, 2.5) || !m.activateHeroAbility()) throw Error('King ability failed');
    m.activeSpell = 'lightning';
    if (!m.castSpell(2.5, 2.5)) throw Error('Spell failed');
    for (let i = 0; i < 160 && !m.battle!.finished; i++) m.step(0.05);
    m.finishBattle();
    m.returnHome();
  });
  const ledger = () =>
    page.evaluate(() => {
      const s = window.__game.model.state;
      return [s.gold, s.elixir, s.dark, s.trophies, s.raidLog, s.army, s.spells, s.king];
    });
  const saved = await ledger();
  await page.getByRole('button', { name: 'Battle log', exact: true }).click();
  const watch = page.getByRole('button', { name: 'Watch replay' });
  await watch.click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const position = page.getByRole('slider', { name: 'Replay position' });
  await position.press('Home');
  const roster = page.getByRole('group', { name: 'Remaining army' });
  const wizard = roster.locator('[data-kind="wizard"]');
  const king = roster.locator('[data-kind="king"]');
  const spell = roster.locator('[data-kind="lightning"]');
  await expect(wizard).toHaveAccessibleName('Wizard, level 1, 2 remaining');
  await expect(king).toHaveAccessibleName('Barbarian King, level 5, Ready to deploy');
  await expect(spell).toHaveAccessibleName('Lightning Spell, level 1, 1 remaining');
  await expect
    .poll(() =>
      page.evaluate(() => {
        const r = window.__game.model.replay!;
        return [r.time, r.seeking, r.paused];
      }),
    )
    .toEqual([0, false, true]);
  await position.click();
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const r = window.__game.model.replay!;
          return !r.seeking && r.paused && r.time > 2 && r.time < r.duration;
        }),
      { timeout: 30_000 },
    )
    .toBe(true);
  await expect(wizard).toHaveAccessibleName('Wizard, level 1, 1 remaining');
  await expect(king).toHaveAccessibleName('Barbarian King, level 5, Ability used');
  await expect(spell).toHaveAccessibleName('Lightning Spell, level 1, 0 remaining');
  await expect(spell).toHaveClass(/spent/);
  const cycle = page.locator('[data-action="replay-cycle-speed"]');
  for (const speed of [2, 4, 0.5, 1]) {
    await cycle.click();
    await expect.poll(() => page.evaluate(() => window.__game.model.replay!.speed)).toBe(speed);
  }
  for (const [width, height] of [
    [1024, 768],
    [844, 390],
    [568, 320],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(async () => {
      const layout = await page.evaluate(() => {
        const bounds = (action: string) =>
          document.querySelector(`[data-action="${action}"]`)!.getBoundingClientRect().toJSON();
        const hitAreas = [
          'replay-exit',
          'replay-pause',
          'replay-cycle-speed',
          'replay-tools',
          'replay-position',
        ].map(bounds);
        return {
          hitAreas,
          row: document.querySelector('.replay-roster')!.getBoundingClientRect().toJSON(),
          width: document.documentElement.scrollWidth,
        };
      });
      for (const box of layout.hitAreas) {
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(width);
        expect(box.bottom).toBeLessThanOrEqual(height);
      }
      expect(layout.hitAreas[0].right).toBeLessThanOrEqual(layout.row.left);
      expect(layout.row.right).toBeLessThanOrEqual(layout.hitAreas[1].left);
      expect(layout.width).toBe(width);
    }).toPass({ timeout: 10_000 });
  }
  await page.setViewportSize({ width: 848, height: 624 });
  await expect(async () => {
    const rows = await roster.evaluate((el) => {
      const card = (kind: string) =>
        el.querySelector(`[data-kind="${kind}"]`)!.getBoundingClientRect();
      return {
        troopBottom: card('wizard').bottom,
        spellTop: card('lightning').top,
        kingRight: card('king').right,
        rosterRight: el.getBoundingClientRect().right,
        overflow: el.scrollWidth - el.clientWidth,
      };
    });
    expect(rows.troopBottom).toBeLessThanOrEqual(rows.spellTop);
    expect(rows.kingRight).toBeLessThanOrEqual(rows.rosterRight + 1);
    expect(rows.overflow).toBeLessThanOrEqual(1);
  }).toPass({ timeout: 10_000 });
  await page.screenshot({ path: info.outputPath('two-row-replay.png') });
  await page.setViewportSize({ width: 320, height: 568 });
  await roster.focus();
  await roster.press('End');
  expect(await roster.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(spell).toBeInViewport();
  await spell.click();
  await expect(spell).toHaveAccessibleName('Lightning Spell, level 1, 0 remaining');
  await page.getByRole('button', { name: 'Replay tools', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Export replay' })).toBeVisible();
  await page.getByRole('button', { name: 'Hide replay tools' }).click();
  await position.press('Home');
  await expect(spell).toHaveAccessibleName('Lightning Spell, level 1, 1 remaining');
  await expect(spell).not.toHaveClass(/spent/);
  await expect(king).toHaveAccessibleName('Barbarian King, level 5, Ready to deploy');
  await page.getByRole('button', { name: 'Back to log' }).click();
  await expect(watch).toBeFocused();
  expect(await ledger()).toEqual(saved);
});
