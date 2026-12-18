import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
const panel = (page: Page) => page.locator('[data-panel="achievements"]');
const bonus = (page: Page) => panel(page).locator('.star-bonus');
const collect = (page: Page) => bonus(page).locator('[data-action="star-bonus"]');
async function boot(page: Page, castle = true) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('#loading').waitFor({ state: 'detached' });
  if (await page.locator('[data-action="skip-tutorial"]').count())
    await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async (castle) => {
    const { model: m, hud, scene, game } = window.__game;
    scene.paused = true;
    game.loop.sleep();
    const { makeBuilding } = await import('/src/game/model.ts');
    m.state.buildings = [makeBuilding(1, 'townhall', 20, 20, 18), makeBuilding(2, 'builder', 2, 2)];
    m.state.nextId = 100;
    if (castle)
      m.state.buildings.push(
        makeBuilding(m.state.nextId++, 'clancastle', 26, 20, m.maxLevel('clancastle')),
      );
    m.state.buildings.push(
      makeBuilding(m.state.nextId++, 'barracks', 25, 28, m.maxLevel('barracks')),
    );
    for (const k of ['goldstorage', 'elixirstorage', 'darkstorage'] as const)
      for (let i = 0; i < m.maxCount(k); i++)
        m.state.buildings.push(makeBuilding(m.state.nextId++, k, 4 + i * 4, 28, m.maxLevel(k)));
    m.state.king = undefined;
    m.state.heroes = {};
    m.state.heroLineup = [];
    m.state.obstacles = [];
    m.state.decorations = [];
    m.state.trophies = 5000;
    m.state.gems = 100000;
    m.state.xp = 1850;
    m.state.gold = m.state.elixir = m.state.dark = 0;
    m.state.ores = { shiny: 0, glowy: 0, starry: 0 };
    m.state.treasury = { gold: 0, elixir: 0, dark: 0 };
    hud.render();
  }, castle);
}

test('all supported achievement tiers display and claim the exact reward once, then focus the same card', async ({
  page,
}, info) => {
  await boot(page);
  const total = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { ACHIEVEMENTS } = await import('/src/game/achievements.ts');
    const { NATIVE_CAMPAIGN, freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars = NATIVE_CAMPAIGN.map(() => 3);
    m.state.achievements = {
      counts: Object.fromEntries(ACHIEVEMENTS.map((d) => [d.id, d.tiers.at(-1)!.count])),
      claimed: {},
    };
    hud.render();
    return ACHIEVEMENTS.reduce((sum, d) => sum + d.tiers.length, 0);
  });
  const awards = page.locator('.left-tools [data-action="achievements"]');
  await expect(awards.locator('.notification')).toHaveText('36');
  await awards.tap();
  await panel(page).locator('[data-action="achievement-jump:awards"]').tap();
  await expect(panel(page).locator('.achievement-heading')).toBeFocused();
  await page.screenshot({ path: info.outputPath('ready-achievements.png') });
  const checked = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { ACHIEVEMENTS } = await import('/src/game/achievements.ts');
    const failures: string[] = [];
    let claimed = 0;
    for (const def of ACHIEVEMENTS)
      for (const [i, tier] of def.tiers.entries()) {
        const button = document.querySelector<HTMLButtonElement>(
          `[data-action="claim:${def.id},${i}"]`,
        );
        if (!button || button.disabled) {
          failures.push(`${def.id}/${i}: action unavailable`);
          continue;
        }
        if (
          !button
            .getAttribute('aria-label')
            ?.includes(
              `${tier.gems.toLocaleString('en-US')} gems and ${tier.xp.toLocaleString('en-US')} XP`,
            )
        )
          failures.push(`${def.id}/${i}: price label`);
        const before = { gems: m.state.gems, xp: m.state.xp };
        button.click();
        claimed++;
        const card = document.querySelector<HTMLElement>(`[data-achievement="${def.id}"]`)!;
        if (
          m.state.gems !== before.gems + tier.gems ||
          m.state.xp !== before.xp + tier.xp ||
          m.state.achievements?.claimed[def.id] !== i + 1
        )
          failures.push(`${def.id}/${i}: reward`);
        if (
          card.querySelector('h3') !== document.activeElement ||
          card.querySelectorAll('.achievement-stars .won').length !== i + 1
        )
          failures.push(`${def.id}/${i}: focus/stars`);
        // An obsolete tier action must not take the next tier even when already earned.
        hud.action(`claim:${def.id},${i}`);
        if (m.state.gems !== before.gems + tier.gems || m.state.xp !== before.xp + tier.xp)
          failures.push(`${def.id}/${i}: stale claim`);
      }
    return {
      claimed,
      failures,
      ready: m.achievementsReady,
      complete: document.querySelectorAll('[data-achievement-state="complete"]').length,
    };
  });
  expect(checked).toEqual({ claimed: total, failures: [], ready: 0, complete: 36 });
  await expect(panel(page).locator('.achievement-summary')).toContainText(
    `${total} of ${total} reward tiers claimed`,
  );
  await expect(panel(page).locator('.quest-claim')).toHaveCount(0);
  await expect(panel(page).locator('.achievement-note')).toContainText('15 more achievements');
  await page.screenshot({ path: info.outputPath('all-claimed.png') });
  await page.keyboard.press('Escape');
  await expect(awards).toBeFocused();
  await expect(awards.locator('.notification')).toHaveCount(0);
});

