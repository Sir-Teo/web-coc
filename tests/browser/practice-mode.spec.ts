import { waitUntil } from './wait-until';
import { openCampaignList } from '../../scripts/open-campaign-list.mjs';
import { test, expect, type Page } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

/** Giant Smash, the first Practice level: campaign stage 91. */
const GIANT_SMASH = 90;

async function boot(page: Page, townhall: number) {
  await page.goto('/');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="skip-tutorial"]').click();
  await expect(page.locator('#loading')).toBeHidden();
  await page.evaluate((townhall) => {
    const m = window.__game.model;
    m.townhall!.level = townhall;
    m.clearArmy();
    m.changed();
  }, townhall);
  await openCampaignList(page, 'tap');
  await expect(page.locator('#modal-title')).toHaveText('Campaign');
}

test('a Practice level attacks with its own army and leaves the camps alone', async ({
  page,
  browserName,
}) => {
  await boot(page, 4);
  const card = page.locator(`#campaign-stage-${GIANT_SMASH}`);
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('.campaign-kind')).toHaveText('Provided-army Practice');
  await expect(card).toContainText('Army provided: 26 troops. Your own army stays home.');
  // Its scout page lists the army it brings.
  await card.locator(`[data-action="campaign-scout:${GIANT_SMASH}"]`).tap();
  await expect(page.locator('.campaign-scout')).toContainText('Army provided');
  await expect(page.locator('.campaign-scout .composition span')).toHaveCount(3);
  await expect(page.locator('.campaign-scout .composition [aria-label$="Level 2"]')).toHaveCount(3);
  await expect(page.locator('.campaign-scout .composition-level').first()).toBeVisible();
  await page.screenshot({ path: `output/playtest/practice-scout-390-${browserName}.png` });
  // No army is trained, yet the attack starts.
  await page.locator(`.campaign-scout [data-action="attack:${GIANT_SMASH}"]`).tap();
  await expect.poll(() => page.evaluate(() => !!window.__game.model.battle)).toBe(true);
  const tray = await page.evaluate(() => {
    const b = window.__game.model.battle!;
    return {
      fixed: b.fixedArmy,
      army: Object.fromEntries(Object.entries(b.remaining).filter(([, n]) => n)),
    };
  });
  expect(tray).toEqual({ fixed: true, army: { giant: 13, wallbreaker: 2, goblin: 11 } });
  await expect(page.locator('[data-action="troop:giant"]')).toBeVisible();
  // A first attempt is guided, in the client's words, with the Giant put in hand.
  const guide = page.locator('.practice-guide');
  await expect(guide).toContainText('Deploy a Giant to shield the Wall Breakers.');
  await expect(guide.locator('.guide-word').first()).toHaveText('Giant');
  expect(await page.evaluate(() => window.__game.model.activeTroop)).toBe('giant');
  const skip = (await guide.locator('[data-action="guide-skip"]').boundingBox())!;
  expect(skip.height).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `output/playtest/practice-battle-390-${browserName}.png` });
  // The Giant goes on the marked spot with a tap inside its circle.
  const placed = await page.evaluate(() => {
    const m = window.__game.model;
    const spot = m.practiceGuide!.spot!;
    const p = window.__game.scene.screenFor(spot.x + 0.4, spot.y);
    return { spot, p };
  });
  await page.touchscreen.tap(placed.p.x, placed.p.y);
  await expect.poll(() => page.evaluate(() => window.__game.model.battle!.units.length)).toBe(1);
  // The recorded deploy is the spot itself (the Giant walks on as the guide moves along).
  expect(
    await page.evaluate(() => {
      const m = window.__game.model as unknown as {
        recording: { actions: { type: string; kind?: string; x?: number; y?: number }[] };
      };
      const { type, kind, x, y } = m.recording.actions[0];
      return { type, kind, x, y };
    }),
  ).toEqual({ type: 'troop', kind: 'giant', ...placed.spot });
  // Confirm a fresh attempt without the guide.
  await guide.locator('[data-action="guide-skip"]').tap();
  await page.locator('[data-action="practice-restart:off"]').tap();
  await expect(guide).toHaveCount(0);
  // Deploying spends the level's Giants, not the village's.
  const spent = await page.evaluate(() => {
    const m = window.__game.model;
    m.activeTroop = 'giant';
    m.deploy(1, 1);
    return { left: m.battle!.remaining.giant, home: m.state.army.giant };
  });
  expect(spent).toEqual({ left: 12, home: 0 });
});

