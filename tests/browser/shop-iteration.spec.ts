import { expect, test, type Page } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';
import { writeFileSync, mkdirSync } from 'node:fs';
import type { BuildingKind } from '../../src/game/data';
import type { GemResource, TreasurePack } from '../../src/game/gem-costs';

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const tabs = ['All', 'Resources', 'Army', 'Defenses', 'Traps', 'Decorations', 'Fancy', 'Treasure'];
const sizes = [
  [390, 844],
  [568, 320],
  [320, 568],
  [844, 390],
  [1440, 960],
];
const evidence = 'output/ui-page-iterations/03-shop';

async function boot(page: Page) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('[data-action="skip-tutorial"]').tap();
}

for (const profile of ['starter', 'late'] as const) {
  test(`every Shop tile and category fits across all viewports: ${profile}`, async ({ page }) => {
    test.setTimeout(120000);
    await boot(page);
    if (profile === 'late') {
      await useDevelopedVillage(page);
      await page.evaluate(() => {
        const m = window.__game.model;
        m.townhall!.level = 18;
        m.state.gold = m.state.elixir = m.state.dark = m.state.gems = 0;
        m.changed();
      });
    }
    await page.locator('.shop-btn').tap();
    const samples = [];
    mkdirSync(evidence, { recursive: true });
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      for (const tab of tabs) {
        const control = page.getByRole('tab', { name: tab, exact: true });
        await control.tap();
        await expect(control).toHaveAttribute('aria-selected', 'true');
        const view = await page.locator('.shop-strip').evaluate((strip) => {
          const box = strip.getBoundingClientRect();
          const vertical = getComputedStyle(strip).flexDirection === 'column';
          const cards = [...strip.querySelectorAll<HTMLElement>('.shop-tile')].map((tile) => {
            const btn = tile.querySelector<HTMLButtonElement>('.shop-buy')!;
            const rect = btn.getBoundingClientRect();
            const tileRect = tile.getBoundingClientRect();
            return {
              action: btn.dataset.action,
              state: tile.dataset.shopState,
              enabled: !btn.disabled,
              drag: tile.hasAttribute('data-drag'),
              title: tile.querySelector('h3')?.textContent,
              count: tile.querySelector('.shop-count')?.innerText,
              label: btn.getAttribute('aria-label'),
              price: btn.innerText,
              edge: vertical ? rect.right : rect.bottom,
              overflow: btn.scrollWidth - btn.clientWidth,
              hidden:
                rect.top < tileRect.top - 1 ||
                rect.bottom > tileRect.bottom + 1 ||
                rect.left < tileRect.left - 1 ||
                rect.right > tileRect.right + 1 ||
                (vertical
                  ? rect.left < box.left - 1 || rect.right > box.right + 1
                  : rect.top < box.top - 1 || rect.bottom > box.bottom + 1),
            };
          });
          return {
            cards,
            vertical,
            crossOverflow: vertical
              ? strip.scrollWidth - strip.clientWidth
              : strip.scrollHeight - strip.clientHeight,
          };
        });
        samples.push({ profile, width, height, tab, ...view });
        const context = `${profile} ${width}×${height} ${tab}`;
        expect(view.cards.length, context).toBeGreaterThan(0);
        expect(
          view.cards.filter((c) => c.hidden || c.overflow > 1 || !c.label || !c.title),
          context,
        ).toEqual([]);
        expect(view.vertical, context).toBe(false);
        expect(view.crossOverflow, context).toBeLessThanOrEqual(1);
        const positions = view.cards.map((c) => c.edge);
        expect(Math.max(...positions) - Math.min(...positions), context).toBeLessThanOrEqual(1);
        expect(
          view.cards.filter((c) => c.drag && (!c.enabled || c.state !== 'ready')),
          context,
        ).toEqual([]);
        // Source-of-truth audit: verify each distinct action's quote and restriction
        // against the actual model and catalog once per village profile.
        if (width === 390) {
          const differences = await page.locator('.shop-strip').evaluate(async (strip) => {
            const { BUILDINGS, buildPrice, unlockTownHall, needsBuilder } =
              await import('/src/game/data.ts');
            const { DECORATIONS } = await import('/src/game/decorations.ts');
            const { GEM_TEXTS, TREASURE_PACKS } = await import('/src/game/gem-costs.ts');
            const m = window.__game.model;
            const differences: string[] = [];
            const fmt = (amount: number) => amount.toLocaleString('en-US');
            for (const tile of strip.querySelectorAll<HTMLElement>('.shop-tile')) {
              const btn = tile.querySelector<HTMLButtonElement>('.shop-buy')!;
              const [action, arg] = btn.dataset.action!.split(':');
              const body = tile.querySelector('.shop-count')!.textContent!;
              const title = tile.querySelector('h3')!.textContent;
              const fail = (reason: string) => differences.push(`${btn.dataset.action}: ${reason}`);
              if (action === 'build' || action === 'merge-details') {
                const kind = arg as BuildingKind;
                const count = m.countOf(kind),
                  limit = m.maxCount(kind);
                if (title !== BUILDINGS[kind].name) fail('name');
                if (
                  !body.includes(
                    limit
                      ? `${count}/${limit}`
                      : m.townhallLevel >= unlockTownHall(kind)
                        ? `${count} placed`
                        : `Town Hall ${unlockTownHall(kind)}`,
                  )
                )
                  fail('count or unlock');
                const price = buildPrice(kind, count);
                if (action === 'merge-details') {
                  if (btn.disabled || tile.hasAttribute('data-drag')) fail('merge review');
                  if (!btn.innerText.includes(fmt(price.cost))) fail('merge price');
                  const clock = tile.querySelector<HTMLElement>('.build-duration')!;
                  if (Number(clock.dataset.seconds) !== BUILDINGS[kind].build)
                    fail('merge duration');
                  const buttonRect = btn.getBoundingClientRect();
                  if (
                    clock.getBoundingClientRect().right > buttonRect.left ||
                    clock.nextElementSibling!.getBoundingClientRect().left < buttonRect.right
                  )
                    fail('merge quote overlap');
                  continue;
                }
                const timing = tile.querySelector<HTMLElement>('.build-duration');
                if (count < limit && Number(timing?.dataset.seconds) !== BUILDINGS[kind].build)
                  fail('construction time');
                if (
                  limit &&
                  count < limit &&
                  !btn.innerText.includes(price.cost ? fmt(price.cost) : 'Free')
                )
                  fail('price');
                const ready =
                  !!limit && count < limit && !(needsBuilder(kind) && m.busy >= m.builders);
                const afford = m.state[price.resource] >= price.cost;
                const offer =
                  price.resource !== 'gems' && price.cost <= m.resourceCap(price.resource);
                if (btn.disabled === (ready && (afford || offer))) fail('purchase eligibility');
                if (tile.hasAttribute('data-drag') !== (ready && afford))
                  fail('pickup eligibility');
              } else if (action === 'charge-pick') {
                if (title !== 'Add Charge Effect' || !btn.innerText.includes('100'))
                  fail('effect price');
                if (btn.disabled !== (m.state.sparkyStones ?? 0) < 100) fail('effect eligibility');
              } else if (action === 'decoration') {
                const d = DECORATIONS[arg];
                const owned = m.decorationCount(arg),
                  stashed = m.stashedDecorations[arg] ?? 0;
                if (title !== d.name || !body.includes(`${owned}/${d.max}`)) fail('name or count');
                const eligible = m.chiefLevel >= d.chiefLevel && owned < d.max;
                const offer =
                  d.resource !== 'gems' &&
                  d.resource !== 'sparkyStones' &&
                  d.cost <= m.resourceCap(d.resource);
                if (
                  btn.disabled ===
                  (!!stashed || (eligible && ((m.state[d.resource] ?? 0) >= d.cost || offer)))
                )
                  fail('purchase eligibility');
                if (
                  stashed
                    ? !btn.innerText.includes('free')
                    : eligible && !btn.innerText.includes(fmt(d.cost))
                )
                  fail('price');
              } else if (action === 'treasure-pack') {
                const [kind, share] = arg.split(',') as [GemResource, string];
                const fixed = m.resourcePack(kind, Number(share) as TreasurePack['share']);
                const pack = fixed.amount ? fixed : m.resourcePack(kind, 100);
                const definition = TREASURE_PACKS.find(
                  (p) => p.resource === kind && p.share === Number(share),
                );
                if (title !== definition?.name || !body.includes(GEM_TEXTS[kind]))
                  fail('name or resource');
                if (btn.disabled !== !pack.amount) fail('storage eligibility');
                if (
                  pack.amount &&
                  (!body.includes('+' + fmt(pack.amount)) ||
                    !btn.innerText.includes(fmt(pack.gems)))
                )
                  fail('resource amount or gem price');
              } else fail('unknown shop action');
            }
            return differences;
          });
          expect(differences, context).toEqual([]);
        }
        if (width === 390 || width === 568) {
          await page.locator('.shop-strip').evaluate((el) => {
            el.scrollLeft = 0;
          });
          await page.screenshot({
            path: `${evidence}/after-${profile}-${width}x${height}-${tab.toLowerCase()}.png`,
          });
        }
      }
    }
    writeFileSync(`${evidence}/after-${profile}-cards.json`, JSON.stringify(samples, null, 2));
  });
}