test('Star Bonus patches both gates, boost, room and receipt, rejecting a stale displayed payout', async ({
  page,
}, info) => {
  // The test advances the model through both deadlines itself. Keep a slow
  // browser from crossing the first one during the initial navigation.
  await page.clock.setFixedTime(Date.now());
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.starBonus = { stars: 4, readyAt: m.clock + 1000, boostUntil: m.clock + 60000 };
    m.state.treasury = {
      gold: m.treasuryCapacity.gold - 123,
      elixir: m.treasuryCapacity.elixir - 456,
      dark: 0,
    };
    m.state.ores = { ...m.oreCapacity };
    hud.show('achievements');
  });
  await panel(page).locator('[data-action="achievement-jump:bonus"]').tap();
  await expect(bonus(page).locator('.star-bonus-head')).toBeFocused();
  await expect(bonus(page).locator('[data-star-bonus-status]')).toContainText(
    '1 more star · Cooldown ends in',
  );
  await expect(collect(page)).toBeDisabled();
  const handle = await collect(page).elementHandle();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.clock = m.starBonus.readyAt;
    m.state.lastTick = m.clock;
    hud.updateLive();
  });
  await expect(bonus(page).locator('[data-star-bonus-status]')).toHaveText(
    '4/5 stars · 1 more star',
  );
  await expect(collect(page)).toBeDisabled();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.starBonus!.stars = 7;
    hud.updateLive();
  });
  await expect(collect(page)).toBeEnabled();
  await expect(bonus(page).locator('[data-bonus-carried]')).toHaveText(
    '2 extra stars carried forward.',
  );
  expect(await handle!.evaluate((el) => el.isConnected)).toBe(true);
  await expect(bonus(page).locator('[data-bonus-boost]')).toBeVisible();
  await expect(
    bonus(page).locator('[data-bonus-resource="gold"] [data-star-bonus-fits]'),
  ).toHaveText('123');
  // Expire the boost in the model without refreshing the displayed quote; old click must not consume stars.
  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.clock = m.starBonus.boostUntil!;
    m.state.lastTick = m.clock;
    document.querySelector<HTMLButtonElement>('[data-action="star-bonus"]')!.click();
  });
  expect(await page.evaluate(() => window.__game.model.starBonus.stars)).toBe(7);
  await expect(bonus(page).locator('[data-bonus-boost]')).toBeHidden();
  await expect(
    bonus(page).locator('[data-bonus-resource="gold"] [data-star-bonus-reward]'),
  ).toHaveText('1,500,000');
  await expect(bonus(page).getByRole('alert')).toContainText('Reward changed');
  await expect(page.locator('#toast.show')).toHaveCount(0);
  const quote = await page.evaluate(() => window.__game.model.starBonusReview);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await bonus(page).locator('.star-bonus-head').scrollIntoViewIfNeeded();
    const caption = await bonus(page).locator('caption').boundingBox();
    expect(caption!.height).toBeLessThan(60);
    await page.screenshot({ path: info.outputPath(`bonus-${width}x${height}.png`) });
  }
  await collect(page).tap();
  await expect(bonus(page).locator('#star-bonus-receipt')).toBeFocused();
  for (const [k, amount] of Object.entries(quote.deposit.taken))
    if (quote.deposit.reward[k as keyof typeof quote.deposit.reward] > 0) {
      const row = bonus(page).locator(`[data-bonus-receipt="${k}"]`);
      await expect(row.locator('[data-bonus-received]')).toHaveText(amount.toLocaleString('en-US'));
    }
  expect(await page.evaluate(() => window.__game.model.starBonus.stars)).toBe(2);
  await expect(collect(page)).toBeDisabled();
  await expect(bonus(page).locator('[data-star-bonus-status]')).toContainText(
    '3 more stars · Cooldown ends in',
  );
  await page.screenshot({ path: info.outputPath('bonus-receipt.png') });
});