test('the Battle Log can retry a fixed-army Practice level with empty camps', async ({
  page,
}, info) => {
  await boot(page, 4);
  await page.locator(`.campaign-list [data-action="attack:${GIANT_SMASH}"]`).tap();
  await expect(page.locator('.practice-guide')).toBeVisible();
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  const point = await page.evaluate(() => {
    const { model, scene } = window.__game;
    const { x, y } = model.practiceGuide!.spot!;
    return scene.screenFor(x + 0.4, y);
  });
  await page.touchscreen.tap(point.x, point.y);
  await expect.poll(() => page.evaluate(() => window.__game.model.battle!.units.length)).toBe(1);
  await page.locator('[data-action="surrender"]').tap();
  await page.locator('[data-action="end"]').tap();
  await page.locator('.result-modal [data-action="home"]').tap();
  await page.reload();
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await page.locator('[data-action="battle-log"]').tap();
  const record = page.locator('.raid-record').first();
  await expect(record.getByRole('heading', { name: 'Giant Smash' })).toBeVisible();
  await expect(record.getByRole('button', { name: 'Watch replay' })).toBeEnabled();
  await expect(record).toContainText('PRACTICE');
  const retry = record.getByRole('button', { name: 'Scout lesson' });
  await expect(retry).toBeEnabled();
  await retry.tap();
  const scout = page.locator('.campaign-scout');
  await expect(scout).toContainText('Army provided');
  expect(await page.evaluate(() => window.__game.model.battle)).toBeNull();
  await scout.getByRole('button', { name: 'Back to battle log' }).tap();
  await expect(retry).toBeFocused();
  await retry.tap();
  await scout.getByRole('button', { name: 'Attack', exact: true }).tap();
  await expect(page.locator('[data-action="troop:giant"]')).toBeVisible();
  expect(
    await page.evaluate(() => {
      const m = window.__game.model;
      return {
        index: m.battle?.index,
        fixed: m.battle?.fixedArmy,
        giants: m.battle?.remaining.giant,
        homeArmy: m.armySize,
        records: m.state.raidLog!.length,
      };
    }),
  ).toEqual({ index: GIANT_SMASH, fixed: true, giants: 13, homeArmy: 0, records: 1 });
  await page.screenshot({ path: info.outputPath('practice-retry-from-log.png') });
});

test('below its Town Hall a Practice level is locked and says when it opens', async ({ page }) => {
  await boot(page, 3);
  const card = page.locator(`#campaign-stage-${GIANT_SMASH}`);
  await card.scrollIntoViewIfNeeded();
  await expect(card).toContainText('Opens at Town Hall 4.');
  await expect(card.locator(`[data-action="attack:${GIANT_SMASH}"]`)).toBeDisabled();
});

for (const blockedLastArmy of [false, true]) {
  test(`Practice retries leave the home army alone with a ${blockedLastArmy ? 'locked' : 'trainable'} Last army`, async ({
    page,
    browserName,
  }) => {
    await boot(page, 4);
    const home = await page.evaluate(
      ({ index, blocked }) => {
        const m = window.__game.model;
        m.train('archer');
        // A trainable Last army used to add Barbarians to the home army; an unavailable
        // Dragon used to prevent the Practice retry altogether.
        m.state.lastArmy = {
          ...m.state.army,
          archer: 0,
          swordsman: blocked ? 0 : 5,
          dragon: blocked ? 1 : 0,
        };
        m.startCampaign(index, false);
        m.discardRecording();
        for (const building of m.battle!.buildings) m.damage(building, building.hp);
        m.finishBattle();
        return { army: m.state.army, spells: m.state.spells, lastArmy: m.state.lastArmy };
      },
      { index: GIANT_SMASH, blocked: blockedLastArmy },
    );
    // Battle results take precedence over the campaign window.
    await expect(page.locator('#result-title')).toBeVisible();
    await expect(page.locator('[data-action="raid-again"]')).toHaveText('Play Again');
    await expect(page.locator('.result-next')).toHaveCount(0);
    await page.screenshot({
      path: `output/playtest/practice-retry-${blockedLastArmy}-${browserName}.png`,
    });
    if (!blockedLastArmy) {
      for (const viewport of [
        { width: 844, height: 390 },
        { width: 1440, height: 960 },
      ]) {
        await page.setViewportSize(viewport);
        const boxes = await page.locator('.result-actions button').evaluateAll((buttons) =>
          buttons.map((button) => {
            button.scrollIntoView({ block: 'nearest', behavior: 'instant' });
            const { x, y, width, height } = button.getBoundingClientRect();
            return { x, y, width, height };
          }),
        );
        for (const box of boxes) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
          expect(box.y).toBeGreaterThanOrEqual(0);
          expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
          expect(box.height).toBeGreaterThanOrEqual(44);
        }
        await page.screenshot({
          path: `output/playtest/practice-retry-${viewport.width}-${browserName}.png`,
        });
      }
      await page.setViewportSize({ width: 390, height: 844 });
    }

    await page.locator('[data-action="raid-again"]').tap();
    const dialog = page.locator('[data-panel="practice-restart"]');
    await expect(dialog).toContainText('Would you like to practice without deployment steps?');
    await page.keyboard.press('Escape');
    await expect(page.locator('#result-title')).toBeVisible();
    await page.locator('[data-action="raid-again"]').tap();
    await dialog.locator('[data-action="practice-restart:off"]').tap();
    await expect(page.locator('.practice-guide')).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const m = window.__game.model;
          return !!m.battle?.fixedArmy && !m.battle.finished;
        }),
      )
      .toBe(true);
    expect(
      await page.evaluate(() => {
        const m = window.__game.model;
        return { army: m.state.army, spells: m.state.spells, lastArmy: m.state.lastArmy };
      }),
    ).toEqual(home);
    expect(await page.evaluate(() => window.__game.model.battle!.remaining.giant)).toBe(13);

    // An early finish can retry with the guide too, even with no stars on this attempt.
    await page.evaluate(() => window.__game.model.finishBattle());
    await page.locator('[data-action="raid-again"]').tap();
    await expect(page.locator('.practice-guide')).toContainText('Deploy a Giant');
    expect(
      await page.evaluate(() => {
        const m = window.__game.model;
        return { army: m.state.army, spells: m.state.spells, lastArmy: m.state.lastArmy };
      }),
    ).toEqual(home);
  });
}

