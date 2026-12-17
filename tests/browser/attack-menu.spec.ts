import { expect, test, type Page } from '@playwright/test';
import { openVillage } from './open-village';

test.use({
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
  viewport: { width: 390, height: 844 },
});
const mode = (page: Page, name: string) => page.getByRole('tab', { name, exact: true });

async function open(page: Page, th: number) {
  await openVillage(page, 'tap');
  await page.evaluate(async (th) => {
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    const m = window.__game.model;
    m.state.nativeCampaign = freshNativeCampaign();
    m.townhall!.level = th;
    m.clearArmy();
    m.changed();
  }, th);
  await page.locator('.attack-btn').tap();
}

test('Attack tabs share progress and return to the scouted lesson before starting with an empty camp', async ({
  page,
}, info) => {
  await open(page, 4);
  const list = mode(page, 'Multiplayer'),
    map = mode(page, 'Single Player'),
    practice = mode(page, 'Practice');
  await expect(page.getByRole('tab')).toHaveCount(3);
  await list.focus();
  await list.press('ArrowRight');
  await expect(map).toBeFocused();
  await expect(page.locator('.goblin-route')).toBeVisible();
  await map.press('ArrowRight');
  await expect(practice).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: 'Practice' })).toBeVisible();
  await expect(page.locator('.lesson-card')).toHaveCount(19);
  await expect(page.locator('.lesson-attack:enabled')).toHaveCount(1);
  await expect(page.locator('.lesson-summary')).toContainText('0 / 19');
  await expect(page.locator('.lesson-summary h2')).toHaveText('Practice');
  await expect(page.locator('.lesson-description')).toContainText('Hone your skills');
  const giantIcons = page.locator('#campaign-stage-90 .lesson-army img');
  expect(await giantIcons.evaluateAll((icons) => icons.map((i) => i.getAttribute('alt'))))
    .toEqual(['Giant', 'Wall Breaker', 'Goblin']);
  await expect(page.locator('#campaign-stage-91 .lesson-attack')).toBeDisabled();
  await page.evaluate(async () => {
    const art = [
      'attack-menu-card',
      'attack-menu-play',
      'attack-menu-locked',
      'attack-menu-troops',
    ].map((key) => {
      const img = new Image();
      img.src = '/assets/hud-native/v19/' + key + '.png';
      return img;
    });
    await Promise.all(
      [
        ...art,
        ...document.querySelectorAll<HTMLImageElement>('.lesson-card:nth-of-type(-n+5) img'),
      ].map((img) => img.decode()),
    );
  });
  await page.screenshot({ path: info.outputPath('lessons.png') });
  const scout = page.getByRole('button', { name: 'Scout Whirl Power' });
  await scout.tap();
  await expect(page.locator('.campaign-scout h2')).toHaveText('Whirl Power');
  await page.getByRole('button', { name: 'Back to campaign' }).tap();
  await expect(scout).toBeFocused();
  await expect(scout).toBeInViewport();
  await practice.press('Home');
  await expect(list).toBeFocused();
  await list.press('End');
  await expect(scout).toBeInViewport();
  await page.getByRole('button', { name: 'Attack · Giant Smash' }).tap();
  await expect(page.locator('.practice-guide')).toContainText('Deploy a Giant');
  expect(await page.locator('#deployment-cards .troop-card').evaluateAll((cards) =>
    cards.map((card) => card.getAttribute('data-action'))))
    .toEqual(['troop:giant', 'troop:wallbreaker', 'troop:goblin']);
  const army = await page.evaluate(() => {
    const m = window.__game.model;
    return [m.state.army.giant, m.battle!.remaining.giant, m.battle!.fixedArmy];
  });
  expect(army).toEqual([0, 13, true]);
});

