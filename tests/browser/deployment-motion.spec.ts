import { expect, test, type Page } from '@playwright/test';
import deployment from '../../reference/hud/deployment-19.json' with { type: 'json' };
import { openVillage } from './open-village';

test.use({ viewport: { width: 568, height: 320 }, hasTouch: true, reducedMotion: 'no-preference' });

test('Practice count stays still while both gold highlights pulse on the source frames', async ({
  page,
}, info) => {
  await openVillage(page, 'tap');
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    model.townhall!.level = 4;
    model.startCampaign(90, true);
    const guide = model.practiceGuide!;
    guide.index = 4;
    model.beginGuideStep();
    model.changed();
    scene.sync();
  });
  const pointer = page.locator('.practice-arrow');
  await expect(pointer).toHaveText('12');
  await page.waitForFunction(() => !window.__game.scene.scoutingArtNotice());
  await pointer
    .locator('img')
    .evaluateAll((images: HTMLImageElement[]) => Promise.all(images.map((im) => im.decode())));
  await page.locator('.cloud-veil').waitFor({ state: 'hidden' });
  await expect(page.locator('[data-guide-art]')).toBeHidden();
  const count = await pointer.locator('span').boundingBox();
  for (const frame of [0, 5, 20, 40]) {
    const pose = await pointer.evaluate((el, frame) => {
      const animations = el.getAnimations({ subtree: true });
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = (frame * 1000) / 60;
      }
      const base = el.querySelector('img')!;
      const bounds = el.getBoundingClientRect();
      return {
        animations: animations.length,
        alpha: [...el.querySelectorAll('.arrow-light')].map((layer) =>
          Number(getComputedStyle(layer).opacity),
        ),
        top: base.getBoundingClientRect().top - bounds.top,
        scale: new DOMMatrix(getComputedStyle(base).transform).d,
      };
    }, frame);
    expect(pose.animations).toBe(3);
    expect(pose.top).toBeGreaterThanOrEqual(0);
    expect(pose.scale).toBeCloseTo({ 0: 1, 5: 0.979, 20: 0.893, 40: 1.195 }[frame]!, 2);
    for (const alpha of pose.alpha) expect(alpha).toBeCloseTo(frame === 5 ? 1 : 0, 3);
    expect(await pointer.locator('span').boundingBox()).toEqual(count);
    if (frame === 5 || frame === 40)
      await page.screenshot({ path: info.outputPath(`giants-${frame}.png`) });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() => pointer.evaluate((el) => el.getAnimations({ subtree: true }).length))
    .toBe(0);
  await expect(pointer).toHaveText('12');
});

