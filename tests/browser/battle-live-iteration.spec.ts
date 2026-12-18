import { checkDeploymentMeter } from './deployment-geometry';
import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { expect, test, type Page } from '@playwright/test';
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});
const action = (page: Page, name: string) => page.locator(`[data-action="${name}"]`);
async function boot(page: Page, freeze = true) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  if (await action(page, 'skip-tutorial').count()) await action(page, 'skip-tutorial').tap();
  await page.evaluate(async (freeze) => {
    const { model: m, hud, scene, game } = window.__game,
      { freshNativeCampaign } = await import('/src/game/native-campaign.ts'),
      { makeBuilding } = await import('/src/game/model.ts'),
      { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    if (freeze) {
      scene.paused = true;
      game.loop.sleep();
    }
    m.townhall!.level = 18;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(1);
    m.state.army = { ...emptyArmy(), swordsman: 10, archer: 5, battleblimp: 1, battledrill: 1 };
    m.state.spells = { ...emptySpells(), lightning: 2, revive: 1 };
    m.state.king = { level: 20 };
    m.state.heroes = { queen: { level: 20 }, warden: { level: 20 }, champion: { level: 10 } };
    m.state.heroLineup = ['king', 'queen', 'warden', 'champion'];
    m.state.buildings.push(makeBuilding(900, 'herohall', 20, 20, m.maxLevel('herohall')));
    m.state.settings.manualHeroAbilities = true;
    m.state.gold = m.resourceCap('gold');
    m.state.elixir = 0;
    m.state.dark = 0;
    m.changed();
    hud.render();
  }, freeze);
}
test('every shipped live battle header keeps its mode, exact loot settlement columns and clock', async ({
  page,
}) => {
  test.setTimeout(90000);
  await boot(page);
  const errors = await page.evaluate(async () => {
    const { model: m, hud, scene } = window.__game,
      { NATIVE_CAMPAIGN } = await import('/src/game/native-campaign.ts'),
      { battleLiveView } = await import('/src/ui/battle-live-view.ts'),
      { isTrap } = await import('/src/game/data.ts');
    scene.scoutingArtNotice = () => null; // Geometry fixture; live art gating has its own browser coverage.
    const problems: string[] = [];
    for (let i = 0; i < NATIVE_CAMPAIGN.length; i++) {
      m.battle = null;
      m.practiceGuide = null;
      m.startCampaign(i, false);
      const b = m.battle!;
      b.started = true;
      b.elapsed = 25.2;
      for (const building of b.buildings)
        if (building.kind !== 'wall' && !isTrap(building.kind))
          building.hp = Math.floor(building.maxHp / 2);
      m.refreshBattleScore();
      hud.render();
      hud.updateLive();
      const view = battleLiveView(m)!,
        top = document.querySelector<HTMLElement>('.battle-live-top')!;
      if (
        top.dataset.liveMode !== view.mode ||
        top.querySelector('.battle-enemy h2')?.textContent !== view.name ||
        top.querySelector('.battle-enemy .eyebrow')?.textContent !== view.modeLabel
      )
        problems.push(`${i}: mode`);
      if (
        top.querySelector('#battle-timer')?.textContent !== '∞' ||
        top.querySelector('[data-live-clock-note]')?.textContent !== 'Elapsed 0:25'
      )
        problems.push(`${i}: clock`);
      for (const row of view.loot) {
        const meter = top.querySelector(`[data-attack-storage="${row.kind}"]`);
        const projected = Math.floor(m.state[row.kind] + row.keep);
        if (
          meter?.querySelector('b')?.textContent !== projected.toLocaleString('en-US') ||
          Number(meter.getAttribute('aria-valuenow')) !==
            Math.min(projected, m.resourceCap(row.kind))
        )
          problems.push(`${i}: ${row.kind} storage projection`);
        const el = top.querySelector<HTMLElement>(`.loot-row.${row.kind}`)!;
        if (
          Number(el.querySelector('[data-loot]')?.textContent?.replace(/,/g, '')) !==
            Math.floor(row.remaining) ||
          Number(el.querySelector('[data-live-loot-keep]')?.textContent?.replace(/,/g, '')) !==
            Math.floor(row.keep) ||
          Number(el.dataset.liveLootLost) !== row.lost
        )
          problems.push(`${i}: ${row.kind}`);
      }
      if (
        !document.querySelector('[data-action="surrender"]') ||
        document.querySelector('.scouting-hud-top')
      )
        problems.push(`${i}: phase`);
    }
    return problems;
  });
  expect(errors).toEqual([]);
});
test('hero badge follows H dispatch and a held Deploy card cannot activate an ability after changing state', async ({
  page,
}, info) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.startBattle(0, true);
    m.battle!.started = true;
    hud.render();
  });
  const key = page.locator('.hero-card[aria-keyshortcuts="H"]');
  await expect(key).toHaveAttribute('data-action', 'hero-select:king');
  await page.keyboard.press('h');
  await expect(action(page, 'hero-select:king')).toHaveAttribute('aria-pressed', 'true');
  await expect(key).toHaveAttribute('data-action', 'hero-select:queen');
  await page.keyboard.press('h');
  await expect(action(page, 'hero-select:queen')).toHaveAttribute('aria-pressed', 'true');
  const queen = action(page, 'hero-select:queen');
  await queen.scrollIntoViewIfNeeded();
  const box = (await queen.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const preserved = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const card = document.querySelector<HTMLElement>('[data-action="hero-select:queen"]');
    if (!m.deployNativeHero('queen', 2, 2)) throw Error('fixture deploy refused');
    hud.updateLive();
    return (
      card === document.querySelector('[data-action="hero-select:queen"]') &&
      card?.dataset.heroIntent === 'deploy'
    );
  });
  expect(preserved).toBe(true);
  await page.mouse.up();
  await expect(queen).toHaveAttribute('data-hero-intent', 'ability');
  await expect(queen.locator('img')).toHaveAttribute('src', /deployment-ability-queen\.png$/);
  expect(await page.evaluate(() => !!window.__game.model.battleHero('queen')?.abilityUsed)).toBe(
    false,
  );
  await expect(key).toHaveAttribute('data-action', 'hero-select:queen');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const h = m.battleHero('queen')!,
      u = m.battle!.units.find((u) => u.id === h.unitId)!;
    u.hp = u.maxHp / 2;
    hud.updateLive();
  });
  await expect(queen.locator('.hero-health')).toHaveAttribute('aria-valuenow', '50');
  await checkDeploymentMeter(queen, 'queen');
  await queen.tap();
  expect(await page.evaluate(() => !!window.__game.model.battleHero('queen')?.abilityUsed)).toBe(
    true,
  );
  await expect(queen).toBeDisabled();
  await expect(queen).toHaveAttribute('data-card-state', 'ability-used');
  await page.screenshot({ path: info.outputPath('hero-and-ability-cards.png') });
});
test('live siege action and disabled reserve share one current gate, and live loot remains mounted', async ({
  page,
}, info) => {
  await boot(page, false);
  await openCampaignList(page, 'tap');
  await action(page, 'attack:0').tap();
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  await action(page, 'troop:battleblimp').tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    if (!m.deploy(2, 2)) throw Error('fixture siege deploy refused');
    hud.render();
  });
  await expect(page.locator('.battle-live-top')).toBeVisible();
  await expect(action(page, 'siege-end')).toHaveAttribute('data-card-state', 'siege-active');
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    const siege = model.deployedSiege!;
    siege.hp = siege.maxHp / 4;
    hud.updateLive();
  });
  const meter = action(page, 'siege-end').getByRole('progressbar');
  await expect(meter).toHaveCSS('--health-frame', '48');
  await expect(meter).toHaveAttribute('aria-valuenow', '25');
  await checkDeploymentMeter(action(page, 'siege-end'), 'battleblimp');
  expect(await action(page, 'siege-end').evaluate((el) => {
    const observer = new MutationObserver(() => {});
    observer.observe(el, { subtree: true, attributes: true, childList: true, characterData: true });
    for (let i = 0; i < 10; i++) window.__game.hud.updateLive();
    const changes = observer.takeRecords().map((r) => r.attributeName ?? r.type);
    observer.disconnect();
    return changes;
  })).toEqual([]);
  const drill = action(page, 'troop:battledrill');
  await expect(drill).toBeDisabled();
  await page.evaluate(() => window.__game.hud.action('troop:battledrill'));
  expect(await page.evaluate(() => window.__game.model.activeTroop)).toBe('battleblimp');
  await action(page, 'siege-end').tap();
  await expect(action(page, 'siege-end')).toHaveCount(0);
  await expect(drill).toBeDisabled();
  const settlement = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const retained = document.querySelector('[data-live-loot-keep="gold"]');
    for (const b of m.battle!.buildings)
      if (b.kind !== 'wall') b.hp = Math.max(1, Math.floor(b.maxHp / 2));
    m.refreshBattleScore();
    hud.updateLive();
    return {
      same: retained === document.querySelector('[data-live-loot-keep="gold"]'),
      taken: m.battle!.lootTaken!.gold,
      keep: m.battle!.loot.gold,
    };
  });
  expect(settlement.same).toBe(true);
  expect(settlement.taken).toBeGreaterThan(0);
  expect(settlement.keep).toBe(0);
  await expect(page.locator('[data-live-loot-keep="gold"]')).toHaveText('0');
  await expect(page.locator('[data-live-overflow]')).toContainText('Excess loot lost');
  await action(page, 'spell:lightning').tap();
  const initial = await page.evaluate(() => window.__game.model.battle!.spells.lightning);
  await page.locator('.attack-wallet').tap();
  await page.locator('.battle-clock').tap();
  expect(await page.evaluate(() => window.__game.model.battle!.spells.lightning)).toBe(initial);
  await page.screenshot({ path: info.outputPath('loaded-live-390.png') });
  await page.setViewportSize({ width: 568, height: 320 });
  await page.screenshot({ path: info.outputPath('loaded-live-568.png') });
  await action(page, 'surrender').tap();
  await expect(page.locator('[data-panel="surrender"]')).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.battle?.finished)).toBe(false);
});

