import { openVillage } from './open-village';
import { expect, test, type Page } from '@playwright/test';

const originalCode = 'h2m1i1x0d1x1u4x0';
async function openArmies(page: Page) {
  await openVillage(page);
  await page.evaluate(() => {
    window.__game.game.loop.sleep();
    const model = window.__game.model;
    model.clearArmy();
    model.train('swordsman', 3);
  });
  await page.locator('.train-add').click();
  await page.locator('[data-action="army-presets"]').click();
}

for (const [width, height] of [
  [390, 844],
  [844, 390],
  [1440, 960],
]) {
  test(`original-game army links preview excluded Castle and Warden settings before use at ${width}`, async ({
    page,
    browserName,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height });
    await openArmies(page);
    const progress = await page.evaluate(() => {
      const s = window.__game.model.state;
      return JSON.stringify({
        levels: s.troopLevels,
        gold: s.gold,
        elixir: s.elixir,
        dark: s.dark,
        gems: s.gems,
        heroes: s.heroes,
        king: s.king,
      });
    });
    await page
      .locator('#army-code')
      .fill(`https://link.clashofclans.com/en?action=CopyArmy&army=${originalCode}`);
    await expect(page.locator('.army-import-preview h4')).toHaveText('Shared Clash army');
    await expect(page.locator('.army-import-notes')).toContainText(
      'Clan Castle troops and spells are not used here',
    );
    await expect(page.locator('.army-import-notes')).toContainText('ground/air mode');
    const castle = page.locator('.army-import-preview .recipe-castle');
    await castle.locator('summary').click();
    await expect(castle.locator('[title="Barbarian"]')).toContainText('×1');
    await expect(castle.locator('[title="Barbarian"]')).toContainText('Barbarian');
    await expect(castle.locator('[title="Healing Spell"]')).toContainText('×1');
    await expect(castle.locator('[title="Healing Spell"]')).toContainText('Healing Spell');
    await expect(page.locator('.army-import-preview')).toContainText(
      '4 troop spaces · 0 spell spaces',
    );
    await expect(page.locator('.army-import-preview')).toContainText(
      'Grand Warden is not in this village',
    );
    expect(await page.evaluate(() => window.__game.model.state.army.swordsman)).toBe(3);
    const use = page.locator('[data-action="army-import"]');
    await expect(use).toBeEnabled();
    await page.locator('.army-import').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `output/playtest/native-army-code-${width}-${browserName}.png`,
      animations: 'disabled',
    });
    expect(
      await page.locator('.modal-body').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    expect((await use.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await use.click();
    expect(await page.evaluate(() => window.__game.model.state.army.swordsman)).toBe(4);
    expect(
      await page.evaluate(() => {
        const s = window.__game.model.state;
        return JSON.stringify({
          levels: s.troopLevels,
          gold: s.gold,
          elixir: s.elixir,
          dark: s.dark,
          gems: s.gems,
          heroes: s.heroes,
          king: s.king,
        });
      }),
    ).toBe(progress);
    await expect(page.locator('#toast')).toContainText('Clan Castle');
    expect(errors).toEqual([]);
  });
}

