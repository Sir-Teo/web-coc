import { openVillage } from './open-village';
import { expect, test } from '@playwright/test';
import { useDevelopedVillage } from './developed-village';

const destinations = {
  'magic-items': 'Village · Inventory',
  trader: 'Village · Market',
  'trader-equipment': 'Village · Market',
  builders: 'Village · Builders',
  treasury: 'Village · Resources',
  starter: 'Progress · Rewards',
  blacksmith: 'Army · Equipment',
  heroes: 'Army · Heroes',
  journey: 'Progress · Heroes',
  crafting: 'Village · Defenses',
  helpers: 'Village · Builders',
  pets: 'Army · Companions',
  progression: 'Progress · Town Hall',
  research: 'Army · Research',
  campaign: 'Battle · Campaign',
  'campaign-scout': 'Battle · Scout',
  'practice-cargo': 'Battle · Practice',
  settings: 'Options',
  buildings: 'Village · Buildings',
  achievements: 'Progress · Achievements',
  help: 'Village · Guide',
  info: 'Village · Buildings',
  layouts: 'Village · Layout editor',
  'troop-info': 'Army · Troops',
  'spell-info': 'Army · Spells',
  'army-presets': 'Army · Recipes',
  cookbook: 'Army · Recipes',
  'battle-log': 'Battle · Battle log',
  'merge-details': 'Village · Defenses',
} as const;