test('long opponent names and seven-digit loot keep both edges clear on phones', async ({
  page,
}, info) => {
  await boot(page, false);
  await page.evaluate(async () => {
    const { model: m, scene, hud } = window.__game;
    const { NATIVE_CAMPAIGN } = await import('/src/game/native-campaign.ts');
    scene.paused = true;
    const index = NATIVE_CAMPAIGN.findIndex((v) => v.name === 'Underground Workaround');
    m.startCampaign(index, false);
    Object.assign(m.state, { gold: 12345678, elixir: 23456789, dark: 345678 });
    const b = m.battle!;
    b.availableLoot = { gold: 2500000, elixir: 2500000, dark: 25000 };
    b.lootRoom = { ...b.availableLoot };
    scene.sync();
    hud.render();
  });
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  await expect(page.locator('.scouting-hud-top')).toHaveAttribute('data-scout-art', 'ready');
  for (const started of [false, true]) {
    if (started)
      await page.evaluate(() => {
        const { model: m, hud } = window.__game;
        const b = m.battle!;
        m.state.gold = 0;
        m.state.elixir = 0;
        b.started = true;
        b.lootTaken = { gold: 1250000, elixir: 1250000, dark: 12500 };
        b.loot = { ...b.lootTaken };
        hud.render();
      });
    if (started) await expect(page.locator('[data-live-loot-keep="gold"]')).toHaveText('1,250,000');
    for (const [width, height] of [
      [320, 480],
      [568, 320],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      const issues = await page.evaluate(() => {
        const wallet = document.querySelector('.attack-wallet')!;
        const enemy = document.querySelector('.battle-enemy')!;
        const faults: string[] = [];
        const left = enemy.getBoundingClientRect();
        const right = wallet.getBoundingClientRect();
        if (left.right > right.left) faults.push('opponent overlaps storage');
        for (const box of [wallet, enemy]) {
          const r = box.getBoundingClientRect();
          if (box.scrollWidth > box.clientWidth + 1 || r.left < 0 || r.right > innerWidth)
            faults.push(box.className);
          for (const obstacle of document.querySelectorAll(
            '.battle-clock,.prep-banner,.battle-bottom,.destruction',
          )) {
            const o = obstacle.getBoundingClientRect();
            if (r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top)
              faults.push(`${box.className} overlaps ${obstacle.className}`);
          }
        }
        for (const el of wallet.querySelectorAll('b')) {
          if (el.getBoundingClientRect().left < el.parentElement!.getBoundingClientRect().left)
            faults.push(el.textContent!);
        }
        return faults;
      });
      await page.screenshot({
        path: info.outputPath(`edge-${started ? 'live' : 'scout'}-${width}.png`),
      });
      expect.soft(issues, `${width} / live=${started}`).toEqual([]);
    }
  }
});

test('score objectives remain accessible without a second row on small phones', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await boot(page);
  const states = await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.startCampaign(0, false);
    const battle = model.battle!;
    battle.started = true;
    hud.render();
    return [
      [0, 0],
      [35, 1],
      [50, 1],
      [65, 2],
      [100, 3],
      [0, 0],
    ].map(([damage, stars]) => {
      battle.destruction = damage;
      battle.stars = stars;
      hud.updateLive();
      const panel = document.querySelector('.destruction')!;
      const starsLabel = panel.querySelector('#battle-stars')!.getAttribute('aria-description')!;
      return {
        plateOnly: panel.getBoundingClientRect().height ===
          panel.querySelector('.score-plate')!.getBoundingClientRect().height,
        earned: starsLabel.split(', ').filter(label => label.endsWith(' star earned')),
        icons: panel.querySelectorAll('#battle-stars img[src$="score-earned.png"]').length,
      };
    });
  });
  expect(states).toEqual(
    [[], ['th'], ['half'], ['half', 'th'], ['half', 'th', 'full'], []].map((earned) => ({
      plateOnly: true,
      earned: earned.map(key => (key === 'th' ? 'Town Hall' : key === 'full' ? '100%' : '50%') + ' star earned'),
      icons: earned.length,
    })),
  );
});