test('a guided attack deploys its Giant and Wall Breakers with the map keyboard', async ({
  page,
}) => {
  await boot(page, 4);
  const homeArmy = () =>
    page.evaluate(() => {
      const m = window.__game.model;
      return { army: m.state.army, spells: m.state.spells, lastArmy: m.state.lastArmy };
    });
  const home = await homeArmy();
  await page.locator(`[data-action="attack:${GIANT_SMASH}"]`).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.practice-guide')).toContainText('Deploy a Giant');
  await page.waitForFunction(() => window.__game.scene.artSettled);
  await page.keyboard.press('m');
  await expect(page.locator('#game')).toBeFocused();
  const walkToGuide = async () => {
    const { cursor, target } = await page.evaluate(() => {
      const { model, scene } = window.__game;
      const spot = model.practiceGuide!.spot!;
      return { cursor: scene.keyCursor!, target: { x: Math.floor(spot.x), y: Math.floor(spot.y) } };
    });
    for (let i = 0; i < Math.abs(target.x - cursor.x); i++)
      await page.keyboard.press(target.x > cursor.x ? 'ArrowRight' : 'ArrowLeft');
    for (let i = 0; i < Math.abs(target.y - cursor.y); i++)
      await page.keyboard.press(target.y > cursor.y ? 'ArrowDown' : 'ArrowUp');
  };
  await walkToGuide();
  await page.keyboard.press('Enter');
  await expect
    .poll(() => page.evaluate(() => window.__game.model.battle!.remaining.giant))
    .toBe(12);
  await expect(page.locator('.practice-guide')).toContainText('Quickly destroy Walls');
  await walkToGuide();
  for (const [key, remaining] of [
    ['Space', 1],
    ['Enter', 0],
  ] as const) {
    await page.keyboard.press(key);
    await expect
      .poll(() => page.evaluate(() => window.__game.model.battle!.remaining.wallbreaker))
      .toBe(remaining);
  }
  expect(await homeArmy()).toEqual(home);
});

test('a guided retry brings its first deployment spot back into view', async ({ page }) => {
  await boot(page, 4);
  await page.keyboard.press('Escape');
  await page.evaluate((index) => window.__game.model.startCampaign(index, true), GIANT_SMASH);
  await expect(page.locator('.practice-guide')).toContainText('Deploy a Giant');
  const guideSpot = () =>
    page.evaluate(() => {
      const spot = window.__game.model.practiceGuide!.spot!;
      return window.__game.scene.screenFor(spot.x, spot.y);
    });
  // The first guide frames its ring; a fresh guided attempt must frame it the same way.
  await expect.poll(async () => (await guideSpot()).y).toBeLessThan(600);
  const first = await guideSpot();
  // A redraw within the same step must still let the player pan away freely.
  await page.evaluate(async () => {
    const { scene, model } = window.__game;
    scene.cameras.main.scrollY += 80 / scene.viewZoom;
    model.changed();
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
  expect(first.y - (await guideSpot()).y).toBeCloseTo(80, 0);
  await page.evaluate(() => window.__game.model.finishBattle());
  await expect(page.locator('#result-title')).toBeVisible();
  await page.locator('[data-action="raid-again"]').tap();
  await expect(page.locator('.practice-guide')).toContainText('Deploy a Giant');
  await expect.poll(async () => Math.abs((await guideSpot()).y - first.y)).toBeLessThan(1);
  await expect.poll(async () => Math.abs((await guideSpot()).x - first.x)).toBeLessThan(1);
  await page.screenshot({ path: 'output/playtest/practice-guided-retry-camera.png' });
});

for (const viewport of [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
]) {
  test(`at ${viewport.width}×${viewport.height} the guide's banner stays clear of the battle panels`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.waitForFunction(() => window.__game?.scene.artSettled);
    await page.locator('[data-action="skip-tutorial"]').click();
    await page.evaluate(() => {
      const m = window.__game.model;
      m.townhall!.level = 7;
      m.startCampaign(94); // Hog Rush, a first attempt: guided.
      m.changed();
    });
    const guide = page.locator('.practice-guide');
    await expect(guide).toContainText('Deploy Barbarian King');
    const checkPanels = async (live: boolean) => {
      await expect(page.locator('.attack-wallet')).toBeVisible();
      await expect(page.locator('.destruction')).toHaveCount(live ? 1 : 0);
      const overlaps = await guide.evaluate((element) => {
        const g = element.getBoundingClientRect();
        const panels = document.querySelectorAll(
          '.battle-enemy,.attack-wallet,.destruction,.battle-clock,.army-tray,.deploy-label',
        );
        return Array.from(panels)
          .filter((panel) => {
            const r = panel.getBoundingClientRect();
            return g.left < r.right && r.left < g.right && g.top < r.bottom && r.top < g.bottom;
          })
          .map((panel) => panel.className);
      });
      expect(overlaps).toEqual([]);
      await expect(guide).toBeInViewport({ ratio: 1 });
    };
    await checkPanels(false);
    await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
    await checkPanels(false);
    const point = await page.evaluate(() => {
      const { model, scene } = window.__game;
      const { x, y } = model.practiceGuide!.spot!;
      return scene.screenFor(x, y);
    });
    await page.touchscreen.tap(point.x, point.y);
    await expect(guide).toContainText('Deploy Wizards');
    await checkPanels(true);
    await page.screenshot({ path: test.info().outputPath('hog-' + viewport.width + '.png') });
  });
}

test('long Practice instructions stay clear of the tray and other controls', async ({ page }, info) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await boot(page, 11);
  await page.locator('[data-action="attack:100"]').tap();
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  const guide = page.locator('.practice-guide');
  await expect(guide).toContainText('severe weakness');
  for (const [width, height] of [[568, 320], [320, 480], [844, 390], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await expect(guide).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath('opening-' + width + '.png') });
    const issues = await page.evaluate(async () => {
      const { PRACTICE_LEVELS } = await import('/src/game/practice-mode.ts');
      const { model, hud } = window.__game;
      const steps = PRACTICE_LEVELS.flatMap((level) => level.steps)
        .filter((step) => step.text && step.text.replace(/<[^>]*>/g, '').length >= 90);
      const errors: string[] = [];
      const previous = model.practiceGuide;
      for (const step of steps) {
        model.practiceGuide = { steps: [step], index: 0, elapsed: 0, placed: 0 };
        hud.render();
        const guide = document.querySelector<HTMLElement>('.practice-guide')!;
        const area = guide.getBoundingClientRect();
        if (guide.scrollWidth > guide.clientWidth + 1) errors.push(step.name + ' clipped');
        for (const control of document.querySelectorAll(
          '.battle-clock,.deploy-tray,.battle-bottom > button,.battle-enemy,.attack-wallet',
        )) {
          const b = control.getBoundingClientRect();
          if (area.left < b.right && b.left < area.right && area.top < b.bottom && b.top < area.bottom)
            errors.push(step.name + ' overlaps ' + control.className);
        }
      }
      model.practiceGuide = previous;
      hud.render();
      return { count: steps.length, errors };
    });
    expect(issues.count).toBeGreaterThan(5);
    expect(issues.errors, String(width)).toEqual([]);
  }
});