test('Treasury route, return focus and stacked collection obey actual capacity even when full', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await boot(page, true);
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { STAR_BONUS_COOLDOWN } = await import('/src/game/leagues.ts');
    m.state.starBonus = { stars: 15, readyAt: m.clock - STAR_BONUS_COOLDOWN };
    m.state.treasury = { ...m.treasuryCapacity };
    m.state.ores = { ...m.oreCapacity };
    hud.show('achievements');
  });
  const route = bonus(page).locator('[data-action="bonus-treasury"]');
  await route.tap();
  await expect(page.locator('[data-panel="treasury"]')).toBeVisible();
  await page.locator('[data-panel="treasury"] [data-action="panel-back"]').tap();
  await expect(route).toBeFocused();
  await expect(bonus(page).locator('[data-star-bonus-status]')).toContainText('Next bonus stacked');
  await expect(bonus(page).locator('[data-bonus-note]')).toContainText('even if nothing fits');
  const before = await page.evaluate(() => ({
    bank: window.__game.model.treasury,
    ore: window.__game.model.ores,
  }));
  await collect(page).tap();
  await expect(bonus(page).locator('#star-bonus-receipt')).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.starBonus.stars)).toBe(10);
  await expect(collect(page)).toBeEnabled();
  await collect(page).tap();
  expect(await page.evaluate(() => window.__game.model.starBonus.stars)).toBe(5);
  await expect(collect(page)).toBeDisabled();
  expect(
    await page.evaluate(() => ({
      bank: window.__game.model.treasury,
      ore: window.__game.model.ores,
    })),
  ).toEqual(before);
  await expect(bonus(page).locator('[data-bonus-receipt="gold"] [data-bonus-received]')).toHaveText(
    '0',
  );
});