test('deployment faces follow all selection poses without moving adjacent tap targets', async ({
  page,
}, info) => {
  const tray = await openTray(page);
  const result = await tray.evaluate((el, fps) => {
    const old = el.querySelector<HTMLButtonElement>('.troop-card.selected')!;
    const next = el.querySelector<HTMLButtonElement>('.troop-card:not(.selected):enabled')!;
    const before = next.getBoundingClientRect();
    next.click();
    function poses(card: HTMLElement) {
      const face = card.querySelector<HTMLElement>('.deployment-face')!;
      const anim = face.getAnimations()[0]!;
      anim.pause();
      const shadow = card
        .getAnimations({ subtree: true })
        .find(
          (a) => a instanceof CSSAnimation && a.animationName.startsWith('deployment-shadow-'),
        )!;
      shadow.pause();
      const frames = (anim.effect as KeyframeEffect).getKeyframes();
      return frames.map((_, i) => {
        shadow.currentTime = anim.currentTime = (i * 1000) / fps;
        const paint = getComputedStyle(card, '::after');
        const matrix = new DOMMatrix(getComputedStyle(face).transform);
        const rect = card.getBoundingClientRect();
        return {
          shadow: [new DOMMatrix(paint.transform).a, Number(paint.opacity)],
          sx: matrix.a,
          sy: matrix.d,
          dy: (matrix.f * 106) / face.offsetHeight,
          hit: [2, rect.width - 2].every(
            (offset) =>
              document
                .elementFromPoint(rect.left + offset, rect.top + rect.height / 2)
                ?.closest('button') === card,
          ),
        };
      });
    }
    const selected = poses(next),
      deselected = poses(old);
    return {
      frames: [...selected, ...deselected],
      fixed:
        before.x === next.getBoundingClientRect().x && before.y === next.getBoundingClientRect().y,
    };
  }, deployment.fps);
  expect(result.fixed).toBe(true);
  expect(result.frames).toHaveLength(15);
  for (const [i, pose] of result.frames.entries()) {
    const [sx, sy, dy] = deployment.motion[i];
    expect(pose.hit).toBe(true);
    expect(pose.shadow[1]).toBeCloseTo(deployment.shadow[i][1], 3);
    if (pose.shadow[1]) expect(pose.shadow[0]).toBeCloseTo(deployment.shadow[i][0], 3);
    expect(pose.sx).toBeCloseTo(sx, 3);
    expect(pose.sy).toBeCloseTo(sy, 3);
    expect(pose.dy).toBeCloseTo(dy, 2);
  }
  await expect(tray.locator('.troop-key').first()).toBeHidden();
  await expect(tray.locator('.troop-card.selected')).toHaveAttribute('aria-keyshortcuts', /.+/);
  await page.screenshot({ path: info.outputPath('selection.png') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await tray.locator('.troop-card:not(.selected):enabled').first().tap();
  await expect
    .poll(() =>
      tray.evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a instanceof CSSAnimation && a.animationName.startsWith('deployment-'))
            .length,
      ),
    )
    .toBe(0);
});

async function openTray(page: Page, badges = false) {
  await openVillage(page);
  await page.evaluate(async (badges) => {
    const { emptyArmy } = await import('/src/game/army.ts');
    const { model, scene } = window.__game;
    scene.paused = true;
    model.state.army = { ...emptyArmy(), swordsman: 5, archer: 3, giant: 2 };
    if (badges) {
      const { maxTroopLevel } = await import('/src/game/data.ts');
      model.state.troopLevels = { ...model.state.troopLevels, archer: maxTroopLevel('archer') };
    }
    model.startBattle(0, true);
    if (badges) model.battle!.troopLevels!.swordsman = 3;
    model.changed();
    scene.sync();
  }, badges);
  const tray = page.locator('#deployment-cards');
  await expect(tray.locator('.troop-card.selected')).toHaveCount(1);
  await expect(page.locator('#loading')).toBeHidden();
  await page.locator('.cloud-veil').waitFor({ state: 'hidden' });
  return tray;
}