test('the guided Practice HUD keeps the clock and deployment controls readable on compact phones', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await boot(page, 4);
  await page.locator(`#campaign-stage-${GIANT_SMASH} [data-action="attack:${GIANT_SMASH}"]`).tap();
  const guide = page.locator('.practice-guide');
  await expect(guide).toContainText('Deploy a Giant');
  for (const [width, height] of [
    [320, 568],
    [390, 650],
    [320, 480],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const overlaps = await guide.evaluate((element) => {
      const banner = element.getBoundingClientRect();
      return ['.battle-clock', '.deploy-tray', '.battle-bottom > button'].flatMap((selector) =>
        [...document.querySelectorAll(selector)]
          .filter((control) => {
            const rect = control.getBoundingClientRect();
            return (
              rect.width > 0 &&
              rect.height > 0 &&
              banner.left < rect.right &&
              rect.left < banner.right &&
              banner.top < rect.bottom &&
              rect.top < banner.bottom
            );
          })
          .map(() => selector),
      );
    });
    expect(overlaps, `${width}×${height}`).toEqual([]);
  }
  await page.setViewportSize({ width: 568, height: 320 });
  await guide.getByRole('button', { name: 'Exit Tutorial' }).tap();
  await page.locator('[data-action="practice-restart:off"]').tap();
  await expect(guide).toHaveCount(0);
  await expect(page.locator('#battle-timer')).toHaveText('∞');
  const play = page.getByRole('button', { name: 'Play Tutorial' });
  for (const [width, height] of [[320, 480], [390, 844], [844, 390], [568, 320]]) {
    await page.setViewportSize({ width, height });
    await expect(play).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: test.info().outputPath('scout-' + width + '.png') });
  }
  await page.locator('[data-action="scout-inspect"]').tap();
  await play.tap();
  await page.locator('[data-action="practice-restart:on"]').tap();
  await expect(guide).toContainText('Deploy a Giant');
  expect(await page.evaluate(() => window.__game.model.troopSelected)).toBe(true);
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
]) {
  test(`Giant Smash advances and restarts by touch at ${viewport.width}×${viewport.height}`, async ({
    page,
  }, info) => {
    await page.setViewportSize(viewport);
    await boot(page, 4);
    await page.locator(`#campaign-stage-${GIANT_SMASH} [data-action="attack:${GIANT_SMASH}"]`).tap();
    await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
    const guide = page.locator('.practice-guide');
    const roster = () =>
      page.evaluate(() => {
        const { remaining, spells } = window.__game.model.battle!;
        return { giant: remaining.giant, wallbreaker: remaining.wallbreaker, spells };
      });
    const deploymentSpot = () =>
      page.evaluate(() => {
        const { model, scene } = window.__game;
        const spot = model.practiceGuide!.spot!;
        const point = scene.screenFor(spot.x, spot.y);
        return { ...point, clear: document.elementFromPoint(point.x, point.y) === scene.game.canvas };
      });
    const initial = await roster();
    await expect(guide).toContainText('Deploy a Giant');
    await expect.poll(async () => (await deploymentSpot()).clear).toBe(true);
    const spot = await deploymentSpot();
    await page.touchscreen.tap(spot.x, spot.y);
    await expect(guide).toContainText('Quickly destroy Walls');
    await expect.poll(async () => (await deploymentSpot()).clear).toBe(true);
    const afterDeploy = { ...initial, giant: initial.giant - 1 };
    expect(await roster()).toEqual(afterDeploy);

    const skip = guide.getByRole('button', { name: 'Exit Tutorial' });
    if (viewport.width === 320) {
      await skip.tap();
    } else {
      await skip.focus();
      await page.keyboard.press('Enter');
    }
    const review = page.locator('[data-panel="practice-restart"]');
    await expect(review).toContainText('Restart the level and play without extra help?');
    await expect(review).toBeVisible();
    await review.evaluate(async (modal) => {
      const nodes = [modal, ...modal.querySelectorAll('footer button')];
      await Promise.all(nodes.map(async (node) => {
        const style = getComputedStyle(node);
        const url = node === modal ? style.borderImageSource : style.backgroundImage;
        const image = new Image();
        image.src = url.slice(5, -2);
        await image.decode();
      }));
    });
    await page.screenshot({ path: info.outputPath('restart-' + viewport.width + '.png'), animations: 'disabled' });
    await review.getByRole('button', { name: 'Cancel' }).tap();
    await expect(guide).toContainText('Quickly destroy Walls');
    expect(await roster()).toEqual(afterDeploy);
    await skip.tap();
    await review.locator('[data-action="practice-restart:off"]').tap();
    await expect(guide).toHaveCount(0);
    expect(await roster()).toEqual(initial);
    const play = page.getByRole('button', { name: 'Play Tutorial' });
    await expect(play).toBeInViewport({ ratio: 1 });
    if (viewport.width === 568) await play.press('Enter');
    else await play.tap();
    await expect(review).toContainText('Restart the level and play with tutorials enabled?');
    await review.locator('[data-action="practice-restart:on"]').tap();
    await expect(guide).toContainText('Deploy a Giant');
    expect(await roster()).toEqual(initial);
    await expect.poll(async () => (await deploymentSpot()).clear).toBe(true);
    // Wait for the restarted battlefield to frame the new marker before reading its pixel position.
    await page.locator('.cloud-veil').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
    const retry = await deploymentSpot();
    await page.touchscreen.tap(retry.x, retry.y);
    await expect(guide).toContainText('Quickly destroy Walls');
    await page.locator('[data-action="surrender"]').tap();
    await page.locator('[data-action="end"]').tap();
    if (viewport.width === 568) {
      const actions = page.locator('.result-actions button');
      await expect(actions).toHaveCount(3);
      for (const button of await actions.all())
        await expect(button).toBeInViewport({ ratio: 1 });
    }
    await page.locator('[data-action="raid-again"]').tap();
    await expect(guide).toContainText('Deploy a Giant');
    expect(await roster()).toEqual(initial);
    await expect.poll(async () => (await deploymentSpot()).clear).toBe(true);
  });
}