test('Attack and Practice controls fit short, narrow and large viewports', async ({
  page,
}, info) => {
  await open(page, 3);
  await mode(page, 'Practice').tap();
  await expect(page.locator('.lesson-description')).toContainText('Town Hall 4');
  await expect(page.locator('.lesson-attack:enabled')).toHaveCount(0);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall!.level = 13;
    m.state.nativeCampaign!.stars[1] = 3;
    m.state.nativeCampaign!.stars[90] = 2;
    m.state.nativeCampaign!.stars[152] = 1;
    m.state.nativeCampaign!.remaining[90] = { gold: 101, elixir: 87, dark: 0 };
    hud.render();
  });
  await expect(page.locator('.goblin-score')).toHaveText('3 / 270');
  await expect(page.locator('.lesson-summary')).toContainText('2 / 19');
  await expect(page.locator('#campaign-stage-90 [data-campaign-loot="gold"]')).toHaveText('101');
  await expect(page.locator('#campaign-stage-90 .campaign-star.earned')).toHaveCount(2);
  await expect(page.locator('.lesson-attack:enabled')).toHaveCount(19);
  await expect(page.locator('.lesson-loot [data-campaign-loot="dark"]')).toHaveCount(13);
  await expect(page.locator('#campaign-stage-96 [data-campaign-loot="dark"]')).toHaveText('1,500');
  await expect(page.locator('#campaign-stage-90 [data-campaign-loot="dark"]')).toHaveCount(0);
  await page.locator('#campaign-stage-96').scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('dark-rewards.png') });
  await page.locator('.practice-lessons').evaluate((node) => (node.scrollTop = 0));
  const lessonOrder = await page
    .locator('.lesson-card')
    .evaluateAll((nodes) => nodes.map((n) => Number(n.getAttribute('data-stage'))));
  expect(lessonOrder).toEqual([
    91, 92, 93, 94, 95, 96, 97, 153, 98, 99, 151, 100, 155, 101, 102, 103, 152, 154, 156,
  ]);
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    for (const name of ['Campaign', 'Single Player', 'Practice']) {
      if (name === 'Campaign') {
        await mode(page, 'Multiplayer').tap();
        await page.getByRole('button', { name: 'Open campaign list' }).tap();
      } else await mode(page, name).tap();
      await expect(mode(page, name === 'Campaign' ? 'Single Player' : name)).toHaveAttribute('aria-selected', 'true');
      const failures = await page.locator('.campaign-modal').evaluate((el) => {
        const errors: string[] = [];
        for (const item of el.querySelectorAll<HTMLElement>(
          '.attack-tab,.frame-button,.lesson-army,.lesson-attack,.campaign-nav>*',
        )) {
          if (!item.getClientRects().length) continue;
          if (
            item.offsetWidth < 44 ||
            item.offsetHeight < 44 ||
            item.scrollWidth > item.clientWidth + 2 ||
            item.scrollHeight > item.clientHeight + 2
          )
            errors.push(`${item.id || item.className} ${item.offsetWidth}×${item.offsetHeight} ` +
              `content ${item.scrollWidth}×${item.scrollHeight} inside ${item.clientWidth}×${item.clientHeight}`);
        }
        for (const amounts of el.querySelectorAll<HTMLElement>('.lesson-loot')) {
          if (amounts.scrollWidth > amounts.clientWidth + 1) errors.push('loot');
        }
        const list = el.querySelector<HTMLElement>('.campaign-list')!;
        if (
          list.clientHeight < 100 ||
          list.scrollWidth > list.clientWidth + 1 ||
          list.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom + 1
        )
          errors.push('list');
        return [...new Set(errors)];
      });
      expect.soft(failures, `${name} at ${width}×${height}`).toEqual([]);
      if (name === 'Practice') {
        const scroll = page.locator('.practice-lessons');
        const heading = page.locator('.lesson-summary');
        const footer = page.locator('.lesson-description');
        const first = page.locator('#campaign-stage-90');
        await expect(first.locator('.lesson-attack')).toBeInViewport({ ratio: 1 });
        const panel = (await scroll.boundingBox())!;
        const top = (await heading.boundingBox())!;
        const bottom = (await footer.boundingBox())!;
        expect(panel.y).toBeGreaterThanOrEqual(top.y + top.height - 1);
        expect(panel.y + panel.height).toBeLessThanOrEqual(bottom.y + 1);
        const overflow = await scroll.locator('.lesson-card').evaluateAll((cards) =>
          cards.filter((card) => {
            const loot = card.querySelector('.lesson-loot')!;
            const last = loot.lastElementChild!.getBoundingClientRect();
            const label = card.querySelector('small')!.getBoundingClientRect();
            return last.right > label.left + 1 || card.scrollWidth > card.clientWidth + 1;
          }).map((card) => card.id),
        );
        expect.soft(overflow, `rewards at ${width}×${height}`).toEqual([]);
      }
      if (width === 320 || width === 568 || width === 844 || width === 1440)
        await page.screenshot({ path: info.outputPath(`${name}-${width}.png`) });
      if (width === 320 && name === 'Practice') {
        await page.locator('#campaign-stage-153').scrollIntoViewIfNeeded();
        await page.screenshot({ path: info.outputPath('dark-compact.png') });
        await page.locator('.practice-lessons').evaluate((node) => (node.scrollTop = 0));
      }
    }
  }
});

