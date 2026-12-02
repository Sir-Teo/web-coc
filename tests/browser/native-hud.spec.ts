import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

type Layout = { export: string; firstFrame: { name: string; matrix: number[][] }[] };
const nativeLayouts: Layout[] = readFileSync('reference/hud/screen-layouts.jsonl', 'utf8')
  .trim()
  .split('\n')
  .map((row) => JSON.parse(row));

for (const width of [390, 1440]) {
  test(`original HUD artwork keeps Attack, Shop and Settings usable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    await page.goto('/?lazyart');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('[data-action="skip-tutorial"]').click();
    const attack = page.getByRole('button', { name: 'Attack!', exact: true });
    await expect(attack).toBeVisible();
    for (const [selector, dimensions] of [
      ['.native-shop-icon', [104, 83]],
      ['.native-settings-art', [67, 69]],
    ] as const) {
      const image = page.locator(selector);
      await expect(image).toHaveAttribute('alt', '');
      expect(
        await image.evaluate(async (el: HTMLImageElement) => {
          await el.decode();
          return [el.naturalWidth, el.naturalHeight];
        }),
      ).toEqual(dimensions);
      const fits = await image.evaluate((el) => {
        const image = el.getBoundingClientRect(),
          button = el.closest('button')!.getBoundingClientRect();
        return (
          image.left >= button.left &&
          image.top >= button.top &&
          image.right <= button.right &&
          image.bottom <= button.bottom
        );
      });
      expect(fits).toBe(true);
    }
    // The Settings texture has asymmetric source bounds. Keep its proportions inside
    // the responsive button, including when the button has a square touch target.
    await expect(page.locator('.native-settings-art')).toHaveCSS('object-fit', 'contain');
    const image = attack.locator('img');
    await expect
      .poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth))
      .toBe(90);
    expect(
      await attack.evaluate(async (button) => {
        const style = getComputedStyle(button);
        const face =
          style.backgroundImage === 'none' ? style.borderImageSource : style.backgroundImage;
        const url = face.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
        if (!url) return null;
        const image = new Image();
        image.src = url;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }),
    ).toEqual([125, 123]);
    const layout = await attack.evaluate((button) => {
      const box = button.getBoundingClientRect();
      const image = button.querySelector('img')!.getBoundingClientRect();
      const label = button.querySelector('span')!.getBoundingClientRect();
      return {
        target: Math.min(box.width, box.height),
        overlap: image.bottom > label.top,
        imageVisible: image.top >= 0 && image.left >= 0 && image.right <= innerWidth,
      };
    });
    expect(layout.target).toBeCloseTo(width === 390 ? 75 : 123 * 1.12, 1);
    expect(layout).toMatchObject({
      overlap: false,
      imageVisible: true,
    });
    await page.addStyleTag({
      content: '* { animation: none !important; transition: none !important; }',
    });
    await page.screenshot({ path: `output/playtest/native-campaign-hud-${width}.png` });
    await attack.click();
    await expect(page.getByRole('dialog', {name:'Multiplayer'})).toBeVisible();
    await page.getByRole('button', {name:'Single Player', exact:true}).click();
    await expect(page.getByRole('dialog', { name: 'Single Player' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Scout Payback' })).toBeVisible();
    const map = page.getByRole('region', { name: 'Single Player map' });
    await expect(map.getByRole('button')).toHaveCount(90);
    await expect(page.locator('.goblin-map-header')).toContainText('0/270');
    const pin = map.getByRole('button', { name: 'Select Payback, 0 of 3 stars' });
    const terrain = await map.locator('.goblin-map-canvas').elementHandle();
    await pin.click();
    await expect(pin).toHaveAttribute('aria-pressed', 'true');
    expect(await terrain!.evaluate(el => el.isConnected)).toBe(true);
    await expect(map.getByRole('button', { name: 'Attack Payback' })).toBeInViewport();
    await expect(page.locator('.map-loot-readout b')).toHaveText(['500', '500']);
    const scout = page.getByRole('button', { name: 'Scout Payback from map', exact: true });
    await scout.click();
    await expect(page.locator('.campaign-scout-info h2')).toHaveText('Payback');
    await page.getByRole('button', { name: 'Back to campaign' }).click();
    await expect(scout).toBeFocused();
    await expect(pin).toHaveAttribute('aria-pressed', 'true');
    const locked = map.locator('.goblin-map-pin.locked').last();
    await locked.click();
    await expect(locked).toHaveAttribute('aria-pressed', 'true');
    await expect(map.locator('.map-pin-attack')).toHaveCount(0);
    await expect(page.locator('.map-loot-readout')).toContainText(/unlock/i);
    const lastOffset = await map.evaluate(el => el.scrollTop);
    await page.getByRole('button', { name: 'Practice', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Practice' })).toBeVisible();
    await expect(page.locator('.campaign-card')).toHaveCount(17);
    await page.getByRole('button', { name: 'Multiplayer', exact: true }).click();
    await expect(page.getByRole('button', { name: /Find a Match for/ })).toBeEnabled();
    await page.getByRole('button', { name: 'Single Player', exact: true }).click();
    expect(await map.evaluate(el => el.scrollTop)).toBe(lastOffset);
    await expect(locked).toHaveAttribute('aria-pressed', 'true');
    await expect(locked).toBeInViewport();
    await page.getByRole('button', { name: 'List', exact: true }).click();
    await expect(map).toHaveCount(0);
    await page.getByRole('button', { name: 'Trail map', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Trail map', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-action="campaign-view:map"]').click();
    await expect(locked).toBeInViewport();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    await expect(page.locator('.drawer-sheet')).toBeVisible();
    await page.locator('[data-action="close-drawer"]').click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Settings', exact: true })).toBeVisible();
  });
}

test('the six landscape Home controls share the native corner origins', async ({ page }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-action="skip-tutorial"]').click();
  const slots = [
    ['.attack-btn', 'ui_bottom_left', 'button_fight'],
    ['.train-add', 'ui_bottom_left', 'train_craft'],
    ['.left-tools [data-action="battle-log"]', 'ui_top_left', 'battle_log'],
    ['.shop-btn', 'ui_bottom_right', 'button_shop'],
    ['.native-edit-btn', 'ui_bottom_right', 'button_edit'],
    ['.native-settings-btn', 'ui_bottom_right', 'button_settings'],
  ] as const;
  for (const [width, height] of [
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    const shop = (await page.locator('.shop-btn').boundingBox())!;
    const scale = shop.width / 121;
    // The group origin is the safe content edge, independently of its child transforms.
    const frame = await page.locator('.right-tools.home-tools').boundingBox();
    const left = await page.locator('.bottom-left').evaluate(el => el.getBoundingClientRect().left);
    const originLeft = left - 12 * scale;
    for (const [selector, parent, slot] of slots) {
      const clip = nativeLayouts.find((c) => c.export === parent)!;
      const { matrix } = clip.firstFrame.find((n) => n.name === slot)!;
      const box = (await page.locator(selector).boundingBox())!;
      // Attack and Shop plate crops have a half-unit bias on each axis.
      const crop = selector === '.shop-btn' || selector === '.attack-btn' ? 0.5 * scale : 0;
      const ox = box.x + box.width / 2 + crop;
      const oy = box.y + box.height / 2 + crop;
      const cornerX = parent.endsWith('right') ? frame!.x : originLeft;
      const cornerY = parent.includes('bottom') ? frame!.y : 0;
      expect(Math.abs(ox - cornerX - matrix[0][2] * scale), slot + ' x').toBeLessThan(0.25);
      expect(Math.abs(oy - cornerY - matrix[1][2] * scale), slot + ' y').toBeLessThan(0.25);
    }
  }
});

test('Classic Home artwork matches the two published phone frames', async ({ page }) => {
  const reference = JSON.parse(readFileSync('reference/hud/classic-home-frame.json', 'utf8'));
  const selectors = {
    attack: '.attack-btn', shop: '.shop-btn', settings: '.native-settings-art',
    edit: '.native-edit-btn img', train: '.train-add img', log: '.left-tools [data-action="battle-log"] img',
    builder: '.status-chips [data-action="builders"]', chief: '.xp-star-svg',
    xp: '.player-xp-track', leaderboard: '.home-leaderboard img', shield: '.home-shield-art',
  };
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  for (const frame of reference.frames) {
    const [width, height] = frame.viewport;
    await page.setViewportSize({ width, height });
    for (const [key, selector] of Object.entries(selectors)) {
      if (!frame.centers[key]) continue;
      const box = (await page.locator(selector).boundingBox())!;
      const center = [box.x + box.width / 2, box.y + box.height / 2];
      center.forEach((v, i) => expect(Math.abs(v - frame.centers[key][i]), frame.name + ' ' + key).toBeLessThan(2));
      if (frame.artSizes[key]) {
        [box.width, box.height].forEach((v, i) => expect(Math.abs(v - frame.artSizes[key][i]), key).toBeLessThan(1));
      }
    }
  }
});

async function checkLabelInk(page: Page, name: string, expected: number[], style?: string) {
  const [left, top, w, h] = expected;
  const pad = 3;
  const clip = { x: left - pad, y: top - pad, width: w + 2 * pad, height: h + 2 * pad };
  const screenshot = await page.screenshot({ clip, scale: 'css', style });
  const { data, info } = await sharp(screenshot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const xs: number[] = [], ys: number[] = [];
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * info.channels;
      const min = Math.min(data[i], data[i + 1], data[i + 2]);
      if (min <= 178 || Math.max(data[i], data[i + 1], data[i + 2]) - min >= 57) continue;
      xs.push(x + clip.x);
      ys.push(y + clip.y);
    }
  }
  expect(xs.length, name).toBeGreaterThan(0);
  const actual = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs) + 1,
    Math.max(...ys) - Math.min(...ys) + 1];
  expected.forEach((value, i) => expect(Math.abs(value - actual[i]), name).toBeLessThanOrEqual(3));
}

test('Attack, Shop and the empty shield have the printed footprint of the Classic phone frames', async ({ page }) => {
  const { frames } = JSON.parse(readFileSync('reference/hud/classic-home-frame.json', 'utf8'));
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    delete window.__game.model.state.magicShield;
    window.__game.model.changed();
  });
  await expect(page.locator('.home-shield-art')).toHaveText('None');
  await page.evaluate(() => document.fonts.ready);
  for (const frame of frames) {
    const [width, height] = frame.viewport;
    await page.setViewportSize({ width, height });
    for (const [name, expected] of Object.entries<number[]>(frame.labelInk)) {
      await checkLabelInk(page, frame.name + ' ' + name, expected);
    }
  }
});

test('the resource stack matches both four-currency Classic Home frames', async ({ page }) => {
  const { frames } = JSON.parse(readFileSync('reference/hud/classic-home-frame.json', 'utf8'));
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => document.fonts.ready);
  type Entry = { amount: number; icon: number[]; ink: number[] };
  for (const frame of frames) {
    const [width, height] = frame.viewport;
    await page.setViewportSize({ width, height });
    await page.evaluate((wallet: Record<string, Entry>) => {
      const m = window.__game.model;
      m.townhall!.level = 16;
      for (const kind of ['gold', 'elixir', 'dark', 'gems'] as const) m.state[kind] = wallet[kind].amount;
      m.changed();
    }, frame.wallet);
    for (const [kind, entry] of Object.entries<Entry>(frame.wallet)) {
      const row = page.locator('.classic-wallet .resource-bar.' + kind);
      await expect(row.locator('.resource-amount')).toHaveText(entry.amount.toLocaleString('en-US').replaceAll(',', ' '));
      const icon = (await row.locator('.resource-icon').boundingBox())!;
      [icon.x, icon.y, icon.width, icon.height].forEach((v, i) =>
        expect(Math.abs(v - entry.icon[i]), frame.name + ' ' + kind).toBeLessThan(1));
      // Bare scenery shows through the original gem track. Isolate the white
      // glyphs so a bright patch of grass cannot become part of the amount.
      await checkLabelInk(page, frame.name + ' ' + kind, entry.ink,
        '.classic-wallet .resource-bar { background-color: black !important; } .classic-wallet .resource-fill { visibility: hidden; }');
    }
    const plus = (await page.locator('.wallet-plus-art').boundingBox())!;
    [plus.x, plus.y, plus.width, plus.height].forEach((v, i) =>
      expect(Math.abs(v - frame.gemPlus[i]), 'gem plus').toBeLessThan(1));
  }
});

test('Dark Elixir inserts a row and each storage meter follows the current balance', async ({ page }) => {
  await page.setViewportSize({width: 956, height: 440});
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  const gems = page.locator('.resource-bar.gems .resource-icon');
  const meter = page.locator('.resource-bar.gold .resource-fill');
  await expect(page.locator('.resource-bar.dark')).toHaveCount(0);
  const before = (await gems.boundingBox())!;
  await page.evaluate(() => {
    const m = window.__game.model;
    m.townhall!.level = 7;
    m.state.gold = m.resourceCap('gold');
    m.changed();
  });
  await expect(page.locator('.resource-bar.dark')).toBeVisible();
  expect((await gems.boundingBox())!.y - before.y).toBeCloseTo(58 * 440 / 768, 1);
  await expect(meter).toHaveCSS('background-position', '0% 0%');
  await expect(page.locator('.resource-bar.gold')).toHaveClass(/full/);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gold = Math.floor(m.resourceCap('gold') / 2);
    m.changed();
  });
  // Frame 100 in the 10-column sheet, at the beginning of the eleventh row.
  await expect(meter).toHaveCSS('background-position', /0% 52\.63/);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.gold = 0;
    m.townhall!.level = 6;
    m.state.dark = 12;
    m.changed();
  });
  await expect(meter).toHaveCSS('background-position', '100% 100%');
  await expect(page.locator('.resource-bar.gold')).not.toHaveClass(/full/);
  await expect(page.locator('.resource-bar.dark .resource-amount')).toHaveText('12');
  await page.evaluate(() => { window.__game.model.state.dark = 0; window.__game.model.changed(); });
  await expect(page.locator('.resource-bar.dark')).toHaveCount(0);
  expect((await gems.boundingBox())!.y).toBeCloseTo(before.y, 1);
});

test('short landscape gives painted Home button edges to their own actions', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  for (const selector of ['.attack-btn', '.shop-btn', '.native-edit-btn img', '.native-settings-art',
    '.train-add img', '.left-tools [data-action="battle-log"] img', '.xp-star-svg']) {
    const hits = await page.locator(selector).evaluate(el => {
      const box = el.getBoundingClientRect();
      return [[.5, .1], [.5, .9], [.1, .5], [.9, .5], [.5, .5]].every(([x, y]) =>
        document.elementFromPoint(box.x + x * box.width, box.y + y * box.height)?.closest('button') === el.closest('button')
      );
    });
    expect(hits, selector).toBe(true);
  }
});

test('the selected Goblin Forest pane aligns with the published support crop', async ({ page }) => {
  const reference = JSON.parse(readFileSync('reference/hud/single-player-pane.json', 'utf8'));
  await page.setViewportSize({ width: 1240, height: 665 });
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await openSinglePlayer(page);
  const pin = page.locator('[data-map-stage="1"]');
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.goblin-map-loot')).toContainText('Available loot:');
  const measurements = await page.evaluate(async () => {
    await document.fonts.ready;
    const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
    const frame = rect('.goblin-map-window');
    const viewport = document.querySelector('.goblin-map-scroll')!;
    const pin = rect('[data-map-stage="1"]');
    // Compare the same scroll position in the two still frames.
    viewport.scrollTop += pin.y + pin.height / 2 - frame.y - frame.height / 2;
    const pane = rect('.goblin-map-pane');
    const top = rect('.battle-menu-head').top;
    const bounds = (selector: string) => {
      const r = rect(selector);
      return [r.left - pane.left, r.top - top, r.width, r.height];
    };
    const center = (selector: string) => {
      const [x, y, w, h] = bounds(selector);
      return [x + w / 2, y + h / 2];
    };
    return {
      size: [pane.width, pane.bottom - top],
      mapFrame: bounds('.goblin-map-window'), score: bounds('.goblin-map-header > span'),
      loot: bounds('.goblin-map-loot'), attack: bounds('.map-pin-attack'),
      payback: center('[data-map-stage="0"] .map-pin-face'),
      goblinForest: center('[data-map-stage="1"] .map-pin-face'),
    };
  });
  expect(measurements.size).toEqual([reference.width, reference.height]);
  for (const [name, expected] of Object.entries<number[]>({ ...reference.bounds, ...reference.centers })) {
    const actual = measurements[name as keyof typeof measurements];
    expected.forEach((value, i) => expect(Math.abs(actual[i] - value), name).toBeLessThanOrEqual(4));
  }

  await expect(page.locator('.goblin-map-landmark')).toHaveCount(26);
  await expect(page.getByText('Lake of P.E.K.K.A', { exact: true })).toBeInViewport();
  await expect(page.locator('.map-pin-stars')).toHaveCount(0);
  await expect(page.locator('.practice-tab-count')).toHaveText('0/19');
  const lockedFace = page.locator('[data-map-stage="2"] .map-pin-face');
  await expect(lockedFace).toHaveCSS('opacity', '1');
  await expect(lockedFace).toHaveCSS('filter', 'none');
  await page.evaluate(async () => {
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    const model = window.__game.model;
    const progress = freshNativeCampaign();
    progress.stars[0] = 1;
    progress.stars[90] = 3;
    model.state.nativeCampaign = progress;
    model.changed();
  });
  await expect(page.locator('.goblin-map-header b')).toHaveText('1/270');
  await expect(page.locator('.practice-tab-count')).toHaveText('1/19');
  await expect(page.locator('[data-map-stage="0"] img[src$="map-star-earned.webp"]')).toHaveCount(1);
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
});

test('the paid Next label and its 1700 gold price align with the original phone scout', async ({ page }) => {
  const { widePhone } = JSON.parse(readFileSync('reference/hud/phone-raid-hud.json', 'utf8'));
  const reference = widePhone.paidNextAt844x390;
  const [width, height] = reference.viewport;
  await page.setViewportSize({ width, height });
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    const model = window.__game.model;
    model.townhall!.level = 18;
    model.state.gold = model.matchSearchCost;
    model.changed();
  });
  await page.locator('.attack-btn').click();
  await page.getByRole('button', { name: 'Find a Match for 1700 gold' }).click();
  await page.getByRole('button', { name: 'Attack!', exact: true }).click();
  const next = page.getByRole('button', { name: 'Next opponent for 1700 gold' });
  await expect(next).toBeVisible();
  await expect(page.locator('.cloud-veil')).toBeHidden();
  await page.evaluate(() => document.fonts.ready);
  await checkLabelInk(page, 'Next', reference.nextLettering);
  await checkLabelInk(page, '1700', reference.feeLettering);
});
