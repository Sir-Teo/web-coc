import { openVillage } from './open-village';
import { expect, test, type Page } from '@playwright/test';

async function stage(
  page: Page,
  army: Record<string, number>,
  spells: Record<string, number> = {},
  hero = false,
) {
  await page.setViewportSize({ width: 390, height: 844 });
  await openVillage(page);
  await page.evaluate(
    async ({ army, spells, hero }) => {
      const { makeBuilding } = await import('/src/game/model.ts');
      const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
      const { model, scene } = window.__game;
      scene.paused = true;
      model.state.obstacles = [];
      model.state.buildings = [
        makeBuilding(1, 'townhall', 36, 36, 18),
        ...(hero ? [makeBuilding(2, 'herohall', 36, 30, 1)] : []),
      ];
      model.state.army = { ...emptyArmy(), ...army };
      model.state.spells = { ...emptySpells(), ...spells };
      model.state.king = hero ? { level: 1 } : undefined;
      model.state.heroLineup = hero ? ['king'] : [];
      model.state.nextId = 100;
      model.startBattle(0, true);
      model.changed();
      scene.sync();
    },
    { army, spells, hero },
  );
}

test('selected troop and spell hints follow actual stock without replacing their cards', async ({
  page,
  browserName,
}) => {
  await stage(page, { giant: 2 }, { heal: 2, rage: 1 }, true);
  const hint = page.locator('.deploy-label');
  const giant = page.locator('[data-action="troop:giant"]');
  await giant.click();
  await expect(giant).toHaveAttribute('aria-pressed', 'true');
  await expect(giant).toHaveAttribute('data-card-state', 'selected');
  await expect(hint).toContainText('Tap or press and hold to deploy troops');
  await page.evaluate(() => {
    window.__deploymentCard = document.querySelector('[data-action="troop:giant"]');
  });
  expect(await page.evaluate(() => window.__game.model.deploy(8, 8))).toBe(true);
  await expect(giant.locator('.troop-count')).toHaveText('x1');
  expect(await page.evaluate(() => window.__game.model.deploy(9, 8))).toBe(true);
  await expect(hint).toHaveText('Giant · All deployed');
  await expect(giant).toBeDisabled();
  await expect(giant).toHaveAttribute('data-card-state', 'depleted');
  expect(
    await page.evaluate(
      () => window.__deploymentCard === document.querySelector('[data-action="troop:giant"]'),
    ),
  ).toBe(true);
  const heal = page.locator('[data-action="spell:heal"]');
  await heal.click();
  await expect(heal).toHaveAttribute('aria-pressed', 'true');
  await expect(giant).toHaveAttribute('aria-pressed', 'false');
  await expect(hint).toHaveText('Tap the battlefield to cast Healing Spell');
  expect(await page.evaluate(() => window.__game.model.castSpell(8, 8))).toBe(true);
  await expect(heal.locator('.troop-count')).toHaveText('x1');
  await page.evaluate(() => {
    window.__deploymentCard = document.querySelector('[data-action="spell:heal"]');
  });
  expect(await page.evaluate(() => window.__game.model.castSpell(8, 8))).toBe(true);
  await expect(hint).toHaveText('Tap the battlefield to cast Rage Spell');
  await expect(heal).toBeDisabled();
  await expect(heal).toHaveAttribute('data-card-state', 'depleted');
  await expect(page.locator('[data-action="spell:rage"]')).toHaveAttribute('aria-pressed', 'true');
  expect(
    await page.evaluate(
      () => window.__deploymentCard === document.querySelector('[data-action="spell:heal"]'),
    ),
  ).toBe(true);
  expect(await page.evaluate(() => window.__game.model.activeSpell)).toBe('rage');
  expect(await page.evaluate(() => window.__game.model.castSpell(8, 8))).toBe(true);
  await expect(hint).toHaveText('Giant · All deployed');
  expect(await page.evaluate(() => window.__game.model.activeSpell)).toBe(null);
  expect(await page.evaluate(() => window.__game.model.castSpell(8, 8))).toBe(false);
  await page.screenshot({ path: `output/playtest/deployment-exhausted-${browserName}.png` });
  await page.locator('[data-action="hero-select:king"]').click();
  await expect(hint).toContainText('Barbarian King · Tap outside the red boundary to deploy');
});