for (const viewport of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
]) {
  test(`Meat Shield keeps its marked Heal tappable at ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await boot(page, 6);
    await page.locator('#campaign-stage-92 [data-action="attack:92"]').tap();
    await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());

    const state = () =>
      page.evaluate(() => {
        const { battle, practiceGuide } = window.__game.model;
        return { index: practiceGuide?.index, heal: battle!.spells.heal };
      });
    const marker = (outside = false) =>
      page.evaluate((outside) => {
        const { model, scene } = window.__game;
        const spot = model.practiceGuide?.spot;
        if (!spot) return null;
        // Keep the miss five tiles away. A particular direction can cross
        // the guide banner or deployment tray on short screens.
        for (let i = 0; i < (outside ? 8 : 1); i++) {
          const angle = i * Math.PI / 4;
          const radius = outside ? 5 : 0;
          const p = scene.screenFor(spot.x + radius * Math.cos(angle), spot.y + radius * Math.sin(angle));
          if (document.elementFromPoint(p.x, p.y) === scene.game.canvas) return p;
        }
        return null;
      }, outside);
    for (const [index, count] of [[0, 1], [2, 3], [4, 13]]) {
      await expect.poll(async () => (await state()).index, { timeout: 20_000 }).toBe(index);
      await expect.poll(() => marker()).not.toBeNull();
      const point = (await marker())!;
      for (let i = 0; i < count; i++) await page.touchscreen.tap(point.x, point.y);
    }

    await expect.poll(async () => (await state()).index, { timeout: 20_000 }).toBe(6);
    await expect(page.locator('.practice-guide')).toContainText('Use a Heal Spell');
    await expect.poll(() => marker()).not.toBeNull();
    await expect.poll(() => clearRingPoints(page, 'TH6_Giwiwa_Heal1', { x: 20, y: 30, radius: 1 })).toBe(16);
    const point = (await marker())!;
    const otherSide = await marker(true);
    expect(otherSide).not.toBeNull();
    await page.touchscreen.tap(otherSide!.x, otherSide!.y);
    expect(await state()).toEqual({ index: 6, heal: 2 });
    await expect(page.locator('#toast.show')).toHaveText('Deploy inside the marked circle.');
    await expect.poll(() => clearRingPoints(page, 'TH6_Giwiwa_Heal1', { x: 20, y: 30, radius: 1 }), { timeout: 1000 }).toBe(16);
    await page.touchscreen.tap(point.x, point.y);
    expect(await state()).toEqual({ index: 7, heal: 1 });
    await expect(page.locator('#toast.show')).toHaveCount(0, { timeout: 500 });
    await expect.poll(async () => (await state()).index).toBe(8);

    await page.locator('[data-action="surrender"]').tap();
    await page.locator('[data-action="end"]').tap();
    await page.getByRole('button', { name: 'Watch Replay', exact: true }).tap();
    await page.getByRole('slider', { name: 'Replay position' }).press('End');
    await expect(page.locator('.replay-status')).toContainText('Replay complete');
    expect(await state()).toEqual({ index: undefined, heal: 1 });
  });
}

test('full-map guide reaches the original Queen deployment beyond the old board edge', async ({
  page,
}) => {
  await boot(page, 12);
  await page.locator('.modal [data-action="close"]').tap();
  const source = await page.evaluate(async () => {
    const { PRACTICE_LEVELS } = await import('/src/game/practice-mode.ts');
    const level = PRACTICE_LEVELS.find((l) => l.id === 'CHALLENGE_TH9_LAVALOON')!;
    const step = level.steps.find((s) => s.at?.x === 51)!;
    const m = window.__game.model;
    m.startCampaign(level.stage! - 1);
    m.practiceGuide = { steps: [step], index: 0, placed: 0, elapsed: 0 };
    (m as unknown as { beginGuideStep(): void }).beginGuideStep();
    m.changed();
    return { at: step.at, spot: m.practiceGuide!.spot, size: m.battle!.boardSize };
  });
  expect(source).toEqual({ at: { x: 51, y: 29 }, spot: { x: 51, y: 29 }, size: 52 });
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  const point = await page.evaluate(() => window.__game.scene.screenFor(51, 29));
  expect(point.x).toBeGreaterThan(0);
  expect(point.x).toBeLessThan(390);
  expect(point.y).toBeGreaterThan(100);
  expect(point.y).toBeLessThan(700);
  await page.screenshot({ path: 'output/playtest/practice-full-map-queen-390.png' });
  await page.touchscreen.tap(point.x, point.y);
  await expect
    .poll(() =>
      page.evaluate(() => window.__game.model.battle!.units.some((u) => u.hero === 'queen')),
    )
    .toBe(true);
  const action = await page.evaluate(() => {
    const m = window.__game.model;
    m.finishBattle();
    return m.state.raidLog![0].replay!.actions[0];
  });
  expect(action).toMatchObject({ type: 'hero', hero: 'queen', x: 51, y: 29 });
});

for (const [index, name] of [
  [150, 'Angry Babies'],
  [151, 'Flying Circus'],
  [152, 'Whirl Power'],
  [153, 'Yeti Smash'],
] as const)
  test(`appended full-map Practice: ${name} opens from its campaign card`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await boot(page, 12);
    const card = page.locator(`#campaign-stage-${index}`);
    await card.scrollIntoViewIfNeeded();
    await expect(card).toContainText(name);
    await card.locator(`[data-action="campaign-scout:${index}"]`).tap();
    await expect(page.locator('.campaign-scout')).toContainText('Army provided');
    await page.locator(`.campaign-scout [data-action="attack:${index}"]`).tap();
    await expect.poll(() => page.evaluate(() => window.__game.model.battle?.boardSize)).toBe(52);
    await expect(page.locator('.practice-guide')).toBeVisible();
    await page.waitForFunction(() => window.__game.scene.artSettled);
    await page.waitForTimeout(500);
    expect(
      await page.evaluate(() => ({
        fixed: window.__game.model.battle!.fixedArmy,
        steps: window.__game.model.practiceGuide!.steps.length,
      })),
    ).toMatchObject({ fixed: true });
    await page.screenshot({ path: `output/playtest/practice-appended-${index}-390.png` });
    const first = await page.evaluate(() => {
      const m = window.__game.model;
      const spot = m.practiceGuide!.spot!;
      return {
        spot,
        unit: m.guideStep!.unit,
        screen: window.__game.scene.screenFor(spot.x, spot.y),
      };
    });
    await page.touchscreen.tap(first.screen.x, first.screen.y);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window.__game.model as unknown as { recording: { actions: unknown[] } }).recording
              .actions.length,
        ),
      )
      .toBeGreaterThan(0);
    const action = await page.evaluate(() => {
      const m = window.__game.model;
      m.finishBattle();
      return m.state.raidLog![0].replay!.actions[0];
    });
    const unit = first.unit!;
    const expected =
      'hero' in unit
        ? { type: 'hero', hero: unit.hero }
        : 'spell' in unit
          ? { type: 'spell', kind: unit.spell }
          : { type: 'troop', kind: unit.troop };
    expect(action).toMatchObject({ ...first.spot, ...expected });
    expect(errors).toEqual([]);
  });

