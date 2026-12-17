import { expect, test } from '@playwright/test';
import { openVillage } from './open-village';
import { TROOP_KEYS, SPELL_KEYS, isSpellKind } from '../../src/game/data';
import { SQUAD_KEYS, isSquad } from '../../src/game/squads';
import { isSiege, superOriginal } from '../../src/game/special-troops';

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  reducedMotion: 'reduce',
});

test('deploy every army card and cast every spell from the shared tray on the field', async ({
  page,
}, info) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { model: m, scene } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    scene.paused = true;
    m.state.obstacles = [];
    m.state.buildings = [makeBuilding(1, 'townhall', 36, 36, 19)];
    m.state.king = undefined;
    m.state.heroLineup = [];
    m.state.nextId = 100;
    m.state.settings.reducedMotion = true;
  });
  // One siege machine per practice attack. Spread the other families over these
  // battles to avoid loading the combat art of the whole game simultaneously.
  const siege = TROOP_KEYS.filter(isSiege);
  const groups = [
    TROOP_KEYS.filter((k) => !isSiege(k) && !superOriginal(k)),
    TROOP_KEYS.filter((k) => superOriginal(k)),
    SQUAD_KEYS,
    SPELL_KEYS,
  ];
  const played = [];
  for (const [index, machine] of siege.entries()) {
    const group = [
      ...groups.flatMap((items) => items.filter((_, i) => i % siege.length === index)),
      machine,
    ];
    const two = index % 2 === 1;
    await page.setViewportSize(two ? { width: 844, height: 390 } : { width: 390, height: 844 });
    await page.evaluate(
      async ({ group, two }) => {
        const { model: m, hud, scene } = window.__game;
        const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
        const { isSpellKind } = await import('/src/game/data.ts');
        if (m.battle) m.returnHome();
        m.state.settings.twoRowDeployment = two;
        m.state.army = emptyArmy();
        m.state.spells = emptySpells();
        for (const k of group) {
          if (isSpellKind(k)) m.state.spells[k] = 1;
          else m.state.army[k] = 1;
        }
        m.startBattle(0, true);
        scene.sync();
        hud.render();
      },
      { group, two },
    );
    const tray = page.locator('#deployment-cards');
    await expect(tray).toHaveAttribute('data-rows', two ? '2' : '1');
    await page.waitForFunction(() => !window.__game.scene.battleArtPending());
    for (const kind of group) {
      const family = isSpellKind(kind) ? 'spell' : isSquad(kind) ? 'squad' : 'troop';
      const action = family + ':' + kind;
      const card = tray.locator(`[data-action="${action}"]`);
      if ((await card.getAttribute('aria-pressed')) !== 'true') await card.tap();
      await expect(card, action).toHaveAttribute('aria-pressed', 'true');
      await expect(card, action).toHaveAttribute('data-card-state', 'selected');
      await expect(card, action).toBeInViewport({ ratio: 0.98 });
      const point = await page.evaluate(() => {
        const { model, scene } = window.__game;
        for (let x = 23; x > 3; x--) {
          const p = scene.screenFor(x, x);
          if (
            !model.deployBlocked(x, x) &&
            scene.isMapScreenPoint(p.x, p.y) &&
            document.elementFromPoint(p.x, p.y) === scene.game.canvas
          )
            return p;
        }
        throw Error('Missing open deployment tile');
      });
      if (index < 2 && kind === group.find(isSpellKind))
        await page.screenshot({ path: info.outputPath('spell-' + index + '.png') });
      await page.touchscreen.tap(point.x, point.y);
      const result = await page.evaluate(async (kind) => {
        const { model: m } = window.__game;
        const { isSpellKind } = await import('/src/game/data.ts');
        const b = m.battle!;
        return isSpellKind(kind)
          ? [b.spells[kind], m.state.spells[kind]]
          : [b.remaining[kind], m.state.army[kind]];
      }, kind);
      expect(result, action + ' spends one in practice and leaves home stock intact').toEqual([
        0, 1,
      ]);
      if (kind === machine) {
        const end = tray.locator('[data-action="siege-end"]');
        await end.tap();
        await expect(end).toHaveCount(0);
      }
      await expect(card, action).toBeDisabled();
      await expect(card, action).toHaveAttribute('data-card-state', 'depleted');
      played.push(kind);
    }
  }
  expect(played.sort()).toEqual([...TROOP_KEYS, ...SQUAD_KEYS, ...SPELL_KEYS].sort());
  expect(errors).toEqual([]);
});