for (const [width, height] of [
  [1200, 800],
  [390, 844],
  [320, 568],
  [568, 320],
  [844, 390],
]) {
  test(`game destinations share a navigable window frame at ${width}×${height}`, async ({
    page,
  }, info) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openVillage(page);
    await useDevelopedVillage(page);
    await page.evaluate(async () => {
      const { makeBuilding } = await import('/src/game/model.ts');
      const { model: m, hud } = window.__game;
      m.townhall!.level = 18;
      m.state.king = { level: 20 };
      const station = makeBuilding(m.state.nextId++, 'craftingstation', 24, 14);
      m.state.buildings.push(
        makeBuilding(m.state.nextId++, 'herohall', 4, 4, 6),
        makeBuilding(m.state.nextId++, 'blacksmith', 8, 4, 4),
        makeBuilding(m.state.nextId++, 'pethouse', 28, 28, 6),
        makeBuilding(m.state.nextId++, 'clancastle', 32, 20, 9),
        makeBuilding(m.state.nextId++, 'helperhut', 24, 4),
        makeBuilding(m.state.nextId++, 'workshop', 34, 30, 4),
        station,
      );
      m.state.army.wallwrecker = 1;
      // Direct open is the existing QA hook; set the same station context
      // that the building's Crafting button would supply.
      hud.craftingStation = station.id;
      m.changed();
    });

    await page.locator('.shop-btn').click();
    const drawer = page.locator('[data-drawer="shop"]');
    await expect(drawer).toBeVisible();
    const header = await drawer
      .locator('.drawer-head')
      .evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(header).toContain('linear-gradient');
    await expect(drawer.locator('.tab[aria-selected="true"]')).toHaveText('All');
    await drawer.locator('[data-action="tab:Resources"]').click();
    await expect(drawer.locator('.tab[aria-selected="true"]')).toHaveText('Resources');
    await drawer.locator('[data-action="close-drawer"]').click();

    const editArmy = page.getByRole('button', { name: 'Edit Army', exact: true });
    await expect(editArmy).toBeInViewport({ ratio: 1 });
    await editArmy.click();
    const army = page.locator('[data-drawer="army"]');
    await expect(army.locator('.drawer-head')).toHaveCSS('background-image', header);
    const armyShortcuts = army.locator('.army-action-compact');
    await expect(armyShortcuts).toHaveCount(6);
    await expect(army.getByRole('tab')).toHaveCount(3);
    if (width <= 700) {
      // Iteration 04 retains captions on narrow landscape and smaller phones,
      // not just tall portrait phones. Check every label, not just the first.
      for (const shortcut of await armyShortcuts.all()) await expect(shortcut).toBeVisible();
      await expect(army.getByRole('tab', { name: 'Saved Recipes', exact: true })).toBeVisible();
    } else {
      await expect(armyShortcuts.first()).toBeHidden();
    }
    await army.locator('[data-action="close-drawer"]').click();

    for (const [panel, section] of Object.entries(destinations)) {
      // Most facilities are unlocked in the fixture. The generic direct-open hook
      // exercises the common dialog shell without depending on dozens of gameplay actions.
      await page.evaluate((panel) => {
        const { model, hud } = window.__game;
        if (panel === 'info') model.selected = model.townhall!.id;
        hud.show(panel);
      }, panel);
      const modal = page.locator(`[data-panel="${panel}"]`);
      await expect(modal, panel).toBeVisible();
      const nativeFrame: Record<string, string> = {
        'magic-items': 'inventory-window',
        treasury: 'inventory-window',
        pets: 'pets-frame',
        layouts: 'layout-frame',
        info: 'info-frame',
        'battle-log': 'log-frame',
        settings: 'settings-frame',
        achievements: 'popup-profile',
        help: 'popup-guide',
        research: 'queue-laboratory',
        blacksmith: 'smith-window',
      };
      if (nativeFrame[panel]) {
        await expect(modal).toHaveCSS(
          'border-image-source',
          new RegExp(nativeFrame[panel] + '[.]png'),
        );
      } else if ((await modal.getAttribute('data-frame')) === 'template') {
        await expect(modal.locator('.modal-header')).toHaveCSS(
          'border-image-source',
          /popup-template[.]png/,
        );
      } else if (panel === 'campaign') {
        await expect(modal.locator('.attack-header')).toHaveCSS(
          'background-image',
          /attack-menu-header[.]png/,
        );
      } else if (panel === 'army-presets' || panel === 'cookbook') {
        await expect(modal.locator('.training-header')).toHaveCSS(
          'background-image',
          /army-header[.]png/,
        );
      } else if (
        panel === 'builders' &&
        (await modal
          .locator('.modal-header')
          .evaluate((el) => getComputedStyle(el).backgroundImage === 'none'))
      ) {
        expect(
          await modal.evaluate((el) => getComputedStyle(el, '::after').borderImageSource),
        ).toContain('queue-frame.png');
      } else if (panel === 'heroes' || panel === 'journey') {
        await expect(modal.locator('.modal-header')).toHaveCSS(
          'background-image',
          /linear-gradient/,
        );
      } else {
        await expect(modal.locator('.modal-header')).toHaveCSS('background-image', header);
      }
      if (!['campaign', 'troop-info', 'spell-info'].includes(panel))
        await expect(modal.locator('.window-location')).toHaveText(section);
      await expect(modal.locator('#modal-description')).not.toBeEmpty();
      await expect(modal.locator('#modal-title')).not.toBeEmpty();
      const close = modal.getByRole('button', { name: 'Close dialog' });
      await expect(close, panel).toBeInViewport({ ratio: 1 });
      const layout = await modal.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const bodyElement = element.querySelector('.modal-body');
        const body = bodyElement?.getBoundingClientRect();
        const footer = element.querySelector('.modal-footer');
        const close = element.querySelector('.close-btn')!.getBoundingClientRect();
        const hit = document.elementFromPoint(
          close.x + close.width / 2,
          close.y + close.height / 2,
        );
        return {
          onScreen:
            box.left >= -1 &&
            box.right <= innerWidth + 1 &&
            box.top >= -1 &&
            box.bottom <= innerHeight + 1,
          bodyVisible: !body || body.height > 0,
          bodyOverflow: Math.max(
            0,
            (bodyElement?.scrollWidth ?? 0) - (bodyElement?.clientWidth ?? 0),
          ),
          footerOverflow: Math.max(0, (footer?.scrollWidth ?? 0) - (footer?.clientWidth ?? 0)),
          closeUsable: !!hit?.closest('.close-btn'),
          frameFits: [
            ...element.querySelectorAll<HTMLElement>(
              '.modal-header, .modal-header:not(:has(.hall-tabs)) .panel-heading, .modal-header:not(:has(.hall-tabs)) h1, .hall-tabs button, .training-tab',
            ),
          ].every((el) => el.scrollWidth <= el.clientWidth + 1),
          targets: [...element.querySelectorAll<HTMLElement>('.modal-header button')].every(
            (el) => el.offsetWidth >= 44 && el.offsetHeight >= 44,
          ),
        };
      });
      expect(layout, `${panel} at ${width}×${height}`).toEqual({
        onScreen: true,
        bodyVisible: true,
        bodyOverflow: 0,
        footerOverflow: 0,
        closeUsable: true,
        frameFits: true,
        targets: true,
      });
      if (panel === 'research') {
        expect(
          await modal
            .locator('.research-body')
            .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          'Research cards must be fully visible across the grid',
        ).toBe(true);
      }
      if (panel === 'campaign' && width === 390) {
        const [filter, section] = await Promise.all([
          page.locator('#campaign-filter').boundingBox(),
          page.locator('#campaign-section').boundingBox(),
        ]);
        expect(filter!.y).toBeCloseTo(section!.y, 0);
        expect(filter!.x + filter!.width).toBeLessThan(section!.x);
        await page.screenshot({ path: info.outputPath('campaign.png') });
      }
      if (['blacksmith', 'research', 'settings'].includes(panel)) {
        await page.screenshot({ path: info.outputPath(`${panel}.png`) });
      }
      await close.click();
    }
    expect(errors).toEqual([]);
  });
}