for (const [index, animation, count] of [
  [152, 'Balloon Goblin3', 5],
  [153, 'ADSeeker_lvl5', 2],
] as const)
  test(`Practice Castle releases captured level-five defenders at index ${index}`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await boot(page, 12);
    await page.locator('.modal [data-action="close"]').tap();
    await page.evaluate((index) => window.__game.model.startCampaign(index, false), index);
    await waitUntil(page, async (animation) => {
      const { characterArtLoaded } = await import('/src/game/character-art.ts');
      return characterArtLoaded(animation) && window.__game.scene.artSettled;
    }, animation);
    await page.evaluate((count) => {
      const { model: m, scene } = window.__game;
      const b = m.battle!;
      scene.paused = true;
      b.started = true;
      const castle = b.buildings.find((v) => v.id === b.garrisons![0].castleId)!;
      b.units.push({
        id: 100000,
        kind: 'giant',
        x: castle.x - 1,
        y: castle.y + 1,
        hp: 1000000,
        maxHp: 1000000,
        cooldown: 0,
        target: null,
        path: [],
        pathAt: 0,
        attacking: false,
      });
      const troops = () =>
        b.defenders!.filter((d) => !['hero', 'skeleton', 'guardian', 'repairer'].includes(d.kind));
      for (let i = 0; i < 200 && troops().length < count; i++) m.step(0.05);
      m.changed();
      scene.sync();
    }, count);
    await page.waitForFunction(() => window.__game.scene.artSettled);
    const report = await page.evaluate(async () => {
      const { model: m, scene, game } = window.__game;
      const { iso } = await import('/src/game/scene.ts');
      const b = m.battle!;
      const castle = b.buildings.find((v) => v.id === b.garrisons![0].castleId)!;
      const p = iso(castle.x + 1.5, castle.y + 1.5);
      scene.setZoom(0.8);
      scene.cameras.main.centerOn(p.x, p.y + 40);
      scene.sync();
      scene.drawOverlay(performance.now());
      return {
        troops: b
          .defenders!.filter((d) => !['hero', 'skeleton', 'guardian', 'repairer'].includes(d.kind))
          .map((d) => ({
            kind: d.kind,
            level: d.level,
            meshes: scene.garrisonPresentation.defenders.get(d.id)?.objects.length ?? 0,
          })),
        gl: game.renderer.gl.getError(),
      };
    });
    expect(report.troops).toHaveLength(count);
    expect(report.troops.every((d) => d.meshes > 0)).toBe(true);
    expect(report.troops.some((d) => d.level === 5)).toBe(true);
    expect(report.gl).toBe(0);
    await page.screenshot({ path: `output/playtest/practice-garrison-${index}-390.png` });
    if (index === 153) {
      await page.evaluate(async () => {
        const { hurtDefender } = await import('/src/game/defenders.ts');
        const { model: m, scene } = window.__game;
        const b = m.battle!,
          hound = b.defenders!.find((d) => d.kind === 'lavahound')!;
        hurtDefender(b, hound, hound.hp);
        m.step(0.05);
        m.changed();
        scene.sync();
      });
      await page.waitForFunction(() => window.__game.scene.artSettled);
      const pups = await page.evaluate(() => {
        const { model: m, scene } = window.__game;
        scene.sync();
        scene.drawOverlay(performance.now());
        return m
          .battle!.defenders!.filter((d) => d.kind === 'lavapup')
          .map((d) => scene.garrisonPresentation.defenders.get(d.id)?.objects.length ?? 0);
      });
      expect(pups).toHaveLength(12);
      expect(pups.every((n) => n > 0)).toBe(true);
      await page.screenshot({ path: 'output/playtest/practice-garrison-lava-pups-390.png' });
    }
    expect(errors).toEqual([]);
  });

