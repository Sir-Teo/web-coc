import { openHomeArmyEditor } from '../../scripts/open-home-army-editor.mjs';
import { expect, test, type Page } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';

async function boot(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  await useDevelopedVillage(page);
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.laboratory.level = 3;
    m.state.buildings.find((b) => b.kind === 'elixirstorage').level = 11;
    m.state.elixir = 2000000;
    m.state.gems = 1000;
    m.changed();
  });
}
async function capture(page: Page, path: string) {
  await page.getByRole('dialog').evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished));
  });
  await expect(page.locator('#toast')).toHaveCSS('opacity', '0');
  await page.screenshot({ path: `output/playtest/${path}.png` });
}
for (const viewport of [
  { width: 1440, height: 960 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 568, height: 320 },
]) {
  test(`spell research persists paid upgrades and independent timers at ${viewport.width}px`, async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize(viewport);
    await boot(page);
    await openHomeArmyEditor(page);
    await page.getByRole('button', { name: 'About Healing Spell', exact: true }).click();
    await expect(page.locator('.spell-info-body')).toContainText('615');
    await expect(page.locator('.spell-info-body')).toContainText('338.25');
    await page.locator('[data-action="research-view:heal"]').click();
    const card = page.locator('[data-research-kind="heal"]');
    await expect(card).toContainText('615 → 820');
    await expect(card).toContainText('75 000');
    await expect(card).toContainText('3h research');
    await page.locator('[data-action="research-start:heal"]').click();
    await page.locator('[data-action^="research-commit:"]').click();
    const paid = await page.evaluate(async () => {
      const m = window.__game.model;
      m.upgrade(m.laboratory.id);
      const { saveGame } = await import('/src/game/save.ts');
      await saveGame(m.state);
      return {
        researchEnd: m.state.research.end,
        labEnd: m.laboratory.upgradeEnd,
        elixir: m.state.elixir,
      };
    });
    expect(paid.elixir).toBe(1825000);
    await page.reload();
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await expect(page.locator('#loading')).toBeHidden();
    expect(
      await page.evaluate(() => {
        const m = window.__game.model;
        return {
          researchEnd: m.state.research.end,
          labEnd: m.laboratory.upgradeEnd,
          elixir: m.state.elixir,
        };
      }),
    ).toEqual(paid);
    await openHomeArmyEditor(page);
    await page.locator('[data-action="research"]').click();
    await page.locator('[data-action="research-finish"]').click();
    await page.locator('[data-action^="research-accept:"]').click();
    expect(await page.evaluate(() => window.__game.model.state.spellLevels.heal)).toBe(2);
    expect(await page.evaluate(() => window.__game.model.laboratory.upgradeEnd)).toBe(paid.labEnd);
    await expect(page.locator('[data-action="research-start:heal"]')).toContainText(
      'Requires laboratory 4',
    );
    await page.evaluate(() => {
      const m = window.__game.model;
      m.finish(m.laboratory.id);
    });
    await expect(page.locator('[data-action="research-start:heal"]')).toBeEnabled();
    await page.locator('[data-action="research-start:heal"]').scrollIntoViewIfNeeded();
    await capture(page, `spell-research-${viewport.width}-${browserName}`);
    expect(
      await page
        .locator('.research-grid')
        .evaluate((grid) =>
          [...grid.querySelectorAll<HTMLElement>('.research-tile')].every(
            (el) => el.scrollWidth <= el.clientWidth,
          ),
        ),
    ).toBe(true);
    await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
    await page.getByRole('button', { name: 'About Healing Spell', exact: true }).click();
    await expect(page.locator('.spell-info-body')).toContainText('820');
    await expect(page.locator('.spell-info-body')).toContainText('451');
    await capture(page, `spell-healing-${viewport.width}-${browserName}`);
  });

  test(`all spell details and researched army cards remain usable at ${viewport.width}px`, async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize(viewport);
    await boot(page);
    await page.evaluate(() => {
      const m = window.__game.model;
      m.state.spellLevels = { lightning: 5, heal: 5, rage: 5 };
      m.changed();
    });
    await openHomeArmyEditor(page);
    for (const [kind, name, expected] of [
      ['lightning', 'Lightning Spell', ['270', '0.1 s', 'Town Halls']],
      ['heal', 'Healing Spell', ['1,435', '789.25', '41 · every 0.3s']],
      ['rage', 'Rage Spell', ['+170%', '+3.5 tiles/s', '18s', '50%']],
    ] as const) {
      const about = page.getByRole('button', { name: `About ${name}`, exact: true });
      await about.scrollIntoViewIfNeeded();
      await expect(about.locator('..')).toContainText('★5');
      await about.click();
      for (const value of expected)
        await expect(page.locator('.spell-info-body')).toContainText(value);
      await page.getByRole('dialog').evaluate(async (el) => {
        await Promise.all(el.getAnimations().map((a) => a.finished));
      });
      const research = page.locator(`[data-action="research-view:${kind}"]`);
      await research.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await expect(research).toBeInViewport({ ratio: 1 });
      expect((await research.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      expect(
        await page.locator('.spell-info-body').evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      await page.locator('.modal-body').evaluate((el) => {
        el.scrollTop = 0;
      });
      await capture(page, `spell-${kind}-max-${viewport.width}-${browserName}`);
      await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
      await expect(about).toBeFocused();
    }
  });
}

test.describe('phone Dark Spell research', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('Poison research displays and checks the same Dark Elixir it charges', async ({ page }) => {
    await boot(page);
    const cost = await page.evaluate(async () => {
      const { makeBuilding } = await import('/src/game/model.ts');
      const { model: m, hud } = window.__game;
      m.townhall!.level = 8;
      m.laboratory!.level = 6;
      m.state.buildings.push(makeBuilding(m.state.nextId++, 'darkspellfactory', 38, 30, 1));
      m.state.dark = 0;
      m.state.elixir = 1_000_000;
      m.changed();
      hud.show('research');
      return m.researchCost('poison');
    });
    expect(cost).toBeGreaterThan(0);
    const stats = page.locator('[data-research-kind="poison"] .research-stats');
    await expect(stats).toContainText('Up to 90 DPS · 26% slower');
    await expect(stats).toContainText('Up to 115 DPS · 30% slower');
    const research = page.locator('[data-action="research-start:poison"]');
    await expect(research).toHaveAccessibleName(/Dark elixir/);
    await research.tap();
    await page.locator('[data-action^="research-commit:"]').tap();
    await expect(page.locator('.shortfall-body')).toContainText(
      `Buy the missing ${cost.toLocaleString('en-US')} Dark Elixir?`,
    );
    await page.locator('.shortfall-body [data-action="close"]').tap();
    expect(
      await page.evaluate(() => {
        const { state } = window.__game.model;
        return { research: state.research, dark: state.dark, elixir: state.elixir };
      }),
    ).toEqual({ research: undefined, dark: 0, elixir: 1_000_000 });

    await page.evaluate((amount) => {
      const { model, hud } = window.__game;
      model.state.elixir = 0;
      model.state.dark = amount;
      model.changed();
      hud.show('research');
    }, cost);
    await expect(research).toBeEnabled();
    await research.tap();
    await page.locator('[data-action^="research-commit:"]').tap();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const { state } = window.__game.model;
          return { kind: state.research?.kind, dark: state.dark, elixir: state.elixir };
        }),
      )
      .toEqual({ kind: 'poison', dark: 0, elixir: 0 });
  });
});
