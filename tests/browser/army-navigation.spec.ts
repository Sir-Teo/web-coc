import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import army from '../../reference/hud/army-19.json' with { type: 'json' };

test.use({ hasTouch: true, reducedMotion: 'reduce' });

test('the training screen keeps all three tab faces aligned while navigating and rotating', async ({
  page,
}) => {
  await openVillage(page, 'tap');
  await page.locator('.train-add').tap();
  const tabs = page.getByRole('tablist', { name: 'Army recipes' });
  const labels = army.navigation.tabs.map((t) => t.label);
  const snapshots = 'output/menu-evidence/training';
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    let first: number[] | undefined;
    for (const index of [0, 1, 2]) {
      if (index) await tabs.getByRole('tab', { name: labels[index], exact: true }).tap();
      await expect(tabs.getByRole('tab')).toHaveText(labels);
      await expect(tabs.getByRole('tab', { selected: true })).toHaveText(labels[index]);
      await expect(page.getByRole('tabpanel', { name: labels[index], exact: true })).toBeVisible();
      const header = page.locator('.training-header');
      await expect(header).toBeInViewport({ ratio: 1 });
      const { rect, issues } = await header.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const issues = [...el.querySelectorAll('button')].flatMap((control) => {
          const b = control.getBoundingClientRect();
          const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
          if (
            b.width < 44 ||
            b.height < 44 ||
            control.scrollWidth > control.clientWidth + 1 ||
            b.left < r.left ||
            b.right > r.right ||
            !control.contains(hit)
          )
            return [control.dataset.action];
          return [];
        });
        return { rect: [r.x, r.y, r.width, r.height], issues };
      });
      expect(issues, `${width} ${labels[index]}`).toEqual([]);
      first ??= rect;
      expect(rect, `${width} ${labels[index]}`).toEqual(first);
      if (width === 390 || width === 844 || width === 320)
        await page.screenshot({ path: `${snapshots}/${width}-${index}.png` });
    }
    await tabs.getByRole('tab', { name: 'Army', exact: true }).tap();
  }
});

test('Edit Army aligns the starting troops and both rows of editing buttons', async ({ page }) => {
  await openVillage(page, 'tap');
  await page.locator('.train-add').tap();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    const issues = await page.locator('.army-strip').evaluate((strip) => {
      const bounds = strip.getBoundingClientRect();
      const problems: string[] = [];
      for (const control of strip.closest('.drawer-sheet')!.querySelectorAll(
        '.army-filters input, .army-filters select, .army-tile .troop-info-button, .army-bulk button',
      )) {
        const { width, height } = control.getBoundingClientRect();
        if (width && height && Math.min(width, height) < 44) problems.push('small training control');
      }
      for (const tile of [...strip.querySelectorAll('.army-tile')].slice(0, 2)) {
        const box = tile.getBoundingClientRect();
        if (box.left < bounds.left || box.right > bounds.right + 1) problems.push('cut off card');
        const add = tile.querySelectorAll('.add-row button');
        const remove = tile.querySelectorAll('.remove-row button');
        for (const i of [0, 1]) {
          const a = add[i].getBoundingClientRect();
          const b = remove[i].getBoundingClientRect();
          if (Math.abs(a.left - b.left) > 1 || Math.abs(a.right - b.right) > 1)
            problems.push('uneven columns');
        }
      }
      return problems;
    });
    expect(issues, `${width} × ${height}`).toEqual([]);
  }
});

test('the Army save shortcut finds a free slot and never writes until a slot is chosen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openVillage(page, 'tap');
  await page.locator('.train-add').tap();
  const save = page.getByRole('button', { name: 'Save army to a slot' });
  await expect(save).toBeEnabled();
  await page.locator('[data-action="clear-army"]').tap();
  await expect(save).toBeDisabled();
  await page.locator('[data-action="train:swordsman"]').tap();
  await expect(save).toBeEnabled();
  const saved = () =>
    page.evaluate(
      () =>
        window.__game.model.state.armyPresets?.map((s) => s?.name ?? null) ?? [null, null, null],
    );
  const names: (string | null)[] = [null, null, null];
  for (let slot = 0; slot < 3; slot++) {
    await save.tap();
    await expect(page.locator(`#quick-slot-heading-${slot}`)).toBeFocused();
    expect(await saved()).toEqual(names);
    names[slot] = `Squad ${slot + 1}`;
    await page.locator(`#preset-name-${slot}`).fill(names[slot]!);
    await page.locator(`[data-action="preset-save:${slot}"]`).tap();
    await expect.poll(saved).toEqual(names);
    await page.getByRole('tab', { name: 'Army', exact: true }).tap();
  }
  await save.tap();
  await expect(page.locator('#quick-slot-heading-0')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(save).toBeFocused();
  expect(await saved()).toEqual(names);
});