test('Electro Surgery frames its opening and Blimp targets in short landscape', async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 568, height: 320 });
  await boot(page, 11);
  await page.locator('[data-action="campaign-scout:100"]').tap();
  await page.locator('.campaign-scout [data-action="attack:100"]').tap();
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());

  const target = () => page.evaluate(() => {
    const { model, scene } = window.__game;
    const spot = model.practiceGuide?.spot;
    const point = spot && scene.screenFor(spot.x, spot.y);
    return {
      name: model.guideStep?.name,
      spot,
      point,
      clear: !!point && document.elementFromPoint(point.x, point.y) === scene.game.canvas,
    };
  });
  for (const [name, x, y] of [
    ['TH11_Edrag_FunnelEdrag1', 39, 49],
    ['TH11_Edrag_ArcherQueen', 30, 49],
    ['TH11_Edrag_BattleBlimp', 21, 50],
  ] as const) {
    await expect.poll(target, { timeout: 65_000 }).toMatchObject({
      name, spot: { x, y }, clear: true,
    });
    const { point } = await target();
    await page.touchscreen.tap(point!.x, point!.y);
  }
  await expect.poll(() => page.evaluate(() => {
    const battle = window.__game.model.battle;
    return {
      deployed: battle?.units.filter(({ kind }) => kind === 'battleblimp').length,
      stock: battle?.remaining.battleblimp,
      level: battle?.troopLevels.battleblimp,
    };
  })).toEqual({ deployed: 1, stock: 0, level: 3 });
});

test('Air Raid exposes the opening Air Sweeper highlight above the compact HUD', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await boot(page, 7);
  await page.locator('[data-action="campaign-scout:95"]').tap();
  await expect(page.locator('.campaign-scout')).toContainText('Air Raid');
  await page.locator('.campaign-scout [data-action="attack:95"]').tap();
  await expect(page.locator('.practice-guide')).toContainText('Approach the base from behind');
  const marker = () =>
    page.evaluate(() => {
      const { model, scene } = window.__game;
      const target = model.guideStep?.show;
      const building = target && model.guideBuilding(target);
      if (!building || building.kind !== 'airsweeper') return null;
      const p = scene.screenFor(building.x + 1, building.y + 1);
      return {
        tile: [building.x, building.y],
        canvas: document.elementFromPoint(p.x, p.y) === scene.game.canvas,
      };
    });
  await expect.poll(marker).toEqual({ tile: [25, 27], canvas: true });
  expect(await page.evaluate(() => window.__game.model.battle.units.length)).toBe(0);
});

function clearRingPoints(page: Page, name: string, target: { x: number; y: number; radius: number }) {
  return page.evaluate(({ name, x, y, radius }) => {
    const { model, scene } = window.__game;
    if (model.guideStep?.name !== name) return 0;
    const blockers = [...document.querySelectorAll(
      '.practice-guide,.battle-enemy,.battle-clock,.attack-wallet,.destruction,.battle-bottom > button,.deploy-label,.army-tray,#toast.show',
    )].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height);
    return Array.from({ length: 16 }, (_, index) => {
      const radians = index * Math.PI / 8;
      const p = scene.screenFor(x + radius * Math.cos(radians), y + radius * Math.sin(radians));
      return document.elementFromPoint(p.x, p.y) === scene.game.canvas &&
        !blockers.some((r) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom);
    }).filter(Boolean).length;
  }, { name, ...target });
}

