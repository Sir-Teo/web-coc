import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
  reducedMotion: 'reduce',
});
const out = 'output/menu-evidence/battle-modes';
test('Battle cards use both package widths, keep the local trophy offer and lead to the full campaign', async ({
  page,
  browserName,
}) => {
  await openVillage(page, 'tap');
  await page.locator('.attack-btn').tap();
  const card = page.locator('.battle-card');
  const battle = page.getByRole('tab', { name: 'Multiplayer' });
  const back = page.locator('[data-action="panel-back"]');
  const log = page.locator('[data-action="campaign-log"]');
  await expect(battle).toHaveAttribute('aria-selected', 'true');
  await expect(card).toHaveCount(2);
  await expect(page.locator('.campaign-card')).toHaveCount(0);
  const misses: string[] = [];
  for (const th of [6, 7]) {
    await page.evaluate((th) => {
      const { model, hud } = window.__game;
      model.townhall!.level = th;
      hud.render();
    }, th);
    await expect(card.first()).toHaveAttribute('data-mode', th < 7 ? 'wide' : 'casual');
    await expect(card.last()).toHaveAttribute('data-mode', th < 7 ? 'locked' : 'ranked');
    for (const [width, height] of [
      [320, 480],
      [390, 844],
      [568, 320],
      [844, 390],
      [1440, 960],
    ]) {
      await page.setViewportSize({ width, height });
      await page.screenshot({ path: `${out}/th${th}-${width}-${browserName}.png` });
      const bad = await page.locator('.campaign-modal').evaluate((el) => {
        const errors: string[] = [];
        const rect = el.getBoundingClientRect();
        for (const b of el.querySelectorAll<HTMLElement>('button:not([hidden])')) {
          const box = b.getBoundingClientRect();
          if (
            box.width < 44 ||
            box.height < 44 ||
            box.left < rect.left - 1 ||
            box.right > rect.right + 1 ||
            box.bottom > rect.bottom ||
            !b.contains(
              document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2),
            )
          )
            errors.push(b.dataset.action!);
        }
        return errors;
      });
      if (bad.length) misses.push(`${th}/${width}: ${bad}`);
    }
  }
  expect.soft(misses).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await log.tap();
  await expect(page.locator('[data-panel="battle-log"]')).toBeVisible();
  await back.tap();
  await expect(log).toBeFocused();
  for (const verb of ['battle-info', 'ranked-info', 'league-guide']) {
    const btn = page.locator(`[data-action="${verb}"]`);
    await btn.tap();
    if (verb === 'league-guide') await expect(page.locator('.mode-guide tbody tr')).toHaveCount(36);
    else {
      await expect(page.locator('.guide-content')).toBeVisible();
      if (verb === 'battle-info') await expect(page.locator('.guide-note')).toContainText('350');
      else await expect(page.locator('.guide-tabs button')).toHaveCount(4);
    }
    await back.tap();
    await expect(btn).toBeFocused();
  }
  await page.locator('[data-action="campaign-view:list"]').tap();
  await expect(page.locator('.campaign-card')).toHaveCount(156);
  await battle.tap();
  await expect(card).toHaveCount(2);
  await page.locator('[data-action="ladder"]').tap();
  await expect(page.locator('.ladder-stake')).toBeVisible();
});

