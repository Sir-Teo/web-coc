import offer from '../../reference/gem-costs/offer-19.json' with { type: 'json' };
import source from '../../reference/hud/trader-19.json' with { type: 'json' };
import { expect, test, type Page } from '@playwright/test';
import {
  FREE_OFFER,
  TRADER_OFFERS,
  traderWeek,
  traderWeekEnds,
  weeklyDeals,
  type TraderOffer,
} from '../../src/game/trader';
const EPOCH = Date.UTC(2027, 0, 5, 9),
  WEEK = 7 * 86400000;
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const panel = (page: Page) => page.locator('[data-panel="trader"]');
const card = (page: Page, id: string) => panel(page).locator(`[data-deal="${id}"]`);
const buy = (page: Page, id: string) => card(page, id).locator(`[data-action="trader-buy:${id}"]`);
function weekFor(id: string) {
  for (let i = 0; i < 26; i++)
    if (weeklyDeals(traderWeek(EPOCH) + i).some((d) => d.id === id)) return EPOCH + i * WEEK;
  throw Error(`No offer: ${id}`);
}
async function boot(page: Page) {
  await page.clock.setFixedTime(new Date(EPOCH));
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  if (await page.locator('[data-action="skip-tutorial"]').count())
    await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const { model: m, hud, scene, game } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    scene.paused = true;
    game.loop.sleep();
    m.state.obstacles = [];
    m.state.decorations = [];
    m.state.buildings = [
      makeBuilding(1001, 'townhall', 20, 20, 18),
      makeBuilding(1002, 'builder', 3, 3),
      makeBuilding(1003, 'blacksmith', 28, 20, m.maxLevel('blacksmith')),
      makeBuilding(1004, 'herohall', 28, 26, m.maxLevel('herohall')),
    ];
    m.state.nextId = 1100;
    m.state.king = { level: 20 };
    m.state.heroes = {};
    m.state.heroLineup = ['king'];
    m.state.magicItems = {};
    m.state.ores = { shiny: 0, glowy: 0, starry: 0 };
    m.state.gems = 100000;
    delete m.state.trader;
    m.selected = 1001;
    hud.show('trader');
    hud.render();
    hud.toast('');
  });
}
async function setup(page: Page, clock: number) {
  await page.evaluate((clock) => {
    const { model: m, hud } = window.__game;
    m.clock = clock;
    m.state.lastTick = clock;
    // Settle obstacle growth and hero unlocks after jumping weeks, before tracking a live button.
    m.tick(clock);
    m.state.magicItems = {};
    m.state.ores = { shiny: 0, glowy: 0, starry: 0 };
    m.state.gems = 100000;
    delete m.state.trader;
    hud.render();
    hud.toast('');
  }, clock);
}
async function read(page: Page, deal: TraderOffer) {
  return page.evaluate((deal) => {
    const m = window.__game.model;
    return {
      held: 'item' in deal.good ? m.magicItemCount(deal.good.item) : m.ores[deal.good.ore],
      gems: m.state.gems,
      bought: m.traderBought(deal.id),
    };
  }, deal);
}

test('all 20 weekly offers purchase every listed bundle through sold-out stock', async ({
  page,
}) => {
  test.setTimeout(180000);
  await boot(page);
  const seen = new Set<string>();
  for (let w = 0; w < 26; w++) {
    const clock = EPOCH + w * WEEK;
    await setup(page, clock);
    const ids = await panel(page)
      .locator('.trader-deal')
      .evaluateAll((els) => els.map((el) => el.dataset.deal));
    expect(ids).toEqual(weeklyDeals(traderWeek(clock)).map((d) => d.id));
    ids.forEach((id) => seen.add(id));
  }
  expect(seen.size).toBe(20);
  for (const deal of [FREE_OFFER, ...TRADER_OFFERS]) {
    await setup(page, weekFor(deal.id));
    const view = card(page, deal.id);
    const action = buy(page, deal.id);
    await expect(view).toHaveAttribute('data-deal-state', 'ready');
    await expect(view.locator('h3')).toContainText(`${deal.amount}×`);
    await expect(action).toContainText(deal.gems ? deal.gems.toLocaleString('en-US') : 'Free');
    await expect(view.locator('[data-deal-stock]')).toHaveText(
      `${deal.quantity}/${deal.quantity} left`,
    );
    for (let n = 0; n < deal.quantity; n++) {
      const before = await read(page, deal);
      await action.tap();
      if (deal.gems) {
        await expect(panel(page).locator('.weekly-review')).toContainText('Buy Deal?');
        expect(await read(page, deal)).toEqual(before);
        await panel(page).locator('[data-action="trader-confirm"]').tap();
      }
      expect(await read(page, deal)).toEqual({
        held: before.held + deal.amount,
        gems: before.gems - deal.gems,
        bought: before.bought + 1,
      });
      await expect(view.locator('[data-deal-stock]')).toHaveText(
        `${deal.quantity - n - 1}/${deal.quantity} left`,
      );
      if (n === deal.quantity - 1) {
        await expect(action).toBeDisabled();
        await expect(view).toContainText('Out of stock');
        await expect(view.locator('h3')).toBeFocused();
      } else await expect(action).toBeFocused();
    }
  }
});

