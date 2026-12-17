import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';
import goblinMap from '../../reference/hud/goblin-map-19.json' with { type: 'json' };

test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });

test('Trail and List share one set of villages, star counts, filters and scout destinations', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    const m = window.__game.model;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars[0] = 2;
    m.changed();
  });
  await openCampaignList(page, 'tap');
  const first = page.locator('#campaign-stage-0');
  const map = first.locator('img.campaign-map');
  await expect(map).toHaveAttribute('src', /^(blob:|data:image)/);
  const original = await map.elementHandle();
  const filter = page.locator('#campaign-filter');
  const picker = page.locator('#campaign-section');
  const mapTab = page.getByRole('tab', { name: 'Single Player' });
  const listTab = page.getByRole('button', { name: 'Open campaign list' });
  const heading = page.locator('.trail-biome-banner').first();
  const list = page.locator('.campaign-list');
  await mapTab.tap();
  await expect(mapTab).toBeFocused();
  await expect(heading).toContainText('Goblin Meadow');
  await expect(heading).toContainText('2 / 45');
  await expect(first.locator('.campaign-star.earned')).toHaveCount(2);
  await expect(first.locator('.campaign-star.empty')).toHaveCount(1);
  expect(await original!.evaluate((el) => el.isConnected)).toBe(true);
  await expect(page.locator('.campaign-card')).toHaveCount(90);
  await expect(filter.locator('option[value="all"]')).toHaveText('All villages · 90');
  await filter.selectOption('stars');
  await expect(heading).toContainText('2 / 45');
  await filter.selectOption('done');
  await expect(page.locator('.trail-biome-banner')).toHaveCount(0);
  await expect(list.locator('.campaign-empty')).toBeVisible();
  await picker.selectOption('40');
  const scout = page.locator('[data-action="campaign-scout:40"]');
  await expect(scout).toBeFocused();
  await scout.tap();
  await page.getByRole('button', { name: 'Back to campaign' }).tap();
  await expect(scout).toBeFocused();
  await expect(list).toHaveClass(/campaign-trail-map/);
  await listTab.tap();
  await expect(page.locator('.campaign-card')).toHaveCount(156);
  await expect(scout).toBeInViewport();
  await expect(page.locator('.trail-biome-banner')).toHaveCount(0);
  await mapTab.tap();
  await expect(scout).toBeInViewport();
  for (const [width, height] of [
    [320, 480],
    [568, 320],
    [390, 844],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    const metrics = await page.locator('.campaign-modal').evaluate((el) => {
      const pane = el.querySelector('.campaign-list')!;
      const rect = pane.getBoundingClientRect();
      const frame = el.getBoundingClientRect();
      return {
        overflows: [
          ...el.querySelectorAll(
            '.campaign-summary, .campaign-mode-actions button, .campaign-nav, .campaign-list, .trail-biome-banner',
          ),
        ].some((item) => item.scrollWidth > item.clientWidth + 1),
        iconsFit: [...el.querySelectorAll('.campaign-mode-actions .village-icon')].every(
          (icon) =>
            icon.getBoundingClientRect().width <= 40 && icon.getBoundingClientRect().height <= 40,
        ),
        fits: rect.height >= 100 && rect.bottom <= frame.bottom + 1,
        starsFit: [...pane.querySelectorAll<HTMLElement>('.campaign-star')]
          .slice(0, 3)
          .every(
            (star) =>
              star.getBoundingClientRect().width >= 12 &&
              getComputedStyle(star).backgroundImage.includes(
                star.classList.contains('earned') ? 'goblin-star.png' : 'goblin-empty.png',
              ),
          ),
      };
    });
    expect(metrics, String(width)).toEqual({
      overflows: false,
      iconsFit: true,
      fits: true,
      starsFit: true,
    });
  }
});