test('Info buttons open the seven packaged pages with legible rows and a separate league list', async ({
  page,
  browserName,
}) => {
  await openVillage(page, 'tap');
  await page.locator('.attack-btn').tap();
  const back = page.locator('[data-action="panel-back"]');
  let sheets = 0;
  page.on('request', (request) => {
    if (request.url().includes('/battle-mode-leagues.')) sheets++;
  });
  for (const mode of ['battle', 'ranked']) {
    await page.locator(`[data-action="${mode}-info"]`).tap();
    const tabs = page.locator('.guide-tabs button');
    const labels =
      mode === 'battle'
        ? ['Overview', 'Shield', 'Revenge']
        : ['Overview', 'Sign-up', 'Battle', 'Results'];
    await expect(tabs).toHaveText(labels);
    for (const [width, height] of [
      [390, 844],
      [568, 320],
      [1440, 960],
      [320, 480],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      for (let i = 0; i < labels.length; i++) {
        await tabs.nth(i).tap();
        await expect(tabs.nth(i)).toHaveAttribute('aria-pressed', 'true');
        const rows = page.locator('.guide-row p');
        await expect(rows).toHaveCount(mode === 'ranked' && i > 0 ? 4 : 3);
        await page
          .locator('.guide-illustration img')
          .evaluateAll((els) => Promise.all(els.map((img) => (img as HTMLImageElement).decode())));
        if (i === labels.length - 1 || (i === 0 && width === 390))
          await page.screenshot({ path: `${out}/${mode}-${width}-${i}-${browserName}.png` });
        const bad = await rows.evaluateAll((els) =>
          els
            .filter(
              (el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1,
            )
            .map((el) => el.textContent),
        );
        expect.soft(bad, `${width}/${labels[i]}`).toEqual([]);
      }
    }
    if (mode === 'ranked') {
      expect(sheets).toBe(0);
      await page.locator('.guide-leagues').tap();
      await expect(page.locator('.mode-guide tbody tr')).toHaveCount(36);
      const guide = page.locator('.mode-guide');
      await expect(guide.locator('.league-icon b')).toHaveText([
        ...Array.from({ length: 33 }, (_, i) => String(i + 1)),
        'III',
        'II',
        'I',
      ]);
      await page.setViewportSize({ width: 320, height: 480 });
      expect(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expect.poll(() => sheets).toBe(1);
      await guide.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await expect
        .poll(() =>
          guide.evaluate((el) =>
            Math.abs(
              el.querySelector('thead')!.getBoundingClientRect().top -
                el.getBoundingClientRect().top,
            ),
          ),
        )
        .toBeLessThan(2);
      await page.screenshot({ path: `${out}/leagues-320-${browserName}.png` });
      await back.tap();
      await expect(page.locator('[data-guide-page="ranked-results"]')).toBeVisible();
      await expect(page.locator('.guide-leagues')).toBeFocused();
    }
    await back.tap();
    await expect(page.locator(`[data-action="${mode}-info"]`)).toBeFocused();
  }
});

test('Find a Match, Next, retry and log stay in regular battles after a defeat', async ({
  page,
}) => {
  await openVillage(page, 'tap');
  await page.locator('.attack-btn').tap();
  const before = await page.evaluate(() => window.__game.model.state.trophies);
  const regular = page.getByRole('button', { name: 'Find a Match', exact: true });
  await regular.tap();
  const verify = async (seed: number) => {
    await expect(page.locator('.battle-enemy')).toContainText('No trophy changes');
    await expect(page.locator('.ladder-stake')).toHaveCount(0);
    expect(
      await page.evaluate(() => {
        const { model: m } = window.__game;
        return [m.state.ladderSeed, m.state.trophies, m.battle?.ladder?.casual];
      }),
    ).toEqual([seed, before, true]);
  };
  await verify(1);
  await page.locator('[data-action="next-ladder"]').tap();
  await verify(2);
  await page.evaluate(() => window.__game.model.finishBattle());
  await expect(page.locator('.result-modal')).toContainText('Trophies unchanged');
  await regular.tap();
  await verify(3);
  await page.evaluate(() => window.__game.model.finishBattle());
  await page.locator('.result-modal [data-action="home"]').tap();
  await page.locator('[data-action="battle-log"]').tap();
  const record = page.locator('.raid-record').first();
  await expect(record).toContainText('BATTLE');
  await expect(record.locator('.raid-trophies')).toHaveCount(0);
  await record.locator('[data-action="casual"]').tap();
  await verify(4);
});

test('regular search shows the charged price and a refused skip keeps the scout', async ({
  page,
  browserName,
}) => {
  await openVillage(page, 'tap');
  await page.setViewportSize({ width: 320, height: 480 });
  await page.locator('.attack-btn').tap();
  const find = page.locator('.mode-find');
  await expect(find.locator('b')).toHaveText('10');
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.townhall!.level = 19;
    model.state.gold = 1800;
    // Trigger the old button before the next UI update.
    document.querySelector<HTMLButtonElement>('.mode-find')!.click();
    if (model.battle || model.state.gold !== 1800) throw Error('Stale price charged');
    hud.render();
  });
  await expect(find.locator('b')).toHaveText('1,800');
  await expect(page.locator('#toast.show')).toHaveCount(0);
  await find.locator('img').evaluate((img) => (img as HTMLImageElement).decode());
  await page.screenshot({ path: `${out}/th19-find-${browserName}.png` });
  await find.tap();
  const next = page.locator('.next-match-btn');
  await expect(next.locator('b')).toHaveText('1,800');
  await expect(page.locator('.scouting-hud-top')).toHaveAttribute('data-scout-art', 'ready');
  await page.screenshot({ path: `${out}/th19-next-${browserName}.png` });
  const current = () =>
    page.evaluate(() => {
      const m = window.__game.model;
      return [m.state.gold, m.state.ladderSeed, m.battle?.index, m.battle?.started];
    });
  const seen = await current();
  expect(seen[0]).toBe(0);
  expect(seen[1]).toBe(1);
  await next.tap();
  await expect(page.locator('#toast')).toContainText("don't have enough Gold");
  expect(await current()).toEqual(seen);
  await page.locator('#battle-exit').tap();
  await expect(page.locator('.attack-btn')).toBeVisible();
  expect((await current())[0]).toBe(0);
});

test('regular raid quotes agree across the scout, live battle, confirmation, receipt and log', async ({
  page,
  browserName,
}) => {
  await openVillage(page, 'tap');
  await page.locator('.attack-btn').tap();
  await page.locator('.mode-find').tap();
  await expect(page.locator('.scouting-hud-top')).toHaveAttribute('data-scout-art', 'ready');
  const before = await page.evaluate(() => {
    const m = window.__game.model;
    return {
      balance: m.state.gold,
      available: m.battle!.availableLoot!.gold,
      room: m.battle!.lootRoom!.gold,
    };
  });
  const amount = (value: number) => value.toLocaleString('en-US');
  expect(before.available).toBeGreaterThan(0);
  await expect(page.locator('[data-loot="gold"]')).toHaveText(amount(before.available));
  await page.screenshot({ path: `${out}/regular-scout-${browserName}.png` });
  const quote = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.discardRecording();
    const b = m.battle!;
    b.started = true;
    for (const building of b.buildings)
      if (building.kind === 'townhall' || building.kind === 'goldstorage')
        m.damage(building, building.hp);
    m.refreshBattleScore();
    hud.render();
    return {
      gain: m.battleSettlementQuote()!.gold,
      bonus: m.ladderReward?.rows.find((r) => r.kind === 'gold')?.received ?? 0,
    };
  });
  expect(quote.gain).toBe(Math.min(before.room, before.available));
  await expect(page.locator('[data-live-loot-keep="gold"]')).toHaveText(amount(quote.gain));
  await page.locator('#battle-exit').tap();
  await expect(page.locator('[data-surrender-loot="gold"] [data-surrender-kept]')).toHaveText(
    amount(quote.gain),
  );
  await page.locator('[data-action="end"]').tap();
  await expect(page.locator('[data-result-loot="gold"] b')).toHaveText(amount(quote.gain));
  await expect(page.locator('[data-result-league="gold"] b')).toHaveText(amount(quote.bonus));
  await page.locator('.result-modal').evaluate(async (panel) => {
    await document.fonts.ready;
    await Promise.all(Array.from(panel.querySelectorAll('img'), (img) => img.decode()));
    const frame = () =>
      new Promise<void>((resolve) => window.__game.game.events.once('postrender', resolve));
    await frame();
    await frame();
  });
  await page.screenshot({ path: `${out}/regular-payout-${browserName}.png` });
  const paid = await page.evaluate(() => window.__game.model.state.gold);
  expect(paid).toBe(before.balance + quote.gain + quote.bonus);
  await page.locator('.result-modal [data-action="home"]').tap();
  await page.locator('[data-action="battle-log"]').tap();
  await expect(page.locator('.raid-record').first().locator('[data-log-loot="gold"] b')).toHaveText(
    amount(quote.gain),
  );
});

