import { expect, test } from '@playwright/test';
import { initialSave } from '../../src/game/model';

test.use({ hasTouch: true, isMobile: true });

for (const [width, height, level] of [[956, 440, 6], [844, 390, 7], [390, 844, 8]] as const) {
  test(`${width}×${height} Home opens the correct league state at TH${level}`, async ({ page, browserName }) => {
    await page.setViewportSize({ width, height });
    const state = initialSave();
    state.tutorial = true;
    state.buildings.find(b => b.kind === 'townhall')!.level = level;
    state.trophies = 1248;
    await page.addInitScript(save => localStorage.setItem('crown-clan-save-v1', JSON.stringify(save)), state);
    await page.goto('/?lazyart');
    await expect(page.locator('#loading')).toBeHidden({ timeout: 45000 });
    const home = page.locator('.home-leaderboard');
    await expect(home).toHaveAttribute('data-rank', level < 7 ? 'locked' : 'unranked');
    const box = (await home.locator('img').boundingBox())!;
    const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    if (width === 956) {
      expect(Math.abs(center.x - 82.33)).toBeLessThan(1);
      expect(Math.abs(center.y - 64.33)).toBeLessThan(1);
      expect(Math.abs(box.width - 36.67)).toBeLessThan(1);
      expect(Math.abs(box.height - 37.33)).toBeLessThan(1);
    }
    for (const y of [box.y + 2, center.y, box.y + box.height - 2]) {
      expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-action]')?.dataset.action,
        { x: center.x, y })).toBe('leaderboards');
    }
    await page.touchscreen.tap(center.x, center.y);
    const dialog = page.getByRole('dialog', { name: 'Leagues' });
    const ranking = dialog.getByRole('tab', { name: 'League Ranking' });
    const overview = dialog.getByRole('tab', { name: 'League Overview' });
    await expect(ranking).toBeFocused();
    await expect(dialog.getByRole('heading', { name: level < 7 ? 'Leagues unlock at Town Hall 7' : 'Unranked' })).toBeVisible();
    await expect(dialog.locator('.league-intro p')).toContainText(level < 7 ? 'Reach Town Hall 7' : 'Sign up for Ranked Battles');
    await expect(dialog.locator('.league-progression li')).toHaveCount(12);
    if (height > width) {
      const guide = (await dialog.locator('.league-guide').boundingBox())!;
      const caption = (await dialog.locator('.league-intro p').boundingBox())!;
      expect(caption.x + caption.width).toBeLessThan(guide.x);
    }
    const progression = dialog.locator('.league-progression');
    if (browserName === 'chromium') {
      const session = await page.context().newCDPSession(page);
      const area = (await progression.boundingBox())!;
      const y = area.y + area.height / 2;
      const x = area.x + area.width * .8;
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (const fraction of [.1, .25, .45]) {
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - area.width * fraction, y }] });
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await session.detach();
      await expect.poll(() => progression.evaluate(el => el.scrollLeft)).toBeGreaterThan(30);
    }
    await progression.press('End');
    await expect(dialog.locator('.league-progression li').last()).toBeInViewport();
    await ranking.press('End');
    await expect(overview).toBeFocused();
    const cards = dialog.locator('.league-card');
    await expect(cards).toHaveCount(36);
    await expect(cards.first()).toContainText('Skeleton League 1');
    await expect(cards.first()).toContainText('6 Battles / Tournament');
    await expect(cards.first().getByAltText('Shiny Ore')).toHaveCount(level >= 8 ? 1 : 0);
    if (level === 8) await expect(cards.first().locator('.league-ores')).toContainText('390');
    await dialog.locator('.league-cards').press('End');
    await expect(cards.last()).toBeInViewport();
    await expect(cards.last()).toContainText('Legend I');
    await expect(cards.last()).toContainText('8 Battles / Day');
    const modifier = cards.last().locator('summary');
    await modifier.tap();
    await expect(cards.last().locator('details ul')).toContainText("Attacking Heroes' damage and health are decreased by 20%.");
    await page.keyboard.press('Escape');
    await expect(modifier).toBeFocused();
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await overview.press('Home');
    await expect(ranking).toBeFocused();
    await overview.tap();
    await page.keyboard.press('Escape');
    await expect(home).toBeFocused();
    await home.tap();
    await expect(ranking).toBeFocused();
    await dialog.getByRole('button', { name: 'Close leagues' }).tap();
    await expect(home).toBeFocused();
    expect(await page.evaluate(() => window.__game.model.state.trophies)).toBe(1248);
    const log = page.getByRole('button', { name: 'Battle log', exact: true });
    await log.tap();
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Battle log', exact: true }).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('.level-shield').tap();
    await expect(page.locator('.league-banner')).toContainText('1,248 trophies');
  });
}
