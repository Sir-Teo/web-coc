import { openHomeArmyEditor } from '../../scripts/open-home-army-editor.mjs';
import { expect, test } from '@playwright/test';

for (const viewport of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 960 },
])
  for (const upgraded of [false, true])
    test(`Siege Barracks previews explain troop stock and lifetime, upgraded=${upgraded} at ${viewport.width}`, async ({
      page,
    }) => {
      test.setTimeout(180000);
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.setViewportSize(viewport);
      await page.goto('/?lazyart');
      await page.waitForFunction(() => window.__game?.scene.artSettled);
      await page.locator('[data-action="skip-tutorial"]').click();
      await page.evaluate((upgraded) => {
        const m = window.__game.model;
        m.state.troopLevels = {
          ...m.state.troopLevels,
          siegebarracks: upgraded ? 6 : 1,
        };
        m.changed();
      }, upgraded);
      await openHomeArmyEditor(page);
      await page.evaluate(() => window.__game.game.loop.sleep());
      for (const profile of [
        {
          name: 'Siege Barracks',
          target: 'None',
          tactic: 'It releases its P.E.K.K.As first',
          facts: {
            'P.E.K.K.A stock': upgraded ? '2' : '1',
            'Wizard stock': upgraded ? '12' : '6',
            'Release order': 'P.E.K.K.As, then Wizards',
            'Spawned troop levels': 'Your P.E.K.K.A and Wizard levels',
            'Base lifetime': '30 s',
            'First release delay': '1.3 s',
            'Health loss': upgraded ? '170 HP/s' : '110 HP/s',
            'Can receive healing': 'No',
            'Attack targets': 'None',
          },
        },
      ]) {
        await page.getByRole('button', { name: `About ${profile.name}`, exact: true }).click();
        const row = (label: string) =>
          page
            .locator('.troop-stats > div')
            .filter({ has: page.getByText(label, { exact: true }) })
            .locator('dd');
        await expect(row('Favorite target')).toHaveText(profile.target);
        await expect(row('Damage per hit')).toHaveCount(0);
        await expect(row('Damage per second')).toHaveCount(0);
        await expect(row('Contact damage vs walls')).toHaveCount(0);
        const labels = await page.locator('.troop-stats dt').allTextContents();
        expect(new Set(labels).size).toBe(labels.length);
        for (const [label, value] of Object.entries(profile.facts))
          await expect(row(label)).toHaveText(value);
        if (profile.tactic)
          await expect(page.locator('.troop-tactic')).toContainText(profile.tactic);
        await page.locator('.modal').evaluate(async (el) => {
          await Promise.all(el.getAnimations().map((a) => a.finished));
        });
        expect(
          await page
            .locator('.troop-info-body')
            .evaluate((body) =>
              [...body.querySelectorAll('.troop-stats > div')].every(
                (cell) => cell.scrollWidth <= cell.clientWidth,
              ),
            ),
        ).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          viewport.width,
        );
        await page.screenshot({
          path: `output/playtest/siege-barracks-guide-${profile.name.replaceAll(' ', '-').toLowerCase()}-${upgraded}-${viewport.width}.png`,
          animations: 'disabled',
        });
        const train = page
          .locator('.troop-info-body')
          .getByRole('button', { name: 'Train troops', exact: true });
        await train.scrollIntoViewIfNeeded();
        expect((await train.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        await train.click();
        await expect(
          page.getByRole('button', { name: `About ${profile.name}`, exact: true }),
        ).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