test.describe('desktop controls', () => {
  test.use({ hasTouch: false, viewport: { width: 1024, height: 640 } });
  test('desktop shortcuts keep working after compact mode hides their labels', async ({ page }) => {
    const tray = await openTray(page);
    const archer = tray.locator('[data-action="troop:archer"]');
    const key = archer.locator('.troop-key');
    await expect(key).toBeVisible();
    await expect(key).toHaveText('2');
    const boxes = await archer.evaluate((el) => {
      const face = el.querySelector('.deployment-face')!.getBoundingClientRect();
      return ['img', '.troop-key', '.troop-count', '.troop-level', '.slot-rank'].map((selector) => {
        const box = el.querySelector(selector)!.getBoundingClientRect();
        return [
          box.left - face.left,
          box.top - face.top,
          box.right - face.left,
          box.bottom - face.top,
        ];
      });
    });
    const fields = deployment.slots.unit_slot;
    const origin = deployment.assets.unit.source.crop;
    const expected = [
      fields.icon.bounds,
      fields.hotkey.bounds,
      fields.text.bounds,
      deployment.registration.troop,
      fields.level.bounds,
    ];
    for (const [i, box] of boxes.entries()) {
      for (const [j, edge] of box.entries())
        expect(Math.abs(edge - (expected[i][j] - origin[j % 2]))).toBeLessThan(0.05);
    }
    await page.keyboard.press('2');
    await expect(archer).toHaveAttribute('aria-pressed', 'true');
    await page.setViewportSize({ width: 568, height: 320 });
    await expect(key).toBeHidden();
    await page.keyboard.press('1');
    await expect(tray.locator('[data-action="troop:swordsman"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

test('maxed and boosted badges share the sparkle timeline beneath the rank', async ({
  page,
}, info) => {
  const tray = await openTray(page, true);
  const { fps, frames } = deployment.assets['level-sparkles'].source;
  for (const [kind, color] of [
    ['maxed', 'rgb(232, 151, 0)'],
    ['boosted', 'rgb(0, 204, 255)'],
  ]) {
    const badge = tray.locator('.troop-level.' + kind);
    await expect(badge).toBeVisible();
    const result = await badge.evaluate(
      (el, { fps, frames }) => {
        const effect = el
          .getAnimations({ subtree: true })
          .find((a) => a instanceof CSSAnimation && a.animationName === 'deployment-sparkles')!;
        effect.pause();
        const style = getComputedStyle(el, '::before');
        const positions = [0, 82, 83, 32].map((i) => {
          effect.currentTime = ((i + 0.5) * 1000) / fps;
          return Math.round((parseFloat(style.maskPosition.split(' ')[1]) * (frames - 1)) / 100);
        });
        return { positions, color: style.backgroundColor, image: style.maskImage };
      },
      { fps, frames },
    );
    expect(result.positions).toEqual([0, 82, 0, 32]);
    expect(result.color).toBe(color);
    expect(result.image).toContain('deployment-level-sparkles.png');
  }
  await tray.screenshot({ path: info.outputPath('ranks.png'), animations: 'allow' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() =>
      tray.evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a instanceof CSSAnimation && a.animationName === 'deployment-sparkles')
            .length,
      ),
    )
    .toBe(0);
});

for (const opening of [true, false]) {
  test(`last troop settles once ${opening ? 'during the scouting transition' : 'mid-battle'}`, async ({
    page,
  }) => {
    const tray = await openTray(page);
    const first = tray.locator('[data-action="troop:swordsman"]');
    if (!opening) {
      expect(await page.evaluate(() => window.__game.model.deploy(8, 8))).toBe(true);
      await expect(first.locator('.troop-count')).toHaveText('x4');
    }
    await page.evaluate(
      (remaining) => {
        document.addEventListener('animationstart', (event) => {
          if (event.animationName !== 'deployment-deselect') return;
          const button = (event.target as Element).closest<HTMLElement>(
            '[data-action="troop:swordsman"]',
          );
          if (button) button.dataset.settles = String(Number(button.dataset.settles ?? 0) + 1);
        });
        for (let i = 0; i < remaining; i++) {
          if (!window.__game.model.deploy(8, 8)) throw Error('Expected a legal troop deployment');
        }
      },
      opening ? 5 : 4,
    );
    await expect(first).toBeDisabled();
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await expect(first).toHaveAttribute('data-settles', '1');
    await expect(first.locator('.troop-count')).toHaveText('x0');
    await expect(page.locator('.deploy-label')).toContainText('All deployed');
    await expect(first.locator('.deployment-face')).toHaveCSS('transform', 'none');
    const next = tray.locator('[data-action="troop:archer"]');
    await next.click();
    await expect(first).toHaveAttribute('aria-pressed', 'false');
    await next.evaluate(async (button) => {
      await Promise.all(
        button
          .querySelector('.deployment-face')!
          .getAnimations()
          .map((a) => a.finished),
      );
    });
    await expect(first).toHaveAttribute('data-settles', '1');
  });
}