test('the Star Bonus overview opens on the current Town Hall and returns to either launcher', async ({
  page,
}) => {
  await boot(page);
  const info = page.locator('[data-panel="bonus-info"]');
  const popup = page.locator('[data-panel="bonus-tiers"]');
  const track = popup.locator('.bonus-track');
  for (const [width, height, hall] of [
    [1100, 730, 8],
    [844, 390, 7],
    [390, 844, 19],
    [320, 480, 1],
    [568, 320, 15],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate((level) => {
      const { model: m, hud } = window.__game;
      m.townhall!.level = level;
      m.state.starBonus = { stars: 5, readyAt: 0, boostUntil: m.clock + 3600000 };
      hud.show('achievements');
      hud.render();
    }, hall);
    const open = bonus(page).locator('[data-action="bonus-info"]');
    await expect(bonus(page).locator('caption')).toContainText('Town Hall ' + hall);
    await open.tap();
    await expect(info.locator('[data-snack-pack]')).toHaveCount(2);
    await expect(info.locator('.bonus-metals')).toHaveCount(hall>=8 ? 1 : 0);
    await expect(info.locator('[data-payout="gold"]')).toBeInViewport();
    await page.screenshot({ path: `output/menu-evidence/snack-19/packs-${width}.png` });
    await info.locator('[data-action="bonus-tiers"]').tap();
    await expect(track.locator('article')).toHaveCount(19);
    const current = track.locator('article[aria-current]');
    await expect(current).toHaveAttribute('data-bonus-level', String(hall));
    await expect(current).toBeInViewport({ ratio: 0.98 });
    await expect(track.locator('[data-bonus-level="8"] [data-amount="pair"]')).toHaveText(
      '400,000',
    );
    await expect(track.locator('[data-bonus-level="7"] [data-amount="shiny"]')).toHaveText('–');
    await expect(track.locator('[data-bonus-level="18"] [data-amount="starry"]')).toHaveText('2');
    // A cached portrait can finish before the panel, rim and reward plates.
    await popup.evaluate(async (panel) => {
      const urls = new Set<string>();
      const visible = panel.querySelectorAll<HTMLElement>('article, .bonus-amounts, .bonus-ores, img');
      const viewport = panel.getBoundingClientRect();
      for (const el of visible) {
        const box = el.getBoundingClientRect();
        if (box.right < viewport.left || box.left > viewport.right) continue;
        if (el instanceof HTMLImageElement) urls.add(el.src);
        else urls.add(getComputedStyle(el, el.matches('article') ? '::before' : null).backgroundImage.split('"')[1]);
      }
      urls.add(getComputedStyle(panel).borderImageSource.split('"')[1]);
      await Promise.all([...urls].map((src) => {
        const image = new Image();
        image.src = src;
        return image.decode();
      }));
    });
    await page.screenshot({ path: `output/menu-evidence/star-bonus-19/overview-${width}.png` });
    await expect(track.locator('[data-bonus-level="19"] [data-amount="starry"]')).toHaveText('3');
    for (const level of [1, 19]) {
      const tier = track.locator(`[data-bonus-level="${level}"]`);
      await tier.scrollIntoViewIfNeeded();
      await expect(tier).toBeInViewport({ ratio: 0.98 });
    }
    await popup.locator('[data-action="panel-back"]').tap();
    await expect(info.locator('[data-action="bonus-tiers"]')).toBeFocused();
    await info.locator('[data-action="panel-back"]').tap();
    await expect(open).toBeFocused();
  }
  await bonus(page).locator('[data-action="bonus-treasury"]').tap();
  const open = page.locator('[data-panel="treasury"] [data-action="bonus-info"]');
  await open.tap();
  await info.locator('[data-action="bonus-tiers"]').tap();
  await expect(track.locator('article[aria-current]')).toHaveAttribute('data-bonus-level', '15');
  await popup.locator('[data-action="panel-back"]').tap();
  await info.locator('[data-action="panel-back"]').tap();
  await expect(open).toBeFocused();
  expect(await page.evaluate(() => window.__game.model.starBonus.stars)).toBe(5);
});

test('locked Star Bonus preserves stars through rebuild, cancellation, and a single claim', async ({
  page,
}) => {
  await boot(page, false);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall!.level = 2;
    m.state.starBonus = { stars: 7, readyAt: 0 };
    m.state.elixir = 0;
    hud.show('achievements');
  });
  const launch = bonus(page).locator('[data-action="castle-repair"]');
  const popup = page.locator('[data-panel="castle-repair"]');
  const place = popup.locator('[data-action="castle-place"]');
  await expect(bonus(page)).toContainText('Rebuild Clan Castle to unlock Star Bonus');
  await expect(bonus(page)).toContainText('7 previously earned stars saved');
  await expect(collect(page)).toHaveCount(0);
  await launch.tap();
  await expect(popup.locator('[data-action="progression"]')).toHaveText('Requires Town Hall 3');
  await popup.locator('[data-action="panel-back"]').tap();
  await expect(launch).toBeFocused();
  await page.evaluate(() => {
    window.__game.model.townhall!.level = 8;
  });
  await launch.tap();
  await expect(place).toHaveText('10,000');
  for (const [width, height] of [
    [960, 600],
    [844, 390],
    [568, 320],
    [320, 480],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(place).toBeInViewport({ ratio: 1 });
    expect(
      await popup.locator('.castle-repair').evaluate((el) => ({
        overflow: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1,
        missed: [...el.querySelectorAll('button')].some((b) => {
          const r = b.getBoundingClientRect();
          return (
            r.width < 44 ||
            r.height < 44 ||
            !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          );
        }),
      })),
    ).toEqual({ overflow: false, missed: false });
    await page.screenshot({ path: `output/menu-evidence/castle-repair-19/repair-${width}.png` });
  }
  await place.tap();
  await page.locator('[data-panel="shortfall"] .offer-secondary[data-action="close"]').tap();
  await expect(place).toBeFocused();
  await page.evaluate(() => {
    window.__game.model.state.elixir = 12000;
  });
  await place.tap();
  await expect(popup).toHaveCount(0);
  expect(
    await page.evaluate(() => {
      const { model: m, hud } = window.__game;
      const pending = m.placement;
      m.cancel();
      hud.show('achievements');
      return [pending, m.state.elixir, m.starBonus.stars, m.starBonusUnlocked];
    }),
  ).toEqual(['clancastle', 12000, 7, false]);
  await launch.tap();
  await place.tap();
  expect(
    await page.evaluate(() => {
      const { model: m, hud } = window.__game;
      if (!m.place(30, 30)) throw Error('Clan Castle placement failed');
      hud.show('achievements');
      return [m.state.elixir, m.starBonus.stars, m.starBonusUnlocked];
    }),
  ).toEqual([2000, 7, true]);
  await collect(page).tap();
  await expect(collect(page)).toBeDisabled();
  expect(
    await page.evaluate(() => {
      const { model: m } = window.__game;
      return [m.starBonus.stars, m.treasury.gold, m.state.elixir];
    }),
  ).toEqual([2, 400000, 2000]);
});