test('unsupported original-game entries leave the draft army intact and the field usable', async ({
  page,
}) => {
  await openArmies(page);
  await page
    .locator('#army-code')
    .fill('https://link.clashofclans.com/?action=CopyArmy&army=u1x999999');
  await expect(page.locator('.army-import-preview')).toContainText('damaged or unsupported');
  await expect(page.locator('[data-action="army-import"]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__game.model.state.army.swordsman)).toBe(3);
  await page.locator('#army-code').fill('u4x0');
  await expect(page.locator('[data-action="army-import"]')).toBeEnabled();
  await page.locator('[data-action="army-import"]').click();
  expect(await page.evaluate(() => window.__game.model.state.army.swordsman)).toBe(4);
});

test('an original code received in the application URL opens once as a preview', async ({
  page,
}) => {
  await openArmies(page);
  await page.setViewportSize({ width: 844, height: 390 });
  const url = new URL(page.url());
  url.hash = `army=${originalCode}`;
  await page.goto('about:blank');
  await page.goto(url.href);
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.evaluate(() => window.__game.game.loop.sleep());
  await expect(page.locator('#modal-title')).toHaveText('Saved Recipes');
  await expect(page.locator('.army-import-notes')).toContainText('Clan Castle');
  await expect(page.locator('.shared-panel')).toBeInViewport({ ratio: 0.98 });
  expect(new URL(page.url()).hash).toBe('');
  expect(await page.evaluate(() => window.__game.model.state.army.swordsman)).toBe(3);
});

test('a query army link is consumed once while other application flags are kept', async ({
  page,
}) => {
  await openArmies(page);
  const url = new URL(page.url());
  url.searchParams.set('army', originalCode);
  url.hash = '';
  await page.goto(url.href);
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.evaluate(() => window.__game.game.loop.sleep());
  await expect(page.locator('.army-import-preview h4')).toHaveText('Shared Clash army');
  expect(new URL(page.url()).searchParams.has('army')).toBe(false);
  expect(new URL(page.url()).searchParams.has('lazyart')).toBe(true);
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.evaluate(() => window.__game.game.loop.sleep());
  await expect(page.locator('#modal-title')).toHaveCount(0);
});

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [844, 390],
]) {
  test(`squad links show local levels, four totals and a guarded Copy action at ${width}`, async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width, height });
    await openArmies(page);
    const field = page.locator('#army-code');
    const panel = page.locator('.shared-panel');
    const strip = panel.locator('.shared-strip');
    const copy = panel.getByRole('button', { name: /Copy/ });
    const totals = panel.locator('[data-quick-capacity]');
    const snapshot = async (name: string) => {
      await panel.evaluate(async (el) => {
        await Promise.all([...el.querySelectorAll('img')].map((img) => img.decode()));
        el.closest('.army-import-preview')!.scrollIntoView({ block: 'start' });
      });
      await expect(panel).toBeInViewport({ ratio: 0.98 });
      expect(
        await page.locator('.modal-body').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      expect(
        await totals.evaluateAll((badges) =>
          badges.every((el) => {
            const digits = el.querySelector('b')!;
            return digits.scrollWidth <= digits.clientWidth + 1;
          }),
        ),
      ).toBe(true);
      expect((await copy.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await page.screenshot({
        path: `output/menu-evidence/shared-army-19/${name}-${width}-${browserName}.png`,
        animations: 'disabled',
      });
    };

    await page.locator('[data-action="preset-jump:shared"]').click();
    await field.fill('u1x206');
    await expect(copy).toBeDisabled();
    await expect(page.locator('#shared-status')).toContainText('Squad Barracks level 12');
    await expect(totals).toHaveText(['26', '0', '0', '0']);
    await page.locator('[data-action="save-shared-recipe"]').click();
    expect(
      await page.evaluate(() => window.__game.model.state.armyPresets?.[0]?.army.babydragonsquad),
    ).toBe(1);

    await field.fill('i1x0d1x1u1x0-1x1-1x6-1x7-1x11-1x12-1x188-1x195-1x206s1x1-1x2-1x5');
    await expect(strip).toHaveAttribute('data-rows', '2');
    await expect(strip.getByRole('listitem')).toHaveCount(12);
    await expect(copy).toBeDisabled();
    await expect(totals.nth(2)).toHaveText('1');
    await expect(totals.nth(3)).toHaveText('1');
    await snapshot('dense');
    expect(await page.evaluate(() => window.__game.model.state.army.swordsman)).toBe(3);

    await page.evaluate(async () => {
      const { makeBuilding } = await import('/src/game/model.ts');
      const { state } = window.__game.model;
      state.buildings.find((b) => b.kind === 'townhall')!.level = 19;
      state.buildings.push(makeBuilding(state.nextId++, 'squadbarracks', 19, 19, 12));
      state.squadLevels = { babydragonsquad: 3 };
    });
    await field.fill('u1x206-1x0');
    await expect(field).toBeFocused();
    await expect(strip).toHaveAttribute('data-rows', '1');
    await expect(strip.locator('[data-composition-kind="babydragonsquad"] small')).toHaveText('3');
    await expect(totals).toHaveText(['25', '0', '0', '0']);
    await expect(copy).toBeEnabled();
    await snapshot('single');
    await copy.click();
    expect(await page.evaluate(() => window.__game.model.state.army)).toMatchObject({
      babydragonsquad: 1,
      swordsman: 1,
    });
    expect(await page.evaluate(() => window.__game.model.armySize)).toBe(25);
    await expect(field).toHaveValue('');
  });
}

test('a link arriving during a recipe edit waits for the draft and keeps large armies scrollable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openArmies(page);
  await page.locator('[data-action="recipe-edit:0"]').click();
  await page.locator('[data-action="recipe-adjust:swordsman,1"]').click();
  const title = page.locator('#recipe-title');
  await title.fill('Keep this draft');
  const squads = Array.from({ length: 12 }, (_, i) => `1x${195 + i}`).join('-');
  const code = `u1x0-1x1-1x6-1x7-${squads}s1x1-1x2`;
  await page.evaluate((value) => {
    location.hash = 'army=' + value;
  }, code);
  await page.waitForFunction(() => !location.hash);
  await expect(title).toBeFocused();
  await expect(title).toHaveValue('Keep this draft');
  await page.locator('[data-action="recipe-commit"]').click();
  await expect(page.locator('#army-code')).toHaveValue(code);
  await expect(page.locator('.shared-panel')).toBeInViewport({ ratio: 0.98 });
  const strip = page.locator('.shared-strip');
  await expect(strip).toBeFocused();
  await expect(strip.getByRole('listitem')).toHaveCount(18);
  const last = strip.getByRole('listitem').last();
  await expect(last).not.toBeInViewport();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 0.99 });
  expect(await strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__game.model.state.armyPresets?.[0])).toMatchObject({
    name: 'Keep this draft',
    army: { swordsman: 1 },
  });
  expect(await page.evaluate(() => window.__game.model.state.army.swordsman)).toBe(3);
});

test('pasting at the foot of a short dialog reveals the roster without taking keyboard focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await openArmies(page);
  const field = page.locator('#army-code');
  await field.focus();
  await field.evaluate((input: HTMLInputElement) => {
    input.scrollIntoView({ block: 'end' });
    input.value = 'u1x0s1x5';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
  });
  await expect(field).toBeFocused();
  await expect(page.locator('.shared-panel')).toBeInViewport({ ratio: 0.98 });
  await expect(page.locator('.shared-details')).toContainText('1 troop space · 1 spell space');
  await expect(page.locator('.shared-copy')).toBeDisabled();
  expect(await page.evaluate(() => window.__game.model.state.army.swordsman)).toBe(3);
});
