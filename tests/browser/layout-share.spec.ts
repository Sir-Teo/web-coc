import { openSinglePlayer } from '../../scripts/open-single-player.mjs';
import { test, expect } from '@playwright/test';

test('a shared layout link opens in the layouts panel, copies into a slot and restores', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  const positions = () =>
    page.evaluate(() =>
      window.__game.model.state.buildings.map((b) => `${b.kind}@${b.x},${b.y}`).sort(),
    );
  const original = await positions();
  // A layout of this village with a Cannon and the Archer Tower (both 3×3) swapped.
  const shared = await page.evaluate(async () => {
    const { encodeLayout, layoutLink } = await import('/src/game/layout-share.ts');
    const m = window.__game.model;
    const places = m.state.buildings.map((b) => ({ kind: b.kind, x: b.x, y: b.y }));
    const cannon = places.find((p) => p.kind === 'cannon')!,
      tower = places.find((p) => p.kind === 'archertower')!;
    [cannon.x, cannon.y, tower.x, tower.y] = [tower.x, tower.y, cannon.x, cannon.y];
    return {
      link: layoutLink(location.origin, encodeLayout(m.townhallLevel, places)),
      want: places.map((p) => `${p.kind}@${p.x},${p.y}`).sort(),
      count: places.length,
    };
  });
  await page.goto(shared.link);
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#modal-title')).toHaveText('Saved layouts');
  await expect(page.locator('.layout-import-summary')).toContainText(`${shared.count} buildings`);
  // The link leaves the address, so a reload does not offer it again.
  expect(new URL(page.url()).hash).toBe('');
  const copy = page.locator('[data-action="layout-import:1"]');
  await expect(copy).toBeEnabled();
  await copy.click();
  await expect(page.locator('.layout-row').nth(1)).toContainText(
    `${shared.count} buildings stored`,
  );
  await page.screenshot({ path: `output/playtest/layout-share-390-${browserName}.png` });
  await page.locator('[data-action="layout-load:1"]').click();
  expect(await positions()).toEqual(shared.want);
  // Sharing a slot copies its link where no share sheet exists.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => void (window.__copied = text) },
      configurable: true,
    });
  });
  await page.locator('[data-action="layout-share:1"]').click();
  await expect(page.locator('#toast')).toContainText('Layout link copied');
  const copied = await page.evaluate(() => window.__copied as string);
  expect(copied).toContain('#layout=1.');
  // A pasted link that is damaged says so and offers no copy.
  await page.locator('#layout-code').fill('https://example.test/#layout=1.2.cannon%3AK');
  await expect(page.locator('.layout-import-summary')).toHaveText('This layout link is damaged.');
  await expect(copy).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  // Shared links can restore a layout without entering Edit first. Undo must
  // still reverse that restore when the player opens the Edit tools.
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Edit village layout' }).click();
  const undo = page.getByRole('button', { name: 'Undo', exact: true });
  await expect(undo).toBeEnabled();
  await undo.click();
  expect(await positions()).toEqual(original);
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  expect(await positions()).toEqual(shared.want);
  await page.screenshot({ path: `output/playtest/layout-restore-edit-390-${browserName}.png` });
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  expect(await positions()).toEqual(shared.want);
});

test('a layout link opened in a new tab offers the layout once the village loads', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  const link = await page.evaluate(async () => {
    const { layoutLink } = await import('/src/game/layout-share.ts');
    return layoutLink(location.origin, window.__game.model.layoutShareCode()!);
  });
  await page.goto('about:blank');
  await page.goto(link);
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('.layout-import-summary')).toContainText('Town Hall');
  await expect(page.locator('[data-action="layout-import:0"]')).toBeEnabled();
});

test('damaged URL escapes open a usable village and report a damaged layout', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#layout=1.2.wall%ZZAB');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#modal-title')).toHaveText('Saved layouts');
  await expect(page.locator('.layout-import-summary')).toHaveText('This layout link is damaged.');
  expect(new URL(page.url()).hash).toBe('');
  for (const button of await page.locator('[data-action^="layout-import:"]').all())
    await expect(button).toBeDisabled();
  const link = await page.evaluate(async () => {
    const { layoutLink } = await import('/src/game/layout-share.ts');
    return layoutLink(location.origin, window.__game.model.layoutShareCode()!);
  });
  await page.locator('#layout-code').fill(link);
  await expect(page.locator('[data-action="layout-import:0"]')).toBeEnabled();
  await page.locator('#layout-code').fill('https://example.test/#layout=1.2.wall%');
  await expect(page.locator('.layout-import-summary')).toHaveText('This layout link is damaged.');
  await expect(page.locator('[data-action="layout-import:0"]')).toBeDisabled();
  expect(errors).toEqual([]);
});

for (const refused of ['share', 'clipboard'] as const) {
  test(`a refused ${refused} offers a selected layout link that can still be imported`, async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('[data-action="skip-tutorial"]').click();
    await page.evaluate((refused) => {
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value:
          refused === 'share'
            ? async () => {
                throw new DOMException('Sharing is blocked', 'NotAllowedError');
              }
            : undefined,
      });
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async () => {
            throw new DOMException('Clipboard access is blocked', 'NotAllowedError');
          },
        },
      });
    }, refused);
    await page.getByRole('button', { name: 'Edit village layout', exact: true }).click();
    await page.locator('[data-action="layouts"]').click();
    await page.locator('[data-action="layout-save:0"]').click();
    await page.locator('[data-action="layout-share:0"]').click();
    await expect(page.locator('#toast')).toContainText('Copy the layout link from the field');
    const field = page.locator('#layout-code');
    await expect(field).toBeFocused();
    const link = await field.inputValue();
    const code = await page.evaluate(() => window.__game.model.layoutShareCode(0));
    expect(decodeURIComponent(new URL(link).hash)).toBe(`#layout=${code}`);
    expect(
      await field.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]),
    ).toEqual([0, link.length]);
    await page.screenshot({
      path: `output/playtest/layout-share-manual-${refused}-${browserName}.png`,
    });
    await page.locator('[data-action="layout-import:1"]').click();
    const copied = await page.evaluate(() => {
      const layouts = window.__game.model.layouts;
      return {
        imported: [...layouts[1].slots].sort((a, b) => a.id - b.id),
        saved: [...layouts[0].slots].sort((a, b) => a.id - b.id),
      };
    });
    expect(copied.imported).toEqual(copied.saved);
    await expect(field).toHaveValue('');
  });
}