test('APK snack packs show milestones, two separate drops and a usable inventory item', async ({page}) => {
  await boot(page);
  const dir = 'output/menu-evidence/snack-19';
  await page.evaluate(() => {
    const {model:m,hud}=window.__game;
    m.state.starBonus={stars:1,readyAt:0};
    hud.show('achievements');
  });
  await expect(bonus(page).locator('[data-star-bonus-status]')).toContainText('1/5');
  await bonus(page).locator('[data-action="bonus-info"]').tap();
  await expect(page.locator('[data-snack-pack]')).toHaveCount(2);
  await page.evaluate(()=>{
    const {model:m,hud}=window.__game;
    hud.closePanel();
    m.state.starBonus!.stars=4;
    m.startLadder();
    m.discardRecording();
    m.battle!.packRolls={'pack-2':.9,'pack-5':.01};
    for(const b of m.battle!.buildings) m.damage(b,b.hp);
    m.finishBattle();
    hud.render();
  });
  const result=page.locator('.result-modal');
  await expect(result.locator('[data-win-bonus]')).toContainText('100%');
  await expect(result.locator('[data-snack-drop]')).toHaveCount(2);
  await expect(result.locator('.snack-receipt')).toContainText('Builder Bite');
  await result.locator('.snack-receipt').evaluate(el=>el.scrollIntoView({block:'center'}));
  await page.screenshot({path:`${dir}/result-390.png`});
  await page.evaluate(()=>{
    const {model:m,hud}=window.__game;
    m.returnHome();
    hud.show('magic-items');
  });
  await page.locator('[data-action="item-view:battle-bake-3"]').tap();
  const use=page.locator('[data-action="snack-use:battle-bake-3"]');
  await expect(use).toBeEnabled();
  await expect(page.locator('.inventory-card')).toContainText('Auto-use');
  await page.screenshot({path:`${dir}/inventory-390.png`});
  await use.tap();
  await expect(page.locator('[data-snack-status]')).toContainText('1 left');
  await expect(use).toHaveCount(0);
  await expect(page.locator('[data-action="item-view:battle-bake-3"]')).toContainText('Uses Left');
  await page.locator('.inventory-tile-active').evaluate(async (tile) => {
    const image = new Image();
    image.src = getComputedStyle(tile).backgroundImage.slice(5, -2);
    if (!image.src.endsWith('/inventory-active.png')) throw Error('Missing active tile artwork');
    await image.decode();
  });
  await page.screenshot({path:`${dir}/active-390.png`});
  expect(await page.evaluate(()=>window.__game.model.snackActive('battle-bake-3'))).toBe(true);
});

