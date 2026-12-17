import { test, expect } from '@playwright/test';
import { openVillage } from './open-village';
import { nativeRecallUnitRecording } from '../fixtures/native-recall-unit';
import data from '../../reference/hud/deployment-19.json' with { type: 'json' };

test.use({ hasTouch: true });

for (const [width, height, reduced] of [
  [1280, 720, false],
  [568, 320, true],
] as const)
  test(`Recall returns a wounded Giant through the spent slot at ${width}px`, async ({
    page,
    browserName,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await openVillage(page, 'tap');
    const recording = nativeRecallUnitRecording();
    const snapshot = recording.snapshots.find((s) => s.at === recording.before)!;
    await page.evaluate(
      ({ battle, reduced }) => {
        const { model, scene } = window.__game;
        scene.paused = true;
        model.state.settings.twoRowDeployment = reduced;
        model.state.settings.reducedMotion = reduced;
        model.state.settings.fullMotion = !reduced;
        model.battle = battle;
        model.state.nextId = 6000;
        model.activeTroop = 'archer';
        model.changed();
        scene.sync();
      },
      { battle: snapshot.battle, reduced },
    );
    await page.waitForFunction(() => !window.__game.scene.battleArtPending());
    const slot = page.locator('[data-action="spell:recall"]');
    await expect(slot).toBeDisabled();
    const motion = await slot.evaluate((el) => {
      const { model, hud } = window.__game;
      for (let i = 0; i < 2; i++) model.step(0.05);
      hud.updateLive();
      const animations = el.getAnimations({ subtree: true });
      for (const a of animations) {
        a.pause();
        a.currentTime = 305;
      }
      return {
        same: el.isConnected,
        animations: animations.map((a) => a.animationName).sort(),
        glow: getComputedStyle(el.querySelector('.recall-glow')!).opacity,
      };
    });
    expect(motion.same).toBe(true);
    expect(motion.animations).toEqual(
      reduced ? [] : ['recall-arrow', 'recall-glow', 'recall-slot'],
    );
    expect(Number(motion.glow)).toBeCloseTo(reduced ? 0 : 207 / 255, 2);
    await expect(slot).toHaveAccessibleName('Recall Spell, Giant, 1 recalled');
    await expect(slot).toBeEnabled();
    await expect(slot.locator('.troop-count')).toHaveText('x1');
    await expect(slot.locator('.troop-level')).toHaveCount(0);
    const measured = await slot.evaluate(async (el, face) => {
      const icon = el.querySelector('img')!;
      await icon.decode();
      const box = el.querySelector('.deployment-face')!.getBoundingClientRect();
      const project = (selector: string) => {
        const r = el.querySelector(selector)!.getBoundingClientRect();
        return [r.left, r.top, r.right, r.bottom].map((v, i) =>
          i % 2
            ? face[1] + ((v - box.top) * (face[3] - face[1])) / box.height
            : face[0] + ((v - box.left) * (face[2] - face[0])) / box.width,
        );
      };
      return {
        icon: icon.getAttribute('src'),
        amount: project('.troop-count'),
        portrait: project('.recall-portrait'),
      };
    }, data.recall.face);
    expect(measured.icon).toBe('/' + data.assets['recall-used'].path);
    for (const [actual, expected] of [
      [measured.amount, data.recall.fields.amount.bounds],
      [measured.portrait, data.recall.icon],
    ])
      actual.forEach((v, i) => expect(Math.abs(v - expected[i])).toBeLessThan(0.15));
    await page
      .locator('.deploy-tray')
      .screenshot({ path: `output/menu-evidence/recall-slot-19/${browserName}-${width}.png` });
    await slot.tap();
    await expect(page.locator('#deployment-cards .troop-card.selected')).toHaveAttribute(
      'data-action',
      'troop:giant',
    );
    const result = await page.evaluate(() => {
      const { model, hud } = window.__game;
      const b = model.battle!;
      if (model.activeSpell || model.activeTroop !== 'giant' || !model.deploy(5, 15))
        throw Error('Redeploy failed');
      hud.updateLive();
      return {
        hp: b.units.find((u) => u.kind === 'giant')?.hp,
        remaining: b.remaining.giant,
        spells: b.spells.recall,
        stock: b.recalledHp?.giant,
      };
    });
    expect(result).toEqual({ hp: recording.hp, remaining: 0, spells: 0, stock: [] });
    await expect(slot).toBeDisabled();
    await expect(slot.locator('.recall-portrait')).toHaveCount(0);
    await expect(slot.locator('.troop-count')).toHaveText('x0');
    expect(errors).toEqual([]);
  });