test('a query layout link is consumed once while other application flags are kept', async ({
  page,
}) => {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  const code = await page.evaluate(() => window.__game.model.layoutShareCode()!);
  const url = new URL(page.url());
  url.searchParams.set('layout', code);
  await page.goto(url.href);
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.evaluate(() => window.__game.game.loop.sleep());
  await expect(page.locator('.layout-import-summary')).toContainText('Town Hall');
  expect(new URL(page.url()).searchParams.has('layout')).toBe(false);
  expect(new URL(page.url()).searchParams.has('lazyart')).toBe(true);
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.evaluate(() => window.__game.game.loop.sleep());
  await expect(page.locator('#modal-title')).toHaveCount(0);
});

test.describe('older layouts on touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('a blocked restore preserves the new building and progression after reload', async ({
    page,
  }, info) => {
    await page.clock.setFixedTime(Date.now());
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('[data-action="skip-tutorial"]').tap();
    await page.getByRole('button', { name: 'Edit village layout' }).tap();
    await page.locator('[data-action="layouts"]').tap();
    await page.locator('[data-action="layout-save:0"]').tap();
    await page.getByRole('button', { name: 'Close dialog' }).tap();

    const built = await page.evaluate(() => {
      const m = window.__game.model;
      const cannon = m.state.buildings.find((b) => b.kind === 'cannon')!;
      const { x, y } = cannon;
      m.state.obstacles = [];
      if (!m.dragTo(cannon.id, 25, 25)) throw Error('Could not move the Cannon');
      m.endEdit();
      m.townhall!.level = 5;
      m.state.gold = 4000;
      m.beginBuild('cannon');
      if (!m.place(x, y)) throw Error('Could not build on the old Cannon site');
      return m.selected;
    });
    const snapshot = () =>
      page.evaluate(() => {
        const { state } = window.__game.model;
        return {
          buildings: state.buildings,
          layouts: state.layouts,
          gold: state.gold,
          elixir: state.elixir,
          gems: state.gems,
          nextId: state.nextId,
          xp: state.xp,
          built: state.stats.built,
        };
      });
    const before = await snapshot();
    expect(before.buildings.find((b) => b.id === built)?.constructing).toBe(true);
    await page.getByRole('button', { name: 'Edit village layout' }).tap();
    await page.locator('[data-action="layouts"]').tap();
    await page.locator('[data-action="layout-load:0"]').tap();
    await expect(page.locator('#toast')).toContainText('does not fit your village any more');
    expect(await snapshot()).toEqual(before);
    await page.screenshot({
      path: info.outputPath('blocked-layout-restore.png'),
      animations: 'disabled',
    });
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    expect(await snapshot()).toEqual(before);
  });
});

test.describe('shared layouts during a raid', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('a shared layout can wait at home without blocking live deployment', async ({ page }) => {
    await page.goto('/?lazyart');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('[data-action="skip-tutorial"]').tap();
    const code = await page.evaluate(() => window.__game.model.layoutShareCode()!);
    await openSinglePlayer(page, 'tap');
    await page.locator('[data-action="attack:0"]').tap();
    await expect(page.locator('.prep-banner')).toBeVisible();
    await page.waitForFunction(() => !window.__game.scene.battleArtPending());

    await page.evaluate((code) => {
      location.hash = `layout=${code}`;
    }, code);
    await expect.poll(() => new URL(page.url()).hash).toBe('');
    await expect(page.locator('.modal')).toHaveCount(0);
    await expect(page.locator('#toast')).toContainText('Shared layout ready');
    const troop = page.locator('[data-action="troop:swordsman"]');
    await troop.tap();
    const spot = await page.evaluate(() => {
      const { model, scene, game } = window.__game;
      for (let x = 1.5; x < 44; x++)
        for (let y = 1.5; y < 44; y++) {
          if (model.deployBlocked(x, y)) continue;
          const p = scene.screenFor(x, y);
          if (
            p.y > innerHeight * 0.3 &&
            p.y < innerHeight * 0.6 &&
            document.elementFromPoint(p.x, p.y) === game.canvas
          )
            return p;
        }
      throw Error('No visible deployment point');
    });
    const count = Number((await troop.locator('.troop-count').textContent())?.slice(1));
    await page.touchscreen.tap(spot.x, spot.y);
    await expect(troop.locator('.troop-count')).toHaveText(`x${count - 1}`);
    await page.locator('[data-action="surrender"]').tap();
    await page.locator('[data-action="end"]').tap();
    await page.locator('.result-modal [data-action="home"]').tap();
    await page.getByRole('button', { name: 'Edit village layout' }).tap();
    await page.locator('[data-action="layouts"]').tap();
    await expect(page.locator('#layout-code')).toHaveValue(code);
    expect(await page.evaluate(() => window.__game.model.state.layouts ?? [])).toEqual([]);
    await page.getByRole('button', { name: 'Close dialog' }).tap();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#loading')).toBeHidden({ timeout: 20000 });
    await expect(page.locator('.modal')).toHaveCount(0);
  });
});