for (const [width, height, stage, name, x, y, radius] of [
  [568, 320, 97, 'TH8_Gowipe_Earthquake', 30, 22, 2],
  [667, 375, 93, 'TH6_Giwiwa_Giant1', 19, 38, 1.5],
  [667, 375, 96, 'TH7_Minion_Info_AirSweeper', 26, 28, 1.5],
] as const) {
  test(`exposes the full ${name} ring at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await boot(page, 8);
    await page.locator(`[data-action="campaign-scout:${stage - 1}"]`).tap();
    await page.locator(`.campaign-scout [data-action="attack:${stage - 1}"]`).tap();
    await expect.poll(() => clearRingPoints(page, name, { x, y, radius })).toBe(16);
  });
}

for (const lesson of [
  {
    index: 102,
    first: 'TH12_Bowigi_Balloon1',
    wait: 'Wait_2500ms',
    next: 'TH12_Bowigi_Healers',
    target: { x: 2, y: 42, radius: 1.5 },
    rotated: { width: 844, height: 390 },
  },
  {
    index: 153,
    first: 'TH12_Yeti_GrandWarden',
    wait: 'Wait_1000ms',
    next: 'TH12_Yeti_Healers',
    target: { x: 50, y: 50, radius: 2 },
    rotated: { width: 320, height: 568 },
  },
]) {
  test(`a touch held across the Practice wait at stage ${lesson.index + 1} cannot spend Healers`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await boot(page, 12);
    await page.locator(`[data-action="campaign-scout:${lesson.index}"]`).tap();
    await page.locator(`.campaign-scout [data-action="attack:${lesson.index}"]`).tap();
    await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
    await page.setViewportSize(lesson.rotated);
    // The canvas can still accept hits at the old map coordinates until
    // the camera has resized and the guide arrow has been repositioned.
    await page.waitForFunction(({width, height}) => {
      const { model, scene } = window.__game;
      const spot = model.practiceGuide?.spot;
      const arrow = document.querySelector('.practice-arrow')?.getBoundingClientRect();
      const camera = scene.cameras.main;
      if (!spot || !arrow || camera.width !== Math.floor(width * devicePixelRatio) ||
          camera.height !== Math.floor(height * devicePixelRatio)) return false;
      const point = scene.screenFor(spot.x, spot.y);
      return Math.abs(arrow.left + arrow.width / 2 - point.x) < 1 &&
        Math.abs(arrow.bottom - point.y) < 1;
    }, lesson.rotated, { timeout: 10000 });
    const state = () =>
      page.evaluate(() => {
        const { model, scene } = window.__game;
        const spot = model.practiceGuide?.spot;
        const point = spot && scene.screenFor(spot.x, spot.y);
        return {
          name: model.guideStep?.name,
          point,
          clear: !!point && document.elementFromPoint(point.x, point.y) === scene.game.canvas,
          stock: model.battle?.remaining.healer,
          elapsed: model.battle?.elapsed,
        };
      });
    await expect.poll(state).toMatchObject({ name: lesson.first, clear: true, stock: 5 });
    const first = (await state()).point!;
    await page.touchscreen.tap(first.x, first.y);
    // Freeze the short simulated wait while arranging the held touch, so a busy browser
    // cannot accidentally begin a fresh press on the *next* guide step.
    await page.waitForFunction((name) => {
      const { model, scene } = window.__game;
      if (model.guideStep?.name !== name) return false;
      scene.paused = true;
      return true;
    }, lesson.wait);
    await expect(page.locator('.practice-arrow')).toBeHidden();
    // Put the upcoming marker on open canvas so a blocked control cannot mask a stale press.
    const destination = await page.evaluate((target) => {
      const { scene } = window.__game;
      scene.cameras.main.centerOn(
        896 + (target.x - target.y) * 32,
        112 + (target.x + target.y) * 16,
      );
      scene.clampCamera();
      scene.keepGuideSpotClear(target);
      return scene.screenFor(target.x, target.y);
    }, lesson.target);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [destination] });
    await page.waitForFunction(
      (name) => window.__game.scene.down?.guideStep?.name === name,
      lesson.wait,
    );
    await page.evaluate(() => {
      window.__game.scene.paused = false;
    });
    await expect.poll(state, { timeout: 15_000 }).toMatchObject({ name: lesson.next });
    const frozen = (await state()).elapsed;
    // Long enough for the ordinary hold stream to fire, even if the prompt
    // appeared just after the touch began.
    await page.waitForTimeout(350);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(state).toMatchObject({ name: lesson.next, clear: true, stock: 5, elapsed: frozen });
    await expect(page.locator('#toast.show')).toHaveCount(0, { timeout: 500 });
    await expect.poll(() => clearRingPoints(page, lesson.next, lesson.target)).toBe(16);
    const arrow = page.locator('.practice-arrow');
    await expect(arrow).toBeVisible();
    await expect(arrow).toHaveText('5');
    const frames = await arrow.evaluate((el) => {
      const effect = el.getAnimations({ subtree: true })[0]?.effect as KeyframeEffect | undefined;
      return effect?.getKeyframes().length;
    });
    expect(frames).toBe(49);
    await arrow.locator('img').evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map((image) => image.decode())));
    const point = (await state()).point!;
    const box = (await arrow.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - point.x)).toBeLessThan(1);
    expect(Math.abs(box.y + box.height - point.y)).toBeLessThan(1);
    await page.screenshot({ path: test.info().outputPath('healer-' + lesson.index + '.png') });
    await page.touchscreen.tap(point.x, point.y);
    await expect.poll(state).toMatchObject({ name: lesson.next, stock: 4, elapsed: frozen });
    await expect(arrow).toHaveText('4');
    await page.locator('[data-action="surrender"]').tap();
    await page.locator('[data-action="end"]').tap();
    await expect(page.locator('#result-title')).toBeVisible();
    await expect(arrow).toBeHidden();
    await page.locator('[data-action="raid-again"]').tap();
    await expect.poll(state).toMatchObject({ name: lesson.first, stock: 5, clear: true });
    await expect(arrow).toBeVisible();
    await expect(arrow).toHaveText('');
  });
}