for (const [th, title, prompt] of [
  [10, 'Miner Mania', 'Archer Queen'],
  [13, 'Bane of the Ring', 'Valkyries'],
] as const) {
  test(`Practice opens ${title} at Town Hall ${th} and starts its guide`, async ({ page }, info) => {
    await open(page, th - 1);
    await mode(page, 'Practice').tap();
    await expect(page.getByRole('button', { name: `Locked · ${title}` })).toBeDisabled();
    await page.evaluate((level) => {
      const { model, hud } = window.__game;
      model.townhall!.level = level;
      hud.render();
    }, th);
    const attack = page.getByRole('button', { name: `Attack · ${title}` });
    await attack.scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath('practice-' + th + '.png') });
    await page.getByRole('button', { name: `Scout ${title}` }).tap();
    await expect(page.locator('.campaign-scout h2')).toHaveText(title);
    if (th === 13) await expect(page.locator('.scout-army-section')).toContainText('9 × Hog Rider');
    await page.getByRole('button', { name: 'Back to campaign' }).tap();
    await attack.tap();
    await expect(page.locator('.practice-guide')).toContainText(prompt);
    await expect(page.locator('[data-guide-art]')).toBeHidden({ timeout: 20000 });
    const tray = page.locator('#deployment-cards');
    const action = th === 13 ? 'troop:valkyrie' : 'hero-select:queen';
    await expect(tray.locator(`[data-action="${action}"]`)).toBeInViewport({ ratio: 0.98 });
    await page.screenshot({ path: info.outputPath('guide-' + th + '.png') });
    if (th === 13) {
      await tray.evaluate((el) => (el.scrollLeft = 0));
      await page.evaluate(() => window.__game.hud.render());
      expect(await tray.evaluate((el) => el.scrollLeft)).toBe(0);
    }
    const spot = await page.evaluate(() => {
      const { model, scene } = window.__game;
      const { x, y } = model.practiceGuide!.spot!;
      return scene.screenFor(x, y);
    });
    await page.touchscreen.tap(spot.x, spot.y);
    if (th === 13) await page.touchscreen.tap(spot.x, spot.y);
    const nextCard = th === 13 ? 'hero-select:queen' : 'troop:healer';
    const next = tray.locator(`[data-action="${nextCard}"]`);
    await expect(next).toHaveClass(/selected/, { timeout: 15000 });
    await expect(next).toBeInViewport({ ratio: 0.98 });
    await page.screenshot({ path: info.outputPath('second-' + th + '.png') });
  });
}


test('Bowling with Bats keeps Castle units in the Wall Wrecker until released', async ({ page }, info) => {
  await open(page, 10);
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.state.nativeCampaign!.stars[99] = 1;
    hud.render();
  });
  await mode(page, 'Practice').tap();
  await page.getByRole('button', { name: 'Scout Bowling with Bats' }).tap();
  const section = page.locator('.scout-army-section');
  await expect(section).toContainText('2 × Giant · Level 9');
  await expect(section).toContainText(/1 × P.*A.*Level 8/);
  await expect(section.locator('.composition [aria-label^="4 P"]')).toHaveCount(1);
  await page.locator('.campaign-scout [data-action="attack:99"]').tap();
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  const tray = page.locator('#deployment-cards');
  await expect(tray.locator('[data-action="troop:giant"]')).toHaveCount(0);
  await expect(tray.locator('[data-action="troop:pekka"] .troop-count')).toHaveText('x4');
  await tray.locator('[data-action="troop:wallwrecker"]').tap();
  expect(await page.evaluate(() => window.__game.model.deploy(1, 1))).toBe(true);
  const release = tray.locator('[data-action="siege-end"]');
  await expect(release).toHaveAttribute('data-card-state', 'cargo-ready');
  await release.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('wall-wrecker.png') });
  await release.tap();
  await expect(release).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__game.model.battle!.units
    .filter((unit) => unit.kind === 'giant' || unit.kind === 'pekka')
    .map((unit) => [unit.kind, unit.level]))).toEqual([['giant', 9], ['giant', 9], ['pekka', 8]]);
  await expect(tray.locator('[data-action="troop:pekka"] .troop-count')).toHaveText('x4');
});