test('Star Bonus shows all six star counts and stable reward columns on phones', async ({
  page,
}, info) => {
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.starBonus = { stars: 0, readyAt: 0, boostUntil: m.clock + 3600000 };
    hud.show('achievements');
  });
  const card = bonus(page);
  await panel(page).locator('[data-action="achievement-jump:bonus"]').tap();
  const track = card.getByRole('progressbar');
  const stars = card.locator('.star-bonus-stars');
  const handle = await stars.elementHandle();
  for (let count = 0; count <= 5; count++) {
    await page.evaluate((count) => {
      const { model: m, hud } = window.__game;
      m.state.starBonus!.stars = count;
      m.state.starBonus!.smallClaimed = count >= 2 ? true : undefined;
      hud.updateLive();
    }, count);
    await expect(track).toHaveAttribute('aria-valuenow', String(count));
    expect(await handle!.evaluate((el) => el.isConnected)).toBe(true);
    expect(await stars.locator('[data-pack-earned]').isVisible()).toBe(count >= 2);
    const edge = await stars.evaluate((el) =>
      parseFloat(getComputedStyle(el).getPropertyValue('--earned')),
    );
    expect(Math.abs(edge - count * 20)).toBeLessThan(4);
    if (count === 5) await expect(collect(page)).toBeEnabled();
    else await expect(collect(page)).toBeDisabled();
  }
  await expect(card.locator('[data-bonus-resource]:visible')).toHaveCount(6);
  await expect(card.locator('[data-bonus-resource=gold] [data-star-bonus-reward]')).toHaveText(
    '6,000,000',
  );
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [440, 800],
    [490, 800],
    [568, 320],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(card.locator('.star-bonus-head')).toBeFocused();
    await expect(card.locator('.star-bonus-head')).toBeInViewport({ ratio: 0.98 });
    await expect(collect(page)).toBeInViewport({ ratio: 0.98 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    expect(
      await card.evaluate((el) =>
        Array.from(el.querySelectorAll('td,th,.star-bonus-actions button'))
          .filter((cell) => cell.scrollWidth > cell.clientWidth + 1)
          .map((cell) => cell.textContent),
      ),
    ).toEqual([]);
    await page.screenshot({ path: info.outputPath('reward-' + width + '.png') });
  }
  expect(
    await card.evaluate((el) => {
      const { hud } = window.__game;
      hud.updateLive();
      const observer = new MutationObserver(() => {});
      observer.observe(el, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true,
      });
      hud.updateLive();
      const count = observer.takeRecords().length;
      observer.disconnect();
      return count;
    }),
  ).toBe(0);
});

test('Town Hall rewards keep the browsed tier through rotation and mixed input', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.townhall!.level = 8;
    hud.show('achievements');
    hud.render();
  });
  await bonus(page).locator('[data-action="bonus-info"]').tap();
  await page.locator('[data-panel="bonus-info"] [data-action="bonus-tiers"]').tap();
  const track = page.locator('.bonus-track');
  const tier = (level: number) => track.locator(`[data-bonus-level="${level}"]`);
  await expect(tier(8)).toBeFocused();
  await track.hover();
  await page.mouse.wheel(0, 120);
  await expect(tier(9)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tier(10)).toBeFocused();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(tier(10)).toBeInViewport({ ratio: 0.98 });
  await page.keyboard.press('ArrowLeft');
  await expect(tier(9)).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(tier(9)).toBeInViewport({ ratio: 0.98 });
  await tier(14).evaluate((el) => el.scrollIntoView({ inline: 'center' }));
  await page.keyboard.press('ArrowRight');
  await expect(tier(15)).toBeFocused();
  for (const [key, level] of [['Home', 1], ['End', 19]] as const) {
    await page.keyboard.press(key);
    await expect(tier(level)).toBeFocused();
    await expect(tier(level)).toBeInViewport({ ratio: 0.98 });
  }
  await expect(tier(8)).toHaveAttribute('aria-current', 'true');
});