test('unused siege reserves stay disabled after one machine deploys, across fast and full HUD refreshes', async ({
  page,
  browserName,
}) => {
  await stage(page, { giant: 1, wallwrecker: 2, battleblimp: 1 });
  await page.locator('[data-action="troop:giant"]').click();
  expect(await page.evaluate(() => window.__game.model.deploy(8, 8))).toBe(true);
  const wrecker = page.locator('[data-action="troop:wallwrecker"]');
  const blimp = page.locator('[data-action="troop:battleblimp"]');
  await expect(blimp).toBeEnabled();
  await wrecker.click();
  expect(await page.evaluate(() => window.__game.model.deploy(10, 8))).toBe(true);
  const endSiege = page.getByRole('button', { name: 'End Wall Wrecker', exact: true });
  for (let refresh = 0; refresh < 2; refresh++) {
    if (refresh) await page.evaluate(() => window.__game.model.changed());
    await expect(endSiege).toBeEnabled();
    await expect(blimp).toBeDisabled();
    await expect(blimp.locator('.troop-count')).toHaveText('x1');
    await expect(blimp).toHaveAttribute('data-card-state', 'restricted');
    await expect(blimp).toHaveAttribute('aria-label', /siege machine already deployed/);
    await expect(blimp).toHaveAttribute('aria-label', /1 in reserve/);
  }
  await endSiege.click();
  await expect(wrecker).toBeDisabled();
  await expect(wrecker.locator('.troop-count')).toHaveText('x1');
  await expect(wrecker).toHaveClass(/empty/);
  await expect(blimp).toBeDisabled();
  await expect(page.locator('.deploy-label')).toContainText('Only one siege machine per attack');
  expect(await page.evaluate(() => window.__game.model.deploy(12, 8))).toBe(false);
  expect(await page.evaluate(() => window.__game.model.battle.remaining.wallwrecker)).toBe(1);
  await page.screenshot({ path: `output/playtest/deployment-siege-reserves-${browserName}.png` });
});

test('a hero-only army starts with a selection hint instead of an absent troop', async ({
  page,
  browserName,
}) => {
  await stage(page, {}, {}, true);
  await expect(page.locator('.deploy-label')).toHaveText('Select a troop, hero or spell');
  await page.screenshot({ path: `output/playtest/deployment-hero-only-${browserName}.png` });
  await page.locator('[data-action="hero-select:king"]').click();
  await expect(page.locator('.deploy-label')).toContainText(
    'Barbarian King · Tap outside the red boundary to deploy',
  );
});

test('every playable unit, squad and spell has one selectable, illustrated attack card', async ({
  page,
}, info) => {
  await stage(page, { giant: 1 });
  // Stress the scrollport without spawning the entire roster or loading its combat effects.
  const roster = await page.evaluate(async () => {
    const { TROOP_KEYS, SPELL_KEYS } = await import('/src/game/data.ts');
    const { SQUAD_KEYS } = await import('/src/game/squads.ts');
    const { model, hud } = window.__game;
    const b = model.battle!;
    for (const key of [...TROOP_KEYS, ...SQUAD_KEYS]) b.remaining[key] = b.carriedArmy[key] = 1;
    for (const key of SPELL_KEYS) b.spells[key] = b.carried[key] = 1;
    model.state.settings.reducedMotion = true;
    hud.render();
    return [
      ...TROOP_KEYS.map((k) => 'troop:' + k),
      ...SQUAD_KEYS.map((k) => 'squad:' + k),
      ...SPELL_KEYS.map((k) => 'spell:' + k),
    ];
  });
  for (const two of [false, true]) {
    await page.setViewportSize(two ? { width: 568, height: 320 } : { width: 390, height: 844 });
    await page.evaluate((two) => {
      const { model, hud } = window.__game;
      model.state.settings.twoRowDeployment = two;
      hud.render();
    }, two);
    const tray = page.locator('#deployment-cards');
    await expect(tray).toHaveAttribute('data-rows', two ? '2' : '1');
    const results = await tray.evaluate(async (el) => {
      const { rosterIcon } = await import('/src/ui/roster-art.ts');
      const cards = Array.from(el.querySelectorAll<HTMLButtonElement>('button.troop-card'));
      await Promise.all(cards.map((c) => c.querySelector('img')!.decode()));
      const failures = [];
      for (const card of cards) {
        const action = card.dataset.action!;
        const [family, key] = action.split(':');
        const image = card.querySelector('img')!;
        card.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
        const r = card.getBoundingClientRect();
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (!card.contains(hit) || r.width < 43.5 || r.height < 43.5)
          failures.push(action + ' unreachable');
        if (image.getAttribute('src') !== rosterIcon(key) || !image.naturalWidth)
          failures.push(action + ' icon');
        if (card.disabled || !card.getAttribute('aria-label'))
          failures.push(action + ' unavailable');
        if (card.getAttribute('aria-pressed') !== 'true') card.click();
        const selected = el.querySelectorAll('[aria-pressed="true"]');
        if (selected.length !== 1 || selected[0] !== card) failures.push(action + ' selection');
        if ((family === 'spell') !== !!card.querySelector('[data-slot="spell"]'))
          failures.push(action + ' slot');
      }
      return { actions: cards.map((c) => c.dataset.action), failures };
    });
    expect(results.actions.sort()).toEqual([...roster].sort());
    expect(results.failures).toEqual([]);
    await tray.screenshot({ path: info.outputPath(two ? 'two-rows.png' : 'one-row.png') });
  }
});