test('category scrolling, direct resource shortcuts and actual purchase states', async ({
  page,
}) => {
  await boot(page);
  await page.locator('.shop-btn').tap();
  const strip = page.locator('.shop-strip');
  const scroll = () => strip.evaluate((el) => el.scrollLeft);
  await strip.evaluate((el) => {
    el.scrollLeft = 480;
  });
  expect(await scroll()).toBeGreaterThan(400);
  await page.getByRole('tab', { name: 'Resources' }).tap();
  expect(await scroll()).toBe(0);
  await strip.evaluate((el) => {
    el.scrollLeft = 180;
  });
  await page.getByRole('tab', { name: 'All', exact: true }).tap();
  expect(await scroll()).toBe(480);
  await page.getByRole('tab', { name: 'Resources' }).tap();
  expect(await scroll()).toBe(180);
  await page.locator('[data-action="close-drawer"]').tap();
  await page.locator('.shop-btn').tap();
  expect(await scroll()).toBe(0);

  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 18;
    m.state.gold = m.state.elixir = m.state.dark = m.state.gems = 0;
    m.changed();
  });
  // An older save can still hold a defense that the current progression no
  // longer sells. Do not incorrectly ask the player to reach an earlier TH.
  await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.state.buildings.push(makeBuilding(9999, 'eagleartillery', 31, 31));
    m.changed();
  });
  const retired = strip
    .locator('.shop-tile')
    .filter({ has: page.locator('[data-action="build:eagleartillery"]') });
  await expect(retired).toHaveAttribute('data-shop-state', 'limit');
  await expect(retired.locator('.shop-count')).toHaveText('1 placed');
  await expect(retired.locator('button')).toBeDisabled();

  const storage = strip.locator('[data-shop-state="storage"]').first();
  await expect(storage).toBeAttached();
  await expect(storage.locator('button')).toBeDisabled();
  await expect(storage.locator('.shop-count')).toContainText('Upgrade storage');
  await expect(storage).not.toHaveAttribute('data-drag');
  const hut = strip
    .locator('.shop-tile')
    .filter({ has: page.locator('[data-action="build:builder"]') });
  await expect(hut).toHaveAttribute('data-shop-state', 'short');
  await expect(hut.locator('button')).toBeDisabled();
  await expect(hut.locator('.shop-count')).toContainText('Need gems');
  const mine = strip
    .locator('.shop-tile')
    .filter({ has: page.locator('[data-action="build:goldmine"]') });
  await expect(mine).toHaveAttribute('data-shop-state', 'short');
  await expect(mine).not.toHaveAttribute('data-drag');
  await mine.locator('button').tap();
  await expect(page.locator('.shortfall-body')).toBeVisible();
  await expect(page.locator('[data-action="shortfall-buy"]')).toBeDisabled();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(mine.locator('button')).toBeEnabled();
  await page.locator('[data-action="close-drawer"]').tap();
  for (const kind of ['gold', 'elixir', 'dark']) {
    await page.locator(`[data-action="resource-shop:${kind}"]`).tap();
    const pack = strip.locator(`[data-pack="${kind}-10"]`);
    await expect(pack).toBeInViewport({ ratio: 0.8 });
    await expect(pack.locator('.shop-price-note')).toHaveText('Need gems');
    await expect(pack.locator('button')).toBeEnabled();
    await page.locator('[data-action="close-drawer"]').tap();
  }
});