test('Goblin map uses the recorded route, loads nearby strips and supports direct attacks', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    const m = window.__game.model;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.army.swordsman = 8;
    m.changed();
  });
  await openCampaignList(page, 'tap');
  await page.screenshot({ path: info.outputPath('campaign-list.png') });
  await page.getByRole('tab', { name: 'Single Player' }).tap();
  const route = page.locator('.goblin-route');
  await expect(route.locator('.goblin-terrain')).toHaveCount(5);
  const loaded = route.locator('img[data-route-src][src]');
  await expect(loaded.first()).toBeVisible();
  expect(await loaded.count()).toBeLessThan(8);
  const pins = route.locator('.trail-node[data-campaign-family="goblin"]');
  await expect(pins).toHaveCount(90);
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [568, 320],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator('#campaign-filter').selectOption('open');
    await page.locator('#campaign-filter').selectOption('all');
    await expect(page.locator('[data-action="campaign-scout:0"]')).toBeInViewport({ ratio: 0.99 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.querySelectorAll<HTMLImageElement>('[data-route-src][src]')].map((img) =>
          img.decode(),
        ),
      );
    });
    await page.screenshot({ path: info.outputPath(`route-${width}.png`) });
    const report = await pins.evaluateAll((nodes, map) => {
      const boxes = nodes.map((node) => node.querySelector('button')!.getBoundingClientRect());
      const names = nodes.map((node) => node.querySelector('h3')!.getBoundingClientRect());
      const pane = nodes[0].closest('.campaign-list')!.getBoundingClientRect();
      const headers = [
        ...nodes[0].closest('.campaign-list')!.querySelectorAll('.trail-biome-banner'),
      ].map((el) => el.getBoundingClientRect());
      const errors: string[] = [];
      // The biome headings interrupt the vertical route. Accumulate only the
      // terrain underneath them before comparing each center to sc/map.sc.
      const region = new Map<string, { rect: DOMRect; offset: number }>();
      let offset = 0;
      for (const strip of nodes[0].closest('.campaign-list')!.querySelectorAll<HTMLElement>('.goblin-terrain')) {
        const rect = strip.getBoundingClientRect();
        region.set(strip.style.gridRowStart, { rect, offset });
        offset += rect.height;
      }
      const hits = (a: DOMRect, b: DOMRect) =>
        a.left < b.right && a.top < b.bottom && a.right > b.left && a.bottom > b.top;
      boxes.forEach((box, i) => {
        const row = (nodes[i] as HTMLElement).style.getPropertyValue('--route-row').trim();
        const strip = region.get(row)!;
        const scale = strip.rect.width / map.width;
        const x = box.left + box.width / 2 - strip.rect.left;
        const y = box.top + box.height / 2 - strip.rect.top + strip.offset;
        if (Math.abs(x - map.pins[i][0] * scale) > 1 || Math.abs(y - map.pins[i][1] * scale) > 1)
          errors.push(`pin ${i + 1} misplaced`);
        if (box.width < 44 || box.height < 44 || box.left < pane.left || box.right > pane.right)
          errors.push(`pin ${i + 1} clipped`);
        if (names[i].left < pane.left || names[i].right > pane.right)
          errors.push(`name ${i + 1} clipped`);
        if (headers.some((b) => hits(names[i], b) || hits(box, b)))
          errors.push(`banner overlaps ${i + 1}`);
        if (boxes.some((b, j) => i !== j && hits(box, b))) errors.push(`pin ${i + 1} overlap`);
        if (names.some((n, j) => i !== j && hits(names[i], n)))
          errors.push(`name ${i + 1} overlap`);
      });
      return errors;
    }, { width: goblinMap.width, pins: goblinMap.pins });
    expect.soft(report, String(width)).toEqual([]);
  }
  const picker = page.locator('#campaign-section');
  await expect(page.locator('.goblin-score')).toHaveText('0 / 270');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-action="campaign-scout:0"]').tap();
  await expect(page.locator('[data-route-loot="gold"]')).toHaveText('500');
  await expect(page.locator('[data-route-loot="dark"]')).toHaveCount(0);
  await expect(page.locator('.goblin-warning')).toHaveCount(0);
  await expect(page.locator('.goblin-total b')).toHaveText('0 / 270');
  await page.screenshot({ path: info.outputPath('payback.png') });
  await page.getByRole('button', { name: 'Scout selected village' }).tap();
  await expect(page.locator('.campaign-scout h2')).toHaveText('Payback');
  await page.getByRole('button', { name: 'Back to campaign' }).tap();
  await expect(page.locator('[data-action="campaign-scout:0"]')).toBeFocused();
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.state.nativeCampaign!.stars.fill(1);
    model.state.nativeCampaign!.remaining[89] = { gold: 38000, elixir: 1234, dark: 570 };
    hud.render();
  });
  await expect(page.locator('.goblin-score')).toHaveText('90 / 270');
  await picker.selectOption('89');
  await expect(page.locator('[data-route-loot="gold"]')).toHaveText('38,000');
  await expect(page.locator('[data-route-loot="dark"]')).toHaveText('570');
  await expect(page.locator('[data-action="campaign-scout:89"]')).toBeFocused();
  await expect(page.locator('[data-action="campaign-scout:89"]')).toBeInViewport();
  await expect(route.locator('[data-route-src$="route-14.webp"]')).toHaveAttribute(
    'src',
    /route-14/,
  );
  await expect(page.locator('.goblin-warning')).toContainText('At least Town Hall level 15');
  await page.screenshot({ path: info.outputPath('last-goblin.png') });
  await picker.selectOption('90');
  await expect(page.locator('#campaign-stage-90')).toBeInViewport();
  await expect(page.getByRole('tab', { name: 'Practice' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.getByRole('tab', { name: 'Single Player' }).tap();
  await picker.selectOption('103');
  await expect(page.getByRole('dialog', { name: 'Campaign' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Single Player' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('#campaign-stage-103')).toBeInViewport();
  await page.getByRole('tab', { name: 'Single Player' }).tap();
  await page.setViewportSize({ width: 568, height: 320 });
  await picker.selectOption('0');
  await page.screenshot({ path: info.outputPath('compact-selected.png') });
  const attack = page.locator('#campaign-stage-0 [data-action="attack:0"]');
  await expect(attack).toBeInViewport({ ratio: 0.99 });
  await attack.tap();
  await expect(page.locator('.battle-enemy h2')).toHaveText('Payback');
});

test('Single Player displays the recommended level without locking the raid', async ({ page, browserName }) => {
  const out = 'output/menu-evidence/goblin-map';
  await page.setViewportSize({ width: 390, height: 844 });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    const { model } = window.__game;
    model.townhall!.level = 14;
    model.state.nativeCampaign = freshNativeCampaign();
    model.state.nativeCampaign.stars.fill(3);
    model.state.army.swordsman = 8;
    model.changed();
  });
  await page.locator('.attack-btn').tap();
  await page.getByRole('tab', { name: 'Single Player' }).tap();
  const picker = page.locator('#campaign-section');
  const warning = page.locator('.goblin-warning');
  const scout = page.getByRole('button', { name: 'Scout selected village' });
  const attack = page.locator('[data-action="attack:89"]');
  await expect(page.locator('.goblin-total b')).toHaveText('270 / 270');
  for (const [width, height] of [[320, 480], [568, 320], [844, 390], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await picker.selectOption('89');
    await expect(warning).toContainText('At least Town Hall level 15 is recommended for this fight.');
    await expect(page.locator('[data-route-loot="gold"]')).toHaveText('2,500,000');
    await expect(page.locator('[data-route-loot="dark"]')).toHaveText('25,000');
    await expect(attack).toBeEnabled();
    await expect(attack).toBeInViewport({ ratio: 0.99 });
    await expect(scout).toBeInViewport({ ratio: 0.99 });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${out}/level-15-${width}-${browserName}.png` });
    const failures = await page.locator('.campaign-modal').evaluate((el) => {
      const errors: string[] = [];
      for (const item of el.querySelectorAll<HTMLElement>(
        '.goblin-heading,.goblin-available,.goblin-warning,.goblin-rewards strong,[data-route-loot]',
      )) {
        if (item.scrollWidth > item.clientWidth + 1 || item.scrollHeight > item.clientHeight + 1)
          errors.push(item.textContent!.trim());
      }
      const title = el.querySelector('.goblin-total span')!;
      const amount = el.querySelector('.goblin-total b')!;
      if (title.getClientRects().length) {
        const label = document.createRange(), value = document.createRange();
        label.selectNodeContents(title);
        value.selectNodeContents(amount);
        if (label.getBoundingClientRect().right + 1 > value.getBoundingClientRect().left)
          errors.push('star count overlap');
      }
      return errors;
    });
    expect.soft(failures, String(width)).toEqual([]);
  }
  await scout.focus();
  const original = await scout.elementHandle();
  await page.evaluate(() => window.__game.hud.render());
  expect(await original!.evaluate(el => el.isConnected)).toBe(true);
  await expect(scout).toBeFocused();
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.townhall!.level = 15;
    hud.render();
  });
  await expect(warning).toHaveCount(0);
  await expect(scout).toBeFocused();
  await expect(attack).toBeEnabled();
  await attack.tap();
  await expect(page.locator('.battle-enemy h2')).toHaveText("M.O.M.M.A's Madhouse");
});