test('every weekly offer live shortage and exact room/price, without replacing the buy control', async ({
  page,
}) => {
  test.setTimeout(180000);
  await boot(page);
  for (const deal of [FREE_OFFER, ...TRADER_OFFERS]) {
    await setup(page, weekFor(deal.id));
    const view = card(page, deal.id),
      action = buy(page, deal.id);
    const handle = await action.elementHandle();
    const capacity = await page.evaluate(async (deal) => {
      const { model: m, hud } = window.__game;
      const { MAGIC_ITEMS } = await import('/src/game/magic-items.ts');
      const cap =
        'item' in deal.good ? MAGIC_ITEMS[deal.good.item].max : m.oreCapacity[deal.good.ore];
      if ('item' in deal.good) m.state.magicItems[deal.good.item] = cap - deal.amount + 1;
      else m.state.ores[deal.good.ore] = cap - deal.amount + 1;
      hud.updateLive();
      return cap;
    }, deal);
    expect(await handle.evaluate((el) => el.isConnected)).toBe(true);
    await expect(view).toHaveAttribute('data-deal-state', 'storage');
    await expect(action).toBeDisabled();
    await expect(view).toContainText('make room for 1 more');
    await expect(view.locator('[data-action^="trader-manage:"]')).toBeVisible();
    await page.evaluate(
      ({ deal, capacity }) => {
        const { model: m, hud } = window.__game;
        if ('item' in deal.good) m.state.magicItems[deal.good.item] = capacity - deal.amount;
        else m.state.ores[deal.good.ore] = capacity - deal.amount;
        m.state.gems = Math.max(0, deal.gems - 1);
        hud.updateLive();
      },
      { deal, capacity },
    );
    if (deal.gems) {
      await expect(view).toHaveAttribute('data-deal-state', 'gems');
      await expect(view).toContainText('Need 1 more gems');
      await expect(action).toBeDisabled();
    }
    await page.evaluate((gems) => {
      const { model: m, hud } = window.__game;
      m.state.gems = gems;
      hud.updateLive();
    }, deal.gems);
    await expect(action).toBeEnabled();
    await expect(view).toHaveAttribute('data-deal-state', 'ready');
    await expect(view.locator('[data-action^="trader-manage:"]')).toHaveCount(0);
    expect(await handle.evaluate((el) => el.isConnected)).toBe(true);
    await expect(view.locator('[data-deal-room]')).toHaveText(deal.amount.toLocaleString('en-US'));
    await action.tap();
    if (deal.gems) await panel(page).locator('[data-action="trader-confirm"]').tap();
    expect(await read(page, deal)).toEqual({ held: capacity, gems: 0, bought: 1 });
  }
});

