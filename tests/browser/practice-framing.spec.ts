import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';

test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });

// Exercise every deployment position against real control sizes. No combat ticks
// or world draws are needed for this sweep. Held touches run in practice-mode.spec.
for (const [width, height] of [
  [320, 568],
  [568, 320],
  [390, 844],
  [667, 375],
  [812, 375],
  [844, 390],
  [320, 480],
  [1440, 960],
]) {
  test(`Practice deployment rings clear the HUD at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openVillage(page, 'tap');
    const report = await page.evaluate(async () => {
      const { game, hud, model, scene } = window.__game;
      const { PRACTICE_LEVELS } = await import('/src/game/practice-mode.ts');
      game.loop.sleep();
      scene.paused = true;
      scene.scoutingArtNotice = () => null;
      model.townhall!.level = 13;
      const errors: string[] = [];
      let count = 0;
      let groups = 0;
      for (const level of PRACTICE_LEVELS) {
        model.startCampaign(level.stage - 1, true);
        model.discardRecording();
        scene.resetCamera();
        for (const [index, step] of level.steps.entries()) {
          if (!step.unit || step.ability || !step.at) continue;
          model.practiceGuide = { steps: level.steps, index, elapsed: 0, placed: 0 };
          model.beginGuideStep();
          hud.render();
          const { x, y } = model.practiceGuide.spot!;
          scene.keepGuideSpotClear({ x, y, radius: step.radius });
          const blockers = [
            ...document.querySelectorAll(
              '.practice-guide,.battle-enemy,.battle-clock,.attack-wallet,.destruction,.battle-bottom > button,.deployment-shortcut button,.deploy-label,.army-tray',
            ),
          ]
            .map((el) => el.getBoundingClientRect())
            .filter((r) => r.width && r.height);
          const p = scene.screenFor(x, y);
          scene.onGuideScreen(p);
          const arrow = document.querySelector<HTMLElement>('.practice-arrow')!;
          const box = arrow.getBoundingClientRect();
          if (arrow.getAnimations({ subtree: true }).length)
            errors.push(`${step.name} — motion enabled with reduced motion`);
          if (step.count > 1) groups++;
          if (arrow.textContent !== (step.count > 1 ? String(step.count) : ''))
            errors.push(`${step.name} — incorrect group count`);
          if (
            box.left < 0 ||
            box.right > innerWidth ||
            box.top < 0 ||
            Math.abs(box.bottom - p.y) > 1 ||
            Math.abs(box.left + box.width / 2 - p.x) > 1 ||
            blockers.some(
              (r) =>
                box.left < r.right &&
                box.right > r.left &&
                box.top < r.bottom &&
                box.bottom > r.top,
            )
          )
            errors.push(`${step.name} — pointer outside usable area`);
          const rx = step.radius * 32 * Math.SQRT2 * 1.06 * scene.viewZoom;
          const ry = rx / 2;
          const hidden = blockers.some((rect) => {
            const dx = Math.max(rect.left - p.x, 0, p.x - rect.right);
            const dy = Math.max(rect.top - p.y, 0, p.y - rect.bottom);
            return (dx / rx) ** 2 + (dy / ry) ** 2 <= 1;
          });
          const outside = p.x < rx || p.x + rx > innerWidth || p.y < ry || p.y + ry > innerHeight;
          const problem = hidden
            ? 'HUD overlap'
            : outside
              ? 'off screen'
              : document.elementFromPoint(p.x, p.y) !== game.canvas
                ? 'tap intercepted'
                : '';
          if (problem) errors.push(`${step.name} (${x}, ${y}) r=${step.radius} — ${problem}`);
          count++;
          model.battle!.started = true;
        }
        model.returnHome();
      }
      return { lessons: PRACTICE_LEVELS.length, count, groups, errors };
    });
    expect(report.lessons).toBe(19);
    expect(report.count).toBe(183);
    expect(report.groups).toBe(66);
    expect(report.errors).toEqual([]);
  });
}