test('recipe handles move drafts with the saved army, allow cancellation and support the keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const m = window.__game.model;
    m.saveArmyPreset(0, 'Original');
    for (let i = 0; i < 3; i++) m.saveArmyPreset(i, ['North', 'East', 'South'][i]);
    window.__game.hud.toast('');
  });
  await page.locator('.train-add').tap();
  await page.getByRole('tab', { name: 'Saved Recipes' }).tap();
  const names = () =>
    page.evaluate(() => window.__game.model.state.armyPresets?.map((s) => s?.name));
  const draft = (i: number) => page.locator(`#preset-name-${i}`);
  const handle = (i: number) => page.locator(`[data-reorder="${i}"]`);
  const last = page.locator('[data-action="preset-jump:2"]');
  await draft(1).fill('East draft');
  await draft(0).fill('North draft');
  const drag = async () => {
    await handle(0).hover();
    await page.mouse.down();
    await expect(handle(0)).toHaveClass(/recipe-picked/);
    await last.hover();
    await expect(last).toHaveClass(/recipe-drop/);
  };
  await drag();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(last).not.toHaveClass(/recipe-drop/);
  expect(await names()).toEqual(['North', 'East', 'South']);
  await drag();
  await page.screenshot({ path: 'output/menu-evidence/training/reorder.png' });
  await page.mouse.up();
  await expect.poll(names).toEqual(['East', 'South', 'North']);
  await expect(draft(0)).toHaveValue('East draft');
  await expect(draft(2)).toHaveValue('North draft');
  await expect(page.locator('[data-action="preset-undo:2"]')).toBeVisible();
  await handle(2).focus();
  await page.keyboard.press('Enter');
  const first = page.getByRole('button', { name: 'Move recipe to slot 1' });
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(names).toEqual(['North', 'East', 'South']);
  await expect(draft(1)).toHaveValue('East draft');
  await page.locator('[data-action="preset-undo:0"]').tap();
  await expect(draft(0)).toHaveValue('Original');
  await expect(draft(1)).toHaveValue('East draft');
});

test('touch dragging a recipe survives cancellation and saves the final order on reload', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium touch input');
  await page.setViewportSize({ width: 320, height: 568 });
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    window.__game.model.saveArmyPreset(0, 'North');
    window.__game.hud.toast('');
  });
  await page.locator('.train-add').tap();
  await page.getByRole('tab', { name: 'Saved Recipes' }).tap();
  const handle = page.locator('[data-reorder="0"]');
  const jump = page.locator('[data-action="preset-jump:2"]');
  const names = () =>
    page.evaluate(() => window.__game?.model.state.armyPresets?.map((s) => s?.name ?? null));
  await handle.scrollIntoViewIfNeeded();
  const client = await page.context().newCDPSession(page);
  const center = async (el: typeof handle) => {
    const { x, y, width, height } = (await el.boundingBox())!;
    return { x: x + width / 2, y: y + height / 2 };
  };
  for (const type of ['touchCancel', 'touchEnd'] as const) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [await center(handle)],
    });
    await expect(handle).toHaveClass(/recipe-picked/);
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [await center(jump)],
    });
    await expect(jump).toHaveClass(/recipe-drop/);
    await client.send('Input.dispatchTouchEvent', { type, touchPoints: [] });
    await expect(jump).not.toHaveClass(/recipe-drop/);
    if (type === 'touchCancel') expect(await names()).toEqual(['North', null, null]);
  }
  await client.detach();
  await expect.poll(names).toEqual([null, null, 'North']);
  await page.reload();
  await expect.poll(names).toEqual([null, null, 'North']);
});