test('Weekly Deals live countdown and automatic rotation, stale button rejection and free restock', async ({
  page,
}) => {
  await boot(page);
  const reset = traderWeekEnds(EPOCH);
  await setup(page, reset - 2000);
  await expect(panel(page).locator('.modal-header p')).toHaveText('New deals in 2s!');
  const old = await buy(page, FREE_OFFER.id).elementHandle();
  await buy(page, FREE_OFFER.id).tap();
  await expect(buy(page, FREE_OFFER.id)).toBeDisabled();
  const sold = await buy(page, FREE_OFFER.id).elementHandle();
  await page.evaluate((clock) => {
    const { model: m, hud } = window.__game;
    m.clock = clock;
    m.state.lastTick = clock;
    hud.updateLive();
  }, reset - 1000);
  await expect(panel(page).locator('.modal-header p')).toHaveText('New deals in 1s!');
  expect(await sold.evaluate((el) => el.isConnected)).toBe(true);
  await page.evaluate((clock) => {
    const { model: m, hud } = window.__game;
    m.clock = clock;
    m.state.lastTick = clock;
    hud.updateLive();
  }, reset);
  await expect(panel(page).locator('.weekly-deals-body')).toHaveAttribute(
    'data-trader-week',
    String(traderWeek(reset)),
  );
  await expect(panel(page).locator('.modal-header p')).toHaveText('New deals in 7d!');
  await expect(buy(page, FREE_OFFER.id)).toBeEnabled();
  expect(await old.evaluate((el) => el.isConnected)).toBe(false);
  expect(
    await panel(page)
      .locator('.trader-deal')
      .evaluateAll((els) => els.map((el) => el.dataset.deal)),
  ).toEqual(weeklyDeals(traderWeek(reset)).map((d) => d.id));
  await buy(page, FREE_OFFER.id).tap();
  expect(await read(page, FREE_OFFER)).toEqual({ held: 20, gems: 100000, bought: 1 });
  // A DOM button from a prior week must not purchase even when the same deal ID returns.
  await setup(page, reset - 1);
  const before = await read(page, FREE_OFFER);
  await page.evaluate((clock) => {
    const { model: m } = window.__game;
    m.clock = clock;
    m.state.lastTick = clock;
    document.querySelector('[data-action="trader-buy:free-glowy-ore"]').click();
  }, reset);
  expect(await read(page, FREE_OFFER)).toEqual(before);
  await expect(panel(page).locator('.weekly-deals-body')).toHaveAttribute(
    'data-trader-week',
    String(traderWeek(reset)),
  );
  await buy(page, FREE_OFFER.id).tap();
  expect(await read(page, FREE_OFFER)).toMatchObject({ held: before.held + 10, bought: 1 });
});

test('Weekly Deals gates, storage routes, inventory return, Epic navigation and compact footers', async ({
  page,
}) => {
  await boot(page);
  for (const th of [5, 6, 7]) {
    await page.evaluate((th) => {
      const { model: m, hud } = window.__game;
      m.townhall.level = th;
      hud.render();
    }, th);
    await expect(buy(page, FREE_OFFER.id)).toBeDisabled();
    await expect(card(page, FREE_OFFER.id)).toContainText(
      th < 6 ? 'Trader arrives at Town Hall Level 6' : 'Gem Offers unlock at Town Hall Level 8',
    );
  }
  await panel(page).locator('[data-action="progression"]').tap();
  await expect(page.locator('[data-panel="progression"]')).toBeVisible();
  await page.locator('[data-panel="progression"] [data-action="panel-back"]').tap();
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).locator('[data-action="progression"]')).toBeFocused();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall.level = 8;
    m.state.buildings = m.state.buildings.filter((b) => b.kind !== 'blacksmith');
    hud.render();
  });
  await expect(buy(page, FREE_OFFER.id)).toBeEnabled();
  await expect(card(page, FREE_OFFER.id)).toContainText('before building the Blacksmith');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.ores.glowy = m.oreCapacity.glowy;
    hud.updateLive();
  });
  const oreManage = card(page, FREE_OFFER.id).locator('[data-action^="trader-manage:"]');
  await oreManage.tap();
  await expect(page.locator('[data-panel="blacksmith"]')).toBeVisible();
  await page.locator('[data-panel="blacksmith"] [data-action="panel-back"]').tap();
  await expect(oreManage).toBeFocused();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall.level = 18;
    m.state.magicItems = {};
    hud.render();
  });
  await setup(page, weekFor('wall-rings'));
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.magicItems['wall-ring'] = 25;
    hud.updateLive();
  });
  const manage = card(page, 'wall-rings').locator('[data-action="trader-manage:wall-rings"]');
  await manage.tap();
  await expect(page.locator('[data-panel="magic-items"] [data-item="wall-ring"] h3')).toBeFocused();
  for (let i = 0; i < 5; i++) {
    await page.locator('[data-panel="magic-items"] [data-action="item-sell:wall-ring"]').tap();
    await page.locator('[data-action="item-confirm"]').tap();
  }
  await page.locator('[data-panel="magic-items"] [data-action="panel-back"]').tap();
  await expect(buy(page, 'wall-rings')).toBeEnabled();
  await expect(buy(page, 'wall-rings')).toBeFocused();
  for (const [action, destination] of [
    ['trader-equipment', 'trader-equipment'],
    ['magic-items', 'magic-items'],
  ]) {
    const link = panel(page).locator(`[data-action="${action}"]`);
    await link.tap();
    await expect(page.locator(`[data-panel="${destination}"]`)).toBeVisible();
    await page.locator(`[data-panel="${destination}"] [data-action="panel-back"]`).tap();
    await expect(link).toBeFocused();
  }
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [700, 390],
    [701, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const result = await page.evaluate(() => {
      const panel = document.querySelector('[data-panel="trader"]');
      const body = panel.querySelector('.modal-body');
      return {
        overflow: body.scrollWidth > body.clientWidth + 1,
        issues: Array.from(panel.querySelectorAll('button'))
          .map((el) => {
            el.scrollIntoView({ block: 'nearest' });
            const r = el.getBoundingClientRect(),
              p = panel.getBoundingClientRect();
            return {
              action: el.dataset.action,
              bad:
                r.width < 44 ||
                r.height < 44 ||
                r.left < p.left - 1 ||
                r.right > p.right + 1 ||
                r.top < p.top - 1 ||
                r.bottom > p.bottom + 1 ||
                (!el.disabled &&
                  !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))),
            };
          })
          .filter((x) => x.bad),
      };
    });
    expect(result).toEqual({ overflow: false, issues: [] });
  }
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(panel(page)).toHaveCount(0);
});