test('landscape Build uses the full width, keeps wallet shortcuts accessible and restores each category', async ({
  page,
}) => {
  await page.setViewportSize({ width: 956, height: 440 });
  await boot(page);
  await useDevelopedVillage(page);
  const roster = page.getByRole('button', { name: 'Army roster' });
  const card = page.locator('#village-roster .troop-card').first();
  await expect(card).toBeHidden();
  await roster.tap();
  await expect(card).toBeInViewport();
  await roster.tap();
  await expect(card).toBeHidden();
  await page.getByRole('button', { name: 'Shop for resources' }).tap();
  await expect(page.getByRole('tab', { name: 'Treasure' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.locator('[data-action=close-drawer]').tap();
  await page.locator('.shop-btn').tap();
  const strip = page.locator('.shop-strip');
  for (const width of [568, 731, 956, 1100, 1251, 1440]) {
    await page.setViewportSize({ width, height: width === 568 ? 320 : 440 });
    const counter = page.locator('.build-availability');
    await expect(counter).toBeInViewport({ ratio: 1 });
    await expect(counter).toContainText('2/2');
    const filter = (await page.locator('.build-filter-toggle').boundingBox())!;
    const badge = (await counter.boundingBox())!;
    expect(badge.x + badge.width).toBeLessThanOrEqual(filter.x);
    const box = (await page.locator('[data-drawer=shop]').boundingBox())!;
    expect(box.x).toBe(0);
    expect(box.width).toBeCloseTo(width, 0);
    const wallet = (await page.locator('.resources').boundingBox())!;
    expect(wallet.y).toBeCloseTo(box.y + box.height, 0);
    expect(wallet.y + wallet.height).toBe(width === 568 ? 320 : 440);
    const first = strip.locator('.shop-tile').first();
    const frame = (await first.boundingBox())!;
    expect(frame.width / frame.height).toBeCloseTo(240 / 328, 1);
    const title = (await first.locator('h3').boundingBox())!;
    const art = (await first.locator('.shop-tile-art').boundingBox())!;
    const price = (await first.locator('.shop-buy').boundingBox())!;
    expect(title.y + title.height).toBeLessThanOrEqual(art.y + 1);
    expect(art.y + art.height).toBeLessThanOrEqual(price.y);
    expect(price.height).toBeGreaterThanOrEqual(44);
    expect(price.y + price.height).toBeCloseTo(frame.y + frame.height, 0);
  }
  const icons = page.locator('[data-drawer=shop] img.village-icon');
  await expect(page.locator('.shop-tabs img.village-icon')).toHaveCount(tabs.length);
  await expect(
    page.locator('.build-tools [data-action^="build-menu:"] img.village-icon'),
  ).toHaveCount(5);
  await expect(
    page.locator('.build-tools [data-action="build-edit"] img.village-icon'),
  ).toHaveCount(1);
  await expect
    .poll(() =>
      icons.evaluateAll((images) =>
        images.every((image) => image instanceof HTMLImageElement && image.naturalWidth > 0),
      ),
    )
    .toBe(true);
  const research = page
    .locator('.build-tools')
    .getByRole('button', { name: 'Research', exact: true });
  await expect(research).toBeInViewport({ ratio: 1 });
  const dock = await research.boundingBox();
  const offset = () => strip.evaluate((el) => el.scrollLeft);
  await strip.evaluate((el) => (el.scrollLeft = 238));
  await page.getByRole('tab', { name: 'Army', exact: true }).tap();
  await expect.poll(offset).toBe(0);
  expect(await research.boundingBox()).toEqual(dock);
  await page.getByRole('tab', { name: 'All', exact: true }).tap();
  await expect.poll(offset).toBe(238);
  await page.locator('[data-action="resource-shop:dark"]').tap();
  await expect(page.locator('[data-pack="dark-10"]')).toBeInViewport({ ratio: 1 });
});

test('inspecting a building never starts placement or charges the village', async ({ page }) => {
  await boot(page);
  await page.locator('.shop-btn').tap();
  const mine = page.locator('[data-drag="goldmine"]');
  const info = mine.locator('summary');
  const read = () =>
    page.evaluate(() => {
      const m = window.__game.model;
      return [m.state.elixir, m.countOf('goldmine'), m.placement];
    });
  const before = await read();
  await info.tap();
  await expect(mine.locator('details[open] div')).toContainText('miners');
  await expect(mine.locator('.shop-tile-art')).toBeHidden();
  await mine.locator('details div').tap();
  expect(await read()).toEqual(before);
  await info.press('Enter');
  await expect(mine.locator('.shop-tile-art')).toBeVisible();
  await mine.locator('.shop-buy').tap();
  expect(await read()).toEqual([before[0], before[1], 'goldmine']);
});

test('wheel browsing and rotation keep the active category and leave purchases alone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await boot(page);
  await page.locator('.shop-btn').tap();
  const active = page.locator('[data-action="tab:Defenses"]');
  await active.tap();
  const strip = page.locator('.shop-strip');
  await strip.hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(active).toBeInViewport({ ratio: 0.99 });
  await expect(active).toHaveAttribute('aria-selected', 'true');
  expect(await page.evaluate(() => window.__game.model.placement)).toBeNull();
});

test('the APK merge card opens its exact quote from the info icon without spending', async ({
  page,
}) => {
  await boot(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 18;
    m.state.gold = 24_000_000;
    m.changed();
  });
  await page.locator('.shop-btn').tap();
  await page.getByRole('tab', { name: 'Defenses', exact: true }).tap();
  const button = page.locator('[data-action="merge-details:superwizardtower"]');
  const card = page.locator('.merge-tile').filter({ has: button });
  await expect(button).toHaveText('24,000,000');
  await expect(card.locator('.build-duration')).toHaveText('10d');
  await expect(card.locator('.shop-currency')).toHaveCSS('background-image', /price-gold/);
  for (const [width, height] of [
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await card.evaluate((node) => node.scrollIntoView({ inline: 'center', behavior: 'instant' }));
    await page.evaluate(() => document.fonts.ready);
    await card.evaluate((node) =>
      Promise.all([...node.querySelectorAll('img')].map((i) => i.decode())),
    );
    await page.screenshot({ path: `output/menu-evidence/shop-v19/quote${width}.png` });
    const info = card.locator('.merge-info');
    await expect(info).toBeInViewport({ ratio: 0.95 });
    await info.tap();
    await expect(page.locator('.merge-details-quote')).toContainText('24,000,000');
    expect(await page.evaluate(() => window.__game.model.state.gold)).toBe(24_000_000);
    await page.getByRole('button', { name: 'Back to Build', exact: true }).tap();
  }
});

test('Shop descriptions use the back face and Escape restores the same offer', async ({
  page,
}, info) => {
  await boot(page);
  await page.locator('.shop-btn').tap();
  const strip = page.locator('.shop-strip');
  const mine = strip.locator('[data-drag="goldmine"]');
  const next = strip.locator('.shop-tile').nth(1);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await strip.evaluate((el) => {
      el.scrollLeft = 24;
    });
    const frame = (await mine.boundingBox())!;
    const coin = (await mine.locator('.shop-currency').boundingBox())!;
    expect(coin.y + coin.height / 2 - frame.y).toBeCloseTo((frame.height * 280.9) / 328, 0);
    await mine.locator('summary').tap();
    await expect(mine).toBeInViewport({ ratio: 0.99 });
    await expect(mine.locator('.shop-buy')).toBeHidden();
    await expect(mine.locator('.shop-info div')).toBeVisible();
    await mine.evaluate(async (el) => {
      const image = new Image();
      image.src = getComputedStyle(el).backgroundImage.slice(5, -2);
      await Promise.all([image.decode(), document.fonts.ready]);
    });
    await page.screenshot({ path: info.outputPath(`inspect-${width}.png`) });
    const boxes = await mine.evaluate((el) => {
      const box = (sel: string) => el.querySelector(sel)!.getBoundingClientRect();
      const tile = el.getBoundingClientRect(),
        body = box('.shop-info div'),
        toggle = box('summary');
      return {
        width: toggle.width,
        height: toggle.height,
        top: body.top - tile.top,
        cardHeight: tile.height,
        titleBottom: box('h3').bottom - tile.top,
        ratio: body.height / tile.height,
        below: body.top >= toggle.bottom - 1,
      };
    });
    expect(boxes.width).toBeGreaterThanOrEqual(44);
    expect(boxes.height).toBeGreaterThanOrEqual(44);
    expect(boxes.top).toBeCloseTo(Math.max(46, (boxes.cardHeight * 58.5) / 328), 0);
    expect(boxes.titleBottom).toBeLessThanOrEqual(boxes.top + 1);
    expect(boxes.below).toBe(true);
    expect(boxes.ratio).toBeGreaterThan(0.64);
    await next.locator('summary').tap();
    await expect(mine.locator('.shop-buy')).toBeVisible();
    await expect(strip.locator('details[open]')).toHaveCount(1);
    await expect(next).toBeInViewport({ ratio: 0.99 });
    const x = await strip.evaluate((el) => el.scrollLeft);
    await next.locator('.shop-info div').press('Escape');
    await expect(next.locator('summary')).toBeFocused();
    await expect(next.locator('.shop-buy')).toBeVisible();
    expect(await strip.evaluate((el) => el.scrollLeft)).toBe(x);
  }
});