test('canceling or spending the last spell brings the previous squad back into view', async ({
  page,
}) => {
  await stage(page, { barchersquad: 1 }, { rage: 1 });
  await page.evaluate(async () => {
    const { SQUAD_KEYS } = await import('/src/game/squads.ts');
    const { model, hud } = window.__game;
    const b = model.battle!;
    for (const k of SQUAD_KEYS) b.remaining[k] = b.carriedArmy[k] = 1;
    model.state.settings.reducedMotion = true;
    hud.render();
  });
  const squad = page.locator('#deployment-cards [data-action="squad:barchersquad"]');
  const spell = page.locator('#deployment-cards [data-action="spell:rage"]');
  await squad.click();
  await spell.click();
  await expect(squad).not.toBeInViewport();
  await spell.click();
  await expect(squad).toBeInViewport({ ratio: 1 });
  await expect(squad).toHaveAttribute('data-card-state', 'selected');
  await spell.click();
  expect(await page.evaluate(() => window.__game.model.castSpell(8, 8))).toBe(true);
  await expect(squad).toBeInViewport({ ratio: 1 });
  await expect(squad).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => window.__game.model.deploy(8, 8))).toBe(true);
  await expect(squad).toBeDisabled();
  await expect(squad).toHaveAttribute('data-card-state', 'depleted');
  await page.evaluate(() => window.__game.hud.render());
  await expect(squad).toHaveAttribute('data-card-state', 'depleted');
});

test('paging and keyboard focus keep both edges of each card clear of the scroll controls', async ({
  page,
}) => {
  await stage(page, { giant: 2 });
  await page.locator('.cloud-veil').waitFor({ state: 'hidden' });
  const tray = page.locator('#deployment-cards');
  for (const two of [false, true]) {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.evaluate(async (two) => {
      const { TROOP_KEYS, SPELL_KEYS } = await import('/src/game/data.ts');
      const { model, hud } = window.__game;
      const b = model.battle!;
      for (const key of TROOP_KEYS) b.remaining[key] = b.carriedArmy[key] = 1;
      for (const key of SPELL_KEYS) b.spells[key] = b.carried[key] = 1;
      model.state.settings.twoRowDeployment = two;
      model.state.settings.deploymentSize = two ? 85 : 115;
      model.state.settings.reducedMotion = true;
      hud.render();
    }, two);
    await expect(tray).toHaveAttribute('data-rows', two ? '2' : '1');
    const result = await tray.evaluate((el) => {
      const cards = Array.from(el.querySelectorAll<HTMLButtonElement>('.troop-card'));
      const bounds = el.getBoundingClientRect();
      function clear(card: HTMLButtonElement) {
        const r = card.getBoundingClientRect();
        if (r.left < bounds.left || r.right > bounds.right) return false;
        return [r.left + 2, r.right - 2].every((x) =>
          card.contains(document.elementFromPoint(x, r.top + r.height / 2)),
        );
      }
      const failures: string[] = [];
      const selected = el.querySelector('.selected');
      for (const side of ['right', 'left']) {
        const arrow = el.parentElement!.querySelector<HTMLButtonElement>(
          `[data-action="deployment-scroll:${side}"]`,
        )!;
        const seen = new Set<HTMLButtonElement>();
        for (let i = 0; i < cards.length; i++) {
          for (const card of cards) if (clear(card)) seen.add(card);
          if (!arrow.offsetWidth) break;
          const old = el.scrollLeft;
          arrow.click();
          if (el.scrollLeft === old) {
            failures.push(side + ' stuck');
            break;
          }
        }
        for (const card of cards)
          if (!seen.has(card)) failures.push(side + ' skipped ' + card.dataset.action);
      }
      const rows = el.dataset.rows === '2' ? 2 : 1;
      cards[0].focus({ preventScroll: true });
      for (const key of ['ArrowRight', 'ArrowLeft']) {
        for (let i = 0; i < cards.length; i++) {
          const old = document.activeElement!;
          old.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
          if (document.activeElement === old) break;
          const next = document.activeElement as HTMLButtonElement;
          if (!clear(next)) failures.push(key + ' covered ' + next.dataset.action);
        }
        const lastColumn = Math.floor((cards.length - 1) / rows) * rows;
        if (document.activeElement !== cards[key === 'ArrowRight' ? lastColumn : 0])
          failures.push(key + ' stopped early');
      }
      if (el.querySelector('.selected') !== selected) failures.push('selection moved');
      return failures;
    });
    expect(result).toEqual([]);
  }
});

test('All forces deployed clears when a troop returns to the tray', async ({ page }) => {
  await stage(page, { giant: 1 });
  await page.locator('[data-action="troop:giant"]').click();
  expect(await page.evaluate(() => window.__game.model.deploy(8, 8))).toBe(true);
  const hint = page.locator('.deploy-label');
  await expect(hint).toHaveText('All forces deployed');
  const notice = page.locator('.deployment-message');
  await expect(notice).toHaveCSS('opacity', '1');
  const tray = page.locator('#deployment-cards');
  const before = await tray.boundingBox();
  await expect(notice).toHaveCSS('opacity', '0');
  expect(await tray.boundingBox()).toEqual(before);
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.battle!.remaining.giant = 1;
    hud.updateLive();
  });
  await expect(hint).toContainText('Tap or press and hold to deploy troops');
  await expect(notice).toHaveCSS('opacity', '1');
});