test('paid review cancels, rejects an expired week and charges once across reload', async ({ page }) => {
  // Keep the real starting layout so the village passes the same save validation as a player.
  await page.clock.setFixedTime(new Date(EPOCH));
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(() => {
    const { model: m, hud, game } = window.__game;
    game.loop.sleep();
    m.townhall!.level = 8;
    hud.show('trader');
  });
  await setup(page, EPOCH);
  const deal = weeklyDeals(traderWeek(EPOCH))[1];
  const action = buy(page, deal.id);
  const before = await read(page, deal);
  await action.tap();
  await expect(panel(page).locator('[data-action="trader-cancel"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(action).toBeFocused();
  expect(await read(page, deal)).toEqual(before);
  await action.tap();
  await page.evaluate((clock) => {
    window.__game.model.clock = clock;
    document.querySelector<HTMLButtonElement>('[data-action="trader-confirm"]')!.click();
  }, EPOCH + WEEK);
  expect(await read(page, deal)).toEqual(before);
  await setup(page, EPOCH);
  await action.tap();
  await page.evaluate(() => {
    const confirm = document.querySelector<HTMLButtonElement>('[data-action="trader-confirm"]')!;
    confirm.click();
    confirm.click();
  });
  const after = { held: deal.amount, gems: before.gems - deal.gems, bought: 1 };
  expect(await read(page, deal)).toEqual(after);
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await read(page, deal)).toEqual(after);
});

test('Trader faces show bundle terms and disclose details without spending or moving the price', async ({ page }, info) => {
  await boot(page);
  await setup(page, weekFor('shiny-ore'));
  const offer = TRADER_OFFERS.find((deal) => deal.id === 'shiny-ore')!;
  const row = card(page, offer.id);
  const initial = await read(page, offer);
  for (const [width, height] of [[1200, 880], [390, 844], [320, 480], [568, 320]]) {
    await page.setViewportSize({width,height});
    await page.locator('.weekly-deals-body').evaluate(el => el.scrollTop = 0);
    const free = card(page, FREE_OFFER.id);
    await expect(buy(page,FREE_OFFER.id)).toBeInViewport({ratio:1});
    await expect(free.locator('.weekly-face')).toHaveCSS('background-image',new RegExp(source.assets.card.path));
    await expect(free.locator('.weekly-deal-art img')).toHaveAttribute('src','/'+source.assets.glowy.path);
    if (width === 1200) {
      const face = (await free.locator('.weekly-face').boundingBox())!;
      const price = (await buy(page, FREE_OFFER.id).boundingBox())!;
      const [w,h] = source.assets.card.size;
      expect(face.width).toBeCloseTo(w,0);
      expect(face.height).toBeCloseTo(h,0);
      const [x,y] = source.assets.card.source.origin;
      const [left,top,right,bottom] = source.faces.trader_item.slots.price.bounds;
      expect(price.x + price.width/2 - face.x + x).toBeCloseTo((left+right)/2,-1);
      expect(Math.abs(price.y + price.height/2 - face.y + y - (top+bottom)/2)).toBeLessThan(2);
    }
    await page.screenshot({path: info.outputPath('offers-' + width + '.png')});
    const price = buy(page, offer.id);
    const summary = row.locator('summary');
    await summary.scrollIntoViewIfNeeded();
    const before = await price.boundingBox();
    await summary.tap();
    await expect(row.locator('.weekly-description')).toBeVisible();
    await expect(row.locator('[data-deal-note]')).toContainText('After purchase');
    expect((await price.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await price.boundingBox()).toEqual(before);
    expect(await row.evaluate(el => {
      window.__game.hud.updateLive();
      const observer = new MutationObserver(() => {});
      observer.observe(el, {subtree:true,childList:true,attributes:true,characterData:true});
      for(let i=0;i<10;i++) window.__game.hud.updateLive();
      const count=observer.takeRecords().length;
      observer.disconnect();
      return count;
    })).toBe(0);
    await row.screenshot({path: info.outputPath('details-' + width + '.png')});
    await summary.tap();
    await expect(row.locator('.weekly-description')).toBeHidden();
    expect(await read(page,offer)).toEqual(initial);
  }
});

test('paid Trader popup retains the live card, blocks stale purchases and restores the scrolled list', async ({
  page,
}, info) => {
  await boot(page);
  const clock = weekFor('rune-of-dark-elixir');
  await setup(page, clock);
  const deal = TRADER_OFFERS.find((d) => d.id === 'rune-of-dark-elixir')!;
  const row = card(page, deal.id);
  const price = buy(page, deal.id);
  const list = panel(page).locator('.weekly-deals-body');
  const original = await price.elementHandle();
  const before = await read(page, deal);
  const prompt = page.getByRole('dialog', {
    name: source.confirmation.title,
    exact: true,
  });
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [390, 844],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await row.locator('summary').tap();
    await price.scrollIntoViewIfNeeded();
    const scroll = await list.evaluate((el) => el.scrollTop);
    await price.tap();
    await expect(prompt).toBeVisible();
    await expect(prompt.locator('[data-action="trader-cancel"]')).toBeFocused();
    await expect(prompt.locator('#deal-question')).toHaveText(
      source.confirmation.question.replace('<num>', '1').replace('<item>', 'Rune of Dark Elixir'),
    );
    await expect(prompt).toHaveCSS('border-image-source', new RegExp(offer.assets.frame.path));
    if (width >= 568) {
      const frame = (await prompt.boundingBox())!;
      const primary = (await prompt.locator('[data-trader-primary]').boundingBox())!;
      expect([frame.width, frame.height]).toEqual(offer.assets.frame.size);
      expect([primary.width, primary.height]).toEqual(offer.assets.buy.size);
    }
    await expect(prompt.locator('#deal-wallet')).toContainText('100,000 → 99,000');
    await expect(prompt.locator('[data-trader-primary]')).toBeInViewport({
      ratio: 1,
    });
    await expect(prompt.locator('[data-action=gem-details]')).toBeInViewport({
      ratio: 1,
    });
    await page.screenshot({ path: info.outputPath('buy-' + width + '.png') });
    await prompt.locator('[data-action=gem-details]').tap();
    await expect(prompt.locator('#offer-details')).toContainText('Weekly stock');
    await expect(prompt.locator('#offer-details')).toBeInViewport({ ratio: 1 });
    await expect(prompt.locator('#deal-question')).toBeInViewport({ ratio: 1 });
    await expect(prompt.locator('#deal-wallet')).toBeInViewport({ ratio: 1 });
    await expect(prompt.locator('[data-trader-primary]')).toBeInViewport({
      ratio: 1,
    });
    await page.screenshot({
      path: info.outputPath('breakdown-' + width + '.png'),
    });
    await page.keyboard.press('Tab');
    await expect(prompt.locator('.close-btn')).toBeFocused();
    if (width === 320) await prompt.locator('.close-btn').tap();
    else if (width === 568) await page.keyboard.press('Escape');
    else await prompt.locator('[data-action=trader-cancel]').tap();
    await expect(prompt).toHaveCount(0);
    await expect(price).toBeFocused();
    expect(await original!.evaluate((el) => el.isConnected)).toBe(true);
    expect(await list.evaluate((el) => el.scrollTop)).toBe(scroll);
    await expect(row.locator('.weekly-description')).toBeVisible();
    expect(await read(page, deal)).toEqual(before);
    await row.locator('summary').tap();
  }
  await price.tap();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gems--;
    hud.updateLive();
    m.state.gems++;
    hud.render();
  });
  await expect(prompt.locator('#offer-status')).toContainText('No gems spent');
  await expect(prompt.locator('[data-trader-primary]')).toHaveText('Back to deals');
  await prompt.locator('[data-trader-primary]').tap();
  await expect(price).toBeFocused();
  expect(await read(page, deal)).toEqual(before);
});