test('regular raid shows bonus overflow even when raid loot fits', async ({ page, browserName }) => {
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.townhall!.level = 6;
    model.state.gold = model.state.elixir = 1000;
    hud.render();
  });
  await page.locator('.attack-btn').tap();
  await page.locator('.mode-find').tap();
  await expect(page.locator('.scouting-hud-top')).toHaveAttribute('data-scout-art', 'ready');
  const lost = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.discardRecording();
    const b = m.battle!;
    b.started = true;
    m.damage(b.buildings.find((item) => item.kind === 'townhall')!, 1e7);
    m.refreshBattleScore();
    m.state.gold = m.resourceCap('gold') - b.loot.gold - 1;
    if (m.battleSettlementQuote()?.lostLoot) throw Error('Expected all raid loot to fit');
    hud.render();
    return m.ladderReward!.rows[0].lost;
  });
  expect(lost).toBeGreaterThan(0);
  await page.locator('#battle-exit').tap();
  await expect(page.locator('[data-surrender-loot-note]')).toContainText('Storage limits');
  await expect(page.locator('[data-surrender-bonus]')).toContainText(
    'Bonus lost to full storage: ' + lost.toLocaleString('en-US'),
  );
  await page.locator('[data-action="end"]').tap();
  await expect(page.locator('[data-result-league="gold"] b')).toHaveText('1');
  await expect(page.locator('.result-winnings .loot-overflow-note')).toContainText(
    'Bonus ' + lost.toLocaleString('en-US'),
  );
  for (const [width, height] of [[320, 480], [667, 320], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.result-league')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.result-modal [data-action="home"]')).toBeInViewport();
    await page.screenshot({ path: `${out}/bonus-${width}-${browserName}.png` });
  }
  await page.locator('.result-modal [data-action="home"]').tap();
  await page.locator('[data-action="battle-log"]').tap();
  const record = page.locator('.raid-record').first();
  await record.locator('[data-action^="log-stats:"]').tap();
  await expect(record.locator('[data-log-bonus="gold"]')).toHaveText(
    `Gold +1 · ${lost.toLocaleString('en-US')} lost`,
  );
});
