import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, reducedMotion: 'reduce', viewport: { width: 844, height: 390 } });

test('unit previews play on touch and return through details to the original tile', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await openVillage(page, 'tap');
  const stock = () =>
    page.evaluate(() => {
      const { army, spells, raidLog, gems, gold, elixir, trophies } = window.__game.model.state;
      return { army, spells, raidLog, gems, gold, elixir, trophies };
    });
  const before = await stock();
  await page.locator('.village-profile').tap();
  for (const [action, kind, portrait] of [
    ['troop-info', 'swordsman', false],
    ['spell-info', 'poison', true],
    ['spell-info', 'heroic', true],
    ['roster-info', 'queen', false],
    ['roster-info', 'unicorn', true],
    ['troop-info', 'skywagon', false],
    ['spell-info', 'lightning', false],
  ] as const) {
    await page.setViewportSize(
      portrait ? { width: 390, height: 844 } : { width: 844, height: 390 },
    );
    const tile = page.locator(`.profile-overview [data-action="${action}:${kind}"]`);
    await tile.tap();
    const play = page.locator('.unit-preview');
    await expect(play).toBeInViewport({ ratio: 1 });
    const name = await page.locator('.troop-info-hero img').getAttribute('alt');
    if (kind === 'swordsman' || kind === 'poison')
      await page.screenshot({ path: info.outputPath(kind + '-details.png') });
    if (kind === 'heroic')
      await page.screenshot({ path: 'output/menu-evidence/heroic/details.png' });
    const portraitArt = play.locator('img');
    await expect(portraitArt).toBeInViewport({ ratio: 1 });
    await expect(play).toHaveAccessibleName('Watch ' + name + ' in action');
    if (kind === 'swordsman') {
      await expect(page.locator('.troop-info-hero p')).toBeInViewport({ ratio: 1 });
      await play.tap({ position: { x: 22, y: 22 } });
    } else await portraitArt.tap();
    await expect(page.locator('.battle-enemy')).toContainText(name + ' · Level 1');
    await expect(page.locator('[data-action=replay-export]')).toHaveCount(0);
    const track = await page.locator('#replay-progress').elementHandle();
    await page.evaluate(() => window.__game.model.setReplaySpeed(4));
    await page.waitForFunction(
      (delay) => (window.__game.model.replay?.time ?? 0) > delay,
      kind === 'heroic' ? 5 : 2.1,
    );
    expect(await track!.evaluate((el) => el.isConnected)).toBe(true);
    await page.locator('[data-action=replay-pause]').tap();
    await expect.poll(() => page.evaluate(() => window.__game.model.replay?.paused)).toBe(true);
    if (kind === 'heroic') {
      expect(
        await page.evaluate(() =>
          window.__game.model.battle!.nativeSpells?.some(
            (c) => c.name === 'Heroic Spell' && c.hits > 0,
          ),
        ),
      ).toBe(true);
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              window.__game.scene.children.list.filter(
                (o) => o.visible && o.texture?.key === 'heroic-spell-field',
              ).length,
          ),
        )
        .toBe(3);
      await page.screenshot({ path: 'output/menu-evidence/heroic/preview.png' });
    }
    if (kind === 'poison') {
      await expect
        .poll(() =>
          page.evaluate(() => {
            const { scene, model } = window.__game;
            const ids = new Set(
              scene.children.list
                .filter((o) => o.visible && o.getData('nativeGarrisonDefender'))
                .map((o) => o.getData('nativeGarrisonDefender')),
            );
            return model.battle!.defenders?.filter((d) => ids.has(d.id)).length;
          }),
        )
        .toBe(5);
    }
    await page.screenshot({ path: info.outputPath(kind + '.png') });
    await page.locator('[data-action=replay-restart]').tap();
    await page.waitForFunction(
      () => (window.__game.model.replay?.time ?? 0) > 0 && !window.__game.model.replay?.paused,
    );
    await page.getByRole('button', { name: 'Back to details' }).tap();
    await expect(play).toBeFocused();
    await page.locator('[data-action=panel-back]').tap();
    await expect(tile).toBeFocused();
  }
  expect(await stock()).toEqual(before);
  expect(errors).toEqual([]);
});
