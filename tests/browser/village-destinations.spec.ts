import { test, expect } from '@playwright/test';

test.use({ isMobile: true, hasTouch: true, reducedMotion: 'reduce' });

test('Battle and Build reach village tools and return to their launchers', async ({
  page,
}, info) => {
  test.setTimeout(100000);
  await page.setViewportSize({ width: 717, height: 330 });
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  const action = (key: string) => page.locator(`[data-action="${key}"]`);
  await action('skip-tutorial').tap();
  for (const [width, height] of [
    [717, 330],
    [320, 568],
    [480, 300],
    [956, 440],
    [1434, 660],
  ]) {
    await page.setViewportSize({ width, height });
    const battle = page.getByRole('button', { name: 'Battle', exact: true });
    const build = page.getByRole('button', { name: 'Build', exact: true });
    await expect(battle).toBeInViewport({ ratio: 1 });
    await expect(build).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath('home-' + width + '.png') });
    await battle.tap();
    await page.screenshot({ path: info.outputPath('battle-' + width + '.png') });
    await page.getByRole('button', { name: 'Open campaign list' }).tap();
    const preview = page.locator('[data-action="campaign-scout:0"] img');
    await expect(preview).toBeVisible();
    expect(
      await preview.evaluate(
        (img) =>
          img.getBoundingClientRect().right <=
          img.closest('.campaign-card')!.querySelector('.campaign-info')!.getBoundingClientRect()
            .left,
      ),
    ).toBe(true);
    await action('campaign-view:battle').tap();
    await page.getByRole('dialog').getByRole('button', { name: 'Battle log' }).tap();
    await expect(page.locator('[data-panel="battle-log"]')).toBeVisible();
    await action('panel-back').tap();
    await expect(page.locator('[data-panel="campaign"]')).toBeVisible();
    await action('close').tap();
    await build.tap();
    await page.screenshot({ path: info.outputPath('build-' + width + '.png') });
    for (const id of ['builders', 'research', 'heroes']) {
      const link = action('build-menu:' + id);
      await expect(link).toBeInViewport({ ratio: 1 });
      await link.tap();
      await expect(page.locator(`[data-panel="${id}"]`)).toBeVisible();
      await action('close').tap();
      await expect(link).toBeVisible();
    }
    await action('close-drawer').tap();
  }
});
