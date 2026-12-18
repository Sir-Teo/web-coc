import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { HeroKind } from '../../src/game/native-hero-data';
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const evidence = 'output/ui-page-iterations/21-hero-hall';
const kinds: HeroKind[] = ['king', 'queen', 'prince', 'warden', 'champion', 'duke'];
async function boot(page: Page) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  if (await page.locator('[data-action="skip-tutorial"]').count())
    await page.locator('[data-action="skip-tutorial"]').tap();
  await page.evaluate(async () => {
    const { model: m, hud, scene, game } = window.__game;
    scene.paused = true;
    game.loop.sleep();
    const { makeBuilding } = await import('/src/game/model.ts');
    const { HERO_KINDS } = await import('/src/game/native-hero-data.ts');
    const initial = structuredClone(m.state);
    window.__heroHallFixture = (th, profile = 'normal', open = true) => {
      m.state = structuredClone(initial);
      m.state.buildings = [
        makeBuilding(1001, 'townhall', 20, 20, th),
        makeBuilding(1002, 'builder', 3, 3, 1),
        makeBuilding(1003, 'builder', 6, 3, 1),
      ];
      m.state.obstacles = [];
      m.state.decorations = [];
      m.state.king = undefined;
      m.state.heroes = {};
      m.state.heroLineup = [];
      m.state.pets = { levels: {}, assigned: {} };
      m.state.magicItems = {};
      m.state.boosts = {};
      m.state.wardenMode = 'ground';
      m.state.gold = m.state.elixir = 1e9;
      m.state.dark = 1e7;
      m.state.gems = 1e6;
      const max = m.maxLevel('herohall');
      if (max && profile !== 'missing') {
        const hall = makeBuilding(1004, 'herohall', 28, 20, profile === 'hall-low' ? 1 : max);
        if (profile === 'constructing') {
          hall.level = 1;
          hall.constructing = true;
          hall.upgradeEnd = m.clock + 600000;
        }
        if (profile === 'hall-upgrade' && max > 1) {
          hall.level = max - 1;
          hall.upgradeEnd = m.clock + 600000;
        }
        m.state.buildings.push(hall);
      }
      if (m.heroHall && profile !== 'joining')
        for (const kind of HERO_KINDS.filter((k) => m.heroUnlocked(k))) {
          const p = {
            level:
              profile === 'cap' ? (kind === 'king' ? m.heroMaxLevel : m.heroLevelMax(kind)) : 1,
          };
          if (kind === 'king') m.state.king = p;
          else m.state.heroes[kind] = p;
          if (
            ['working', 'finish-short', 'cancel'].includes(profile) &&
            (kind === 'king' ? m.heroMaxLevel : m.heroLevelMax(kind)) > 1
          ) {
            p.upgradeStart = m.clock;
            p.upgradeEnd = m.clock + 3600000;
          }
        }
      if (['short', 'offer'].includes(profile)) m.state.gold = m.state.elixir = m.state.dark = 0;
      if (profile === 'offer' || (profile === 'cap' && th === 19))
        for (const kind of ['goldstorage', 'elixirstorage', 'darkstorage'])
          for (let i = 0; i < m.maxCount(kind); i++)
            m.state.buildings.push(
              makeBuilding(1100 + m.state.buildings.length, kind, 4 + i * 4, 28, m.maxLevel(kind)),
            );
      if (profile === 'busy')
        for (let i = 0; i < 2; i++) {
          const b = makeBuilding(1020 + i, 'goldmine', 6 + i * 3, 18, 1);
          b.upgradeEnd = m.clock + 600000;
          m.state.buildings.push(b);
        }
      if (profile === 'finish-short') m.state.gems = 0;
      m.state.magicItems = ['working', 'finish-short', 'cancel'].includes(profile)
        ? { 'book-of-heroes': 1 }
        : { 'hammer-of-heroes': 1 };
      if (profile === 'boosted') {
        m.state.boosts = { heroes: { start: m.clock, end: m.clock + 3600000, applied: m.clock } };
        m.state.wardenMode = 'air';
        if (m.maxLevel('pethouse')) {
          m.state.buildings.push(makeBuilding(1005, 'pethouse', 32, 20, m.maxLevel('pethouse')));
          m.state.pets = { levels: { lassi: 1 }, assigned: { king: 'lassi' } };
        }
      }
      m.selected = null;
      if (open) {
        hud.show('heroes');
        hud.heroCancelConfirm = profile === 'cancel' ? 'king' : null;
        hud.render();
      } else {
        scene.sync();
        hud.render();
      }
    };
  });
}
const setup = (page: Page, th: number, profile = 'normal', open = true) =>
  page.evaluate(({ th, profile, open }) => window.__heroHallFixture(th, profile, open), {
    th,
    profile,
    open,
  });
const hall = (page: Page) => page.getByRole('dialog', { name: 'Hero Hall', exact: true });
async function jump(page: Page, kind: HeroKind) {
  await hall(page).getByRole('combobox', { name: 'Jump to hero' }).selectOption(kind);
  await hall(page).getByRole('button', { name: 'View selected hero' }).tap();
  await expect(page.locator(`#hero-hall-heading-${kind}`)).toBeFocused();
}

test('all Town Hall tiers, roster states, quotes and Hero Hall controls fit five viewports', async ({
  page,
}) => {
  test.setTimeout(150000);
  await boot(page);
  const audit = [];
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [844, 390],
    [1440, 960],
  ]) {
    await page.setViewportSize({ width, height });
    const samples = await page.evaluate(async () => {
      const { model: m, hud } = window.__game;
      const { HERO_KINDS, heroUnlockHall, heroUnlockTownHall } =
        await import('/src/game/native-hero-data.ts');
      const { heroHallState, heroHallUpgradeView } = await import('/src/ui/hero-hall.ts');
      const { projectTime } = await import('/src/ui/project-time.ts');
      const out = [],
        cases = [];
      for (let th = 1; th <= 19; th++) {
        cases.push([th, 'normal']);
        if (th >= 4)
          for (const p of ['cap', 'short', 'busy', 'working', 'finish-short', 'boosted', 'cancel'])
            cases.push([th, p]);
      }
      cases.push(
        [4, 'missing'],
        [18, 'missing'],
        [4, 'constructing'],
        [18, 'hall-low'],
        [18, 'hall-upgrade'],
        [18, 'joining'],
        [18, 'offer'],
      );
      for (const [th, profile] of cases) {
        window.__heroHallFixture(th, profile);
        const panel = document.querySelector<HTMLElement>('[data-panel="heroes"]')!,
          body = panel.querySelector<HTMLElement>('.modal-body')!,
          controls = [],
          failures = [];
        const state = heroHallState(m);
        if (body.dataset.hallState !== state.state) failures.push('Hall state');
        if (state.hall) {
          const cards = [...body.querySelectorAll<HTMLElement>('[data-hero]')];
          if (cards.length !== 6) failures.push('roster count');
          const ready = m.heroSetups();
          if (
            body.querySelectorAll('[data-hero-hall-slot]').length !== m.heroSlotCount ||
            body.querySelectorAll('[data-slot-state="ready"]').length !== ready.length
          )
            failures.push('slot readiness');
          for (const kind of HERO_KINDS) {
            const card = body.querySelector<HTMLElement>(`[data-hero="${kind}"]`)!,
              view = heroHallUpgradeView(m, kind);
            if (!m.heroUnlocked(kind)) {
              if (
                card.dataset.heroRosterState !== 'locked' ||
                !card.innerText.includes(
                  `Town Hall ${heroUnlockTownHall(kind)} and Hero Hall ${heroUnlockHall(kind)}`,
                )
              )
                failures.push(`${kind} gate`);
              continue;
            }
            if (!view) {
              if (card.dataset.heroRosterState !== 'joining') failures.push(`${kind} joining`);
              continue;
            }
            const upgrade = card.querySelector<HTMLElement>('[data-hero-upgrade-state]')!;
            if (upgrade.dataset.heroUpgradeState !== view.state) failures.push(`${kind} state`);
            if (
              view.state === 'capped' &&
              view.missingGates.some((g) => !upgrade.innerText.includes(g)) &&
              !(kind === 'king' && m.townhallLevel < 7)
            )
              failures.push(`${kind} cap`);
            if (view.state === 'working') {
              const btn = upgrade.querySelector<HTMLButtonElement>(
                `[data-action="hero-finish:${kind}"]`,
              );
              if (
                !btn ||
                btn.disabled === view.canFinish ||
                !btn.innerText.includes(String(view.finishCost))
              )
                failures.push(`${kind} finish`);
            } else if (!view.capped && view.quote) {
              const btn = upgrade.querySelector<HTMLButtonElement>(
                `[data-action="hero-upgrade:${kind}"]`,
              );
              if (
                !btn ||
                btn.disabled === view.canUpgrade ||
                !upgrade.innerText.includes(view.quote.cost.toLocaleString('en-US')) ||
                !upgrade.innerText.includes(projectTime(view.quote.seconds))
              )
                failures.push(`${kind} quote`);
            }
          }
        }
        if (body.scrollWidth > body.clientWidth + 2) failures.push('body overflow');
        for (const el of panel.querySelectorAll<HTMLButtonElement | HTMLSelectElement>(
          'button,select',
        )) {
          el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          const r = el.getBoundingClientRect(),
            p = panel.getBoundingClientRect();
          const good =
            r.width >= 44 &&
            r.height >= 44 &&
            r.left >= p.left - 1 &&
            r.right <= p.right + 1 &&
            r.top >= p.top - 1 &&
            r.bottom <= p.bottom + 1 &&
            (el.disabled ||
              el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)));
          controls.push({ action: el.dataset.action || el.id, good });
          if (!good) failures.push(`control ${el.dataset.action || el.id}`);
        }
        out.push({
          th,
          profile,
          failures,
          controls,
          cards: body.querySelectorAll('[data-hero]').length,
        });
        hud.closePanel();
      }
      return out;
    });
    for (const s of samples)
      expect(s.failures, `${s.th} ${s.profile} ${width}×${height}`).toEqual([]);
    audit.push({ width, height, samples });
  }
  mkdirSync(evidence, { recursive: true });
  writeFileSync(`${evidence}/regression-audit.json`, JSON.stringify(audit, null, 2));
});

test('every hero jump, upgrade, cancellation, book, gem finish, hammer and equipment link operates on the named hero', async ({
  page,
}) => {
  test.setTimeout(150000);
  await boot(page);
  await setup(page, 18);
  for (const kind of kinds) {
    await jump(page, kind);
    const card = hall(page).locator(`[data-hero="${kind}"]`);
    const quote = await page.evaluate(async (kind) => {
      const { model: m } = window.__game;
      const { heroHallUpgradeView } = await import('/src/ui/hero-hall.ts');
      const v = heroHallUpgradeView(m, kind)!;
      m.state.magicItems = { 'book-of-heroes': 1, 'hammer-of-heroes': 1 };
      window.__game.hud.render();
      return { quote: v.quote, balance: v.balance, level: v.hero.level };
    }, kind);
    const upgrade = card.locator(`[data-action="hero-upgrade:${kind}"]`);
    await upgrade.tap();
    await expect(card.locator(`[data-hero-timer="${kind}"]`)).toBeVisible();
    expect(await page.evaluate((r) => window.__game.model.state[r], quote.quote.resource)).toBe(
      quote.balance - quote.quote.cost,
    );
    await card.getByRole('button', { name: 'Cancel upgrade', exact: true }).tap();
    await card.getByRole('button', { name: 'Keep upgrading', exact: true }).tap();
    await expect(card.getByRole('button', { name: 'Cancel upgrade', exact: true })).toBeFocused();
    await card.getByRole('button', { name: 'Cancel upgrade', exact: true }).tap();
    await card.getByRole('button', { name: 'Confirm cancellation', exact: true }).tap();
    await expect(upgrade).toBeFocused();
    await upgrade.tap();
    await card.locator(`[data-action="book-hero:${kind}"]`).tap();
    await expect(card).toContainText(`Level ${quote.level + 1}`);
    await upgrade.tap();
    await card.locator(`[data-action="hero-finish:${kind}"]`).tap();
    await page.locator('[data-action="confirm-finish"]').tap();
    await expect(card).toContainText(`Level ${quote.level + 2}`);
    await card.locator(`[data-action="hammer-hero:${kind}"]`).tap();
    await expect(card).toContainText(`Level ${quote.level + 3}`);
    const equipment = card.getByRole('button', { name: 'View equipment', exact: true });
    for (let i = 0; i < (await equipment.count()); i++) {
      await equipment.nth(i).tap();
      await expect(page.locator('[data-panel="blacksmith"]')).toBeVisible();
      await page.getByRole('button', { name: 'Back to Hero Hall', exact: true }).tap();
      await expect(equipment.nth(i)).toBeFocused();
    }
    const pet = card.getByRole('button', { name: 'Manage pets', exact: true });
    await pet.tap();
    await expect(page.locator('[data-panel="pets"]')).toBeVisible();
    await page.getByRole('button', { name: 'Back to Hero Hall', exact: true }).tap();
    await expect(pet).toBeFocused();
  }
});

for (const kind of kinds)
  test(`live quote and gem offer preserve ${kind} identity and reject a stale payment`, async ({
    page,
  }) => {
    await boot(page);
    await setup(page, 18, 'offer');
    await jump(page, kind);
    const card = hall(page).locator(`[data-hero="${kind}"]`),
      upgrade = card.locator(`[data-action="hero-upgrade:${kind}"]`);
    await expect(upgrade).toContainText('Review missing resources');
    const quote = await page.evaluate(async (kind) => {
      const { model: m } = window.__game;
      const { heroUpgradeQuote } = await import('/src/game/native-hero-data.ts');
      return { q: heroUpgradeQuote(kind, 1), gems: m.state.gems };
    }, kind);
    await upgrade.focus();
    const node = await upgrade.elementHandle();
    await page.evaluate(({ resource, cost }) => {
      const { model: m, hud } = window.__game;
      m.state[resource] = cost;
      hud.updateLive();
    }, quote.q);
    await expect(upgrade).toContainText('Upgrade to 2');
    expect(
      await card.evaluate((el) => {
        const observer = new MutationObserver(() => {});
        observer.observe(el.querySelector('[data-hero-upgrade-state]')!, {
          attributes: true,
          childList: true,
          characterData: true,
          subtree: true,
        });
        window.__game.hud.updateLive();
        const writes = observer.takeRecords().map((r) => r.attributeName ?? r.type);
        observer.disconnect();
        return writes;
      }),
    ).toEqual([]);
    expect(await node!.evaluate((el) => el.isConnected)).toBe(true);
    await expect(upgrade).toBeFocused();
    await page.evaluate((resource) => {
      const { model: m, hud } = window.__game;
      m.state[resource] = 0;
      hud.updateLive();
    }, quote.q.resource);
    await upgrade.tap();
    const offer = page.locator('[data-panel="shortfall"]');
    await expect(offer).toBeVisible();
    await expect(offer).toContainText(kind === 'warden' ? 'Elixir' : 'Dark Elixir');
    const price = await page.evaluate(() => window.__game.model.shortfallOffer.gems);
    await offer.getByRole('button', { name: 'Close dialog' }).tap();
    await expect(upgrade).toBeFocused();
    await upgrade.tap();
    await page.evaluate((kind) => {
      const { model: m } = window.__game;
      m.heroProgress(kind).level = 2;
    }, kind);
    await offer.locator('[data-shortfall-primary]').tap();
    await expect(hall(page)).toBeVisible();
    expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(quote.gems);
    expect(
      await page.evaluate((kind) => window.__game.model.heroProgress(kind).upgradeEnd, kind),
    ).toBeUndefined();
    await page.evaluate((kind) => {
      const { model: m, hud } = window.__game;
      m.heroProgress(kind).level = 1;
      hud.render();
    }, kind);
    await upgrade.tap();
    await offer.locator('[data-action="shortfall-buy"]').tap();
    await expect(hall(page)).toBeVisible();
    expect(await page.evaluate(() => window.__game.model.state.gems)).toBe(quote.gems - price);
    await expect(card.locator(`[data-hero-timer="${kind}"]`)).toBeVisible();
    await expect(card.locator(`[data-action="hero-finish:${kind}"]`)).toBeFocused();
    expect(
      await page.evaluate((resource) => window.__game.model.state[resource], quote.q.resource),
    ).toBe(0);
  });

test('every hero swap uses the named slot and practice deploys the selected ready lineup', async ({
  page,
}) => {
  await boot(page);
  await setup(page, 18);
  for (const kind of kinds) {
    const previous = kinds.filter((k) => k !== kind).slice(0, 4);
    await page.evaluate((lineup) => {
      const { model: m, hud } = window.__game;
      m.setHeroLineup(lineup);
      hud.render();
    }, previous);
    await jump(page, kind);
    await hall(page).locator(`[data-action="hero-lineup:${kind}"]`).tap();
    expect(await page.evaluate(() => window.__game.model.heroLineup)).toEqual([
      ...previous.slice(0, 3),
      kind,
    ]);
    await expect(page.locator(`#hero-hall-heading-${kind}`)).toBeFocused();
  }
  const lineup = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { emptyArmy, emptySpells } = await import('/src/game/army.ts');
    m.state.army = emptyArmy();
    m.state.spells = emptySpells();
    m.state.queue = [];
    m.state.spellQueue = [];
    hud.render();
    return m.heroSetups().map((h) => h.kind);
  });
  await hall(page).getByRole('button', { name: 'Practice with this army' }).tap();
  await expect(hall(page)).toHaveCount(0);
  expect(
    await page.evaluate(() => ({
      practice: window.__game.model.battle?.practice,
      lineup: window.__game.model.battle?.nativeHeroes?.map((h) => h.kind),
    })),
  ).toEqual({ practice: true, lineup });
});

test('missing and under-construction Hall actions and safe-area roster navigation are reachable', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'CDP safe area simulation');
  const cdp = await page.context().newCDPSession(page);
  await boot(page);
  await setup(page, 4, 'missing');
  await hall(page).getByRole('button', { name: 'Find Hero Hall' }).tap();
  await expect(page.locator('[data-action="build:herohall"]')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.shop-strip')).toBeVisible();
  await page.locator('[data-action="close-drawer"]').tap();
  await setup(page, 4, 'constructing');
  await hall(page).getByRole('button', { name: 'Locate Hero Hall' }).tap();
  expect(await page.evaluate(() => window.__game.model.selected)).toBe(1004);
  for (const { width, height, insets } of [
    { width: 320, height: 568, insets: { top: 44, left: 0, right: 0, bottom: 24 } },
    { width: 568, height: 320, insets: { top: 0, left: 44, right: 44, bottom: 21 } },
  ]) {
    await page.setViewportSize({ width, height });
    await cdp.send('Emulation.setSafeAreaInsetsOverride' as never, { insets } as never);
    await setup(page, 18, 'boosted');
    const dialog = hall(page);
    const failures = await dialog.evaluate(
      (el, safe) =>
        Array.from(el.querySelectorAll<HTMLButtonElement | HTMLSelectElement>('button,select'))
          .filter((btn) => {
            btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            const r = btn.getBoundingClientRect();
            return (
              r.left < safe.left - 1 ||
              r.right > innerWidth - safe.right + 1 ||
              r.top < safe.top - 1 ||
              r.bottom > innerHeight - safe.bottom + 1 ||
              r.width < 44 ||
              r.height < 44 ||
              (!btn.disabled &&
                !btn.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
            );
          })
          .map((btn) => btn.dataset.action || btn.id),
      insets,
    );
    expect(failures).toEqual([]);
    await jump(page, 'duke');
    await dialog.getByRole('button', { name: 'Close dialog' }).tap();
    await expect(dialog).toHaveCount(0);
  }
});

test('APK Hero Hall cards navigate to the named review and shortcuts without spending', async ({
  page,
}) => {
  await boot(page);
  const panel = hall(page);
  const out = 'output/menu-evidence/hero-hall-19';
  mkdirSync(out, { recursive: true });
  for (const [width, height, th, profile] of [
    [1440, 960, 18, 'boosted'],
    [844, 390, 18, 'working'],
    [568, 320, 18, 'short'],
    [390, 844, 10, 'normal'],
    [320, 568, 4, 'normal'],
  ] as const) {
    await page.setViewportSize({ width, height });
    await setup(page, th, profile);
    const gallery = panel.locator('.hall-gallery');
    await expect(gallery.locator('[data-hall-tile]')).toHaveCount(6);
    await gallery.evaluate(async (el) => {
      await document.fonts.ready;
      await Promise.all([...el.querySelectorAll('img')].map((im) => im.decode()));
    });
    await page.screenshot({ path: `${out}/${profile}-${width}.png` });
    const balances = () =>
      page.evaluate(() => {
        const { dark, elixir, gems } = window.__game.model.state;
        return [dark, elixir, gems];
      });
    const before = await balances();
    await gallery.locator('[data-action="hall-scroll:right"]').tap();
    await expect(gallery.locator('.hall-face:focus')).toBeInViewport();
    await gallery.locator('[data-action="hall-scroll:left"]').tap();
    if (th >= 7) {
      const positions = await gallery.locator('[data-hall-tile="king"]').evaluate((tile) => {
        const card = tile.getBoundingClientRect();
        return ['.hall-defending', '.hall-attacking', '.hall-info'].map((selector) => {
          const rect = tile.querySelector(selector)!.getBoundingClientRect();
          return {
            x: ((rect.left + rect.width / 2 - card.left) * 248) / card.width - 124.75,
            y: ((rect.top + rect.height / 2 - card.top) * 453) / card.height - 238.3,
            target: Math.min(rect.width, rect.height),
          };
        });
      });
      for (const [i, pos] of positions.entries()) {
        expect(pos.x).toBeCloseTo([-85.65, 86.05, 82.4][i], 0);
        expect(pos.y).toBeCloseTo(i === 2 ? -190.5 : -97, 0);
        if (i < 2) expect(pos.target).toBeGreaterThanOrEqual(44);
      }
      await panel.locator('.hall-tabs [data-action="journey"]').tap();
      await page.getByRole('button', { name: 'Back to Hero Hall' }).tap();
      await gallery.locator('[data-action="hall-defence"]').tap();
      await expect(gallery.locator('#hall-defence')).toBeInViewport();
      if (profile === 'boosted') {
        await page.evaluate(() => {
          const { model, hud } = window.__game;
          model.state.wardenMode = 'ground';
          hud.render();
        });
        await expect(gallery.locator('#hall-defence')).toBeInViewport();
      }
      await gallery.locator('[data-action="hall-defence"]').tap();
      await gallery.locator('[data-action="hall-review:king"]').tap();
      const review = panel.locator('[data-hero="king"] .hero-hall-upgrade');
      if (profile === 'working') {
        const prompt = page.locator('[data-panel="speedup"]');
        await expect(prompt).toContainText('Barbarian King');
        await page.keyboard.press('Escape');
        await expect(gallery.locator('[data-action="hall-review:king"]')).toBeFocused();
        await jump(page, 'king');
      } else await expect(review).toBeFocused();
      if (profile === 'boosted') {
        // A refreshed roster replaces the DOM while the player is reviewing a hero.
        await review.evaluate((section) => {
          const { model, hud } = window.__game;
          model.state.wardenMode = 'air';
          hud.render();
          if (section.isConnected) throw new Error('Expected a roster rebuild');
        });
        await expect(review).toBeFocused();
      }
      await panel.locator('[data-action="hall-return:king"]').tap();
      await expect(gallery.locator('[data-action="hero-jump:king"]')).toBeFocused();
    }
    if (th < 7) {
      await expect(gallery.locator('[data-hall-tile="king"]')).toContainText('Town Hall 7');
    }
    if (profile === 'working') {
      await gallery.locator('[data-action="hall-cancel:queen"]').tap();
      await expect(panel.locator('[data-action="hero-cancel-keep"]')).toBeFocused();
      await panel.locator('[data-action="hero-cancel-keep"]').tap();
      await panel.locator('[data-action="hall-home"]').tap();
      await expect(gallery.locator('[data-action="hero-jump:queen"]')).toBeFocused();
    }
    if (profile === 'boosted') {
      for (const name of ['blacksmith', 'pets']) {
        await gallery.locator(`[data-action="${name}"]`).tap();
        await expect(page.locator(`[data-panel="${name}"]`)).toBeVisible();
        await page.getByRole('button', { name: 'Back to Hero Hall' }).tap();
        await expect(gallery.locator(`[data-action="${name}"]`)).toBeFocused();
      }
    }
    const duke = gallery.locator('[data-action="hero-jump:duke"]');
    await duke.tap();
    await expect(panel.locator('#hero-hall-heading-duke')).toBeFocused();
    await panel.locator('[data-action="hall-return:duke"]').tap();
    await expect(duke).toBeFocused();
    await expect(duke).toBeInViewport({ ratio: 0.98 });
    expect(await balances()).toEqual(before);
    await panel.getByRole('button', { name: 'Close dialog' }).tap();
  }
  await setup(page, 18);
  await panel.locator('.hall-shortcuts [data-action="army"]').tap();
  await expect(page.locator('.drawer-sheet')).toBeVisible();
  await expect(panel).toHaveCount(0);
});

test('Hero Hall 13 lets a player choose any attack slot and review the last upgrade', async ({
  page,
}, info) => {
  await boot(page);
  const panel = hall(page);
  const gallery = panel.locator('.hall-gallery');
  const lineup = () => page.evaluate(() => window.__game.model.heroLineup);
  const picker = gallery.locator('#hall-swap');
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [1200, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await setup(page, 19, 'cap');
    await expect(gallery.locator('[data-level-state=max]')).toHaveText([
      '115',
      '115',
      '100',
      '90',
      '60',
      '30',
    ]);
    const open = gallery.locator('[data-action="hall-swap:duke"]');
    await open.tap();
    await expect(picker).toBeInViewport({ ratio: 1 });
    await expect(picker.locator('button')).toHaveCount(4);
    await picker.evaluate(async (el) => {
      await Promise.all([...el.querySelectorAll('img')].map((im) => im.decode()));
    });
    expect(
      await picker.locator('.hall-level').evaluateAll((badges) =>
        badges.every((b) => {
          const rect = b.getBoundingClientRect();
          const card = b.parentElement!.getBoundingClientRect();
          return (
            rect.left >= card.left &&
            rect.top >= card.top + card.height / 2 &&
            rect.bottom <= card.bottom + 1
          );
        }),
      ),
    ).toBe(true);
    await page.screenshot({ path: info.outputPath(`swap-${width}.png`) });
    await page.keyboard.press('Escape');
    await expect(picker).toBeHidden();
    await expect(open).toBeFocused();
    await open.tap();
    await picker.getByRole('button', { name: 'Replace Archer Queen with Dragon Duke' }).tap();
    expect(await lineup()).toEqual(['king', 'duke', 'prince', 'warden']);
    await expect(gallery.locator('[data-action="hero-jump:duke"]')).toBeFocused();
    await open.tap();
    await expect(picker.locator('button')).toHaveCount(2);
    await picker.getByRole('button', { name: 'Replace Dragon Duke with Royal Champion' }).tap();
    expect(await lineup()).toEqual(['king', 'champion', 'prince', 'warden']);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, 19, 'cap');
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.king!.level = 114;
    m.state.dark = 520_000;
    m.state.elixir = 32_000_000;
    hud.render();
  });
  await gallery.getByRole('button', { name: /Review Barbarian King level 115, 520,000/ }).tap();
  const card = panel.locator('[data-hero="king"]');
  await expect(
    card.locator('.hero-stat-grid > div').filter({ hasText: 'Health on activation' }),
  ).toContainText('→');
  await expect(card.locator('.hero-hall-quote')).toContainText('8d');
  await expect(card.locator('.hall-cost')).toHaveText('520,000');
  await page.screenshot({ path: info.outputPath('king-review.png') });
  await card.locator('[data-action="hero-upgrade:king"]').tap();
  expect(await page.evaluate(() => window.__game.model.state.dark)).toBe(0);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.tick(m.state.king!.upgradeEnd! + 1);
    hud.render();
  });
  await expect(gallery.locator('[data-hall-tile="king"] [data-level-state=max]')).toHaveText('115');
  await expect(card.locator('[data-hero-upgrade-state=maximum]')).toBeVisible();
});

test('Hero Banners can be placed, moved and reassigned by touch before Practice', async ({
  page,
  browserName,
}) => {
  await boot(page);
  await setup(page, 10);
  const out = 'output/menu-evidence/hero-hall-19';
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.evaluate(() => {
    const { game, scene, model } = window.__game;
    model.state.nextId = 1100;
    model.setHeroLineup(['king', 'queen']);
    scene.sync();
    scene.paused = false;
    game.loop.wake();
  });
  const panel = hall(page);
  const picker = panel.locator('#hall-defence');
  const open = panel.locator('[data-action="hall-defence"]');
  await open.tap();
  await expect(picker).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(picker).toBeHidden();
  await open.tap();
  await page.screenshot({ path: `${out}/banners-${browserName}.png` });
  await picker.locator('[data-action="banner-pick:prince"]').tap();
  const place = async (x: number) => {
    await expect(page.locator('.placement-banner')).toContainText('Hero Banner');
    await expect(page.locator('.placement-quote')).toContainText('12 tiles');
    const point = await page.evaluate((x) => window.__game.scene.screenFor(x + 0.5, 24.5), x);
    await page.touchscreen.tap(point.x, point.y);
    await expect(page.locator('.decoration-context')).toBeVisible();
    expect(await page.evaluate(() => window.__game.model.heroBanners)).toEqual([
      { kind: 'hero-banner-prince', id: 1100, x, y: 24 },
    ]);
  };
  await place(24);
  await page.locator('[data-action="decoration-move:1100"]').tap();
  await place(21);
  const texture = (id: number) =>
    page.evaluate((id) => {
      const image = window.__game.scene.decorationSprites.get(id);
      return image?.visible && image.texture.key;
    }, id);
  await expect.poll(() => texture(1100)).toBe('hero-banner-prince');
  await page.screenshot({ path: `${out}/placed-${browserName}.png` });
  const info = page.locator('[data-action="banner-info:1100"]');
  await info.tap();
  const details = page.getByRole('dialog', { name: 'Hero Banner: Minion Prince' });
  await expect(details).toBeVisible();
  await expect(details.locator('[data-banner-status]')).toHaveText('Defending');
  await expect(details.locator('tr', { hasText: 'Alert radius' })).toContainText('12 tiles');
  await expect(details.locator('tr', { hasText: 'Attack range' })).toContainText('4.5 tiles');
  await expect(details.locator('tr', { hasText: 'Attack interval' })).toContainText('0.85 s');
  await page.screenshot({ path: `${out}/post-info-${browserName}.png` });
  await details.locator('[data-action="close"]').tap();
  await expect(info).toBeVisible();
  await page.locator('[data-action="banner-assign:1100"]').tap();
  await picker.locator('[data-action="banner-pick:queen,1100"]').tap();
  await expect(panel.locator('.hall-defending[data-action="banner-pick:queen"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await panel.locator('[data-action="practice"]').tap();
  await expect.poll(() => texture(-1)).toBe('hero-banner-queen');
  const result = await page.evaluate(() => {
    const battle = window.__game.model.battle!;
    return { defend: battle.defenders, attack: battle.nativeHeroes?.map((h) => h.kind) };
  });
  expect(result.attack).toEqual(['king', 'queen']);
  expect(result.defend).toMatchObject([{ hero: 'queen', home: { x: 22, y: 25 } }]);
  expect(errors).toEqual([]);
});

test('Hero Banners replace a full slot and release it from the village menu', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await boot(page);
  await setup(page, 10, 'normal', false);
  await page.evaluate(() => {
    const { model, game, scene, hud } = window.__game;
    model.state.nextId = 1100;
    model.state.settings.fullMotion = true;
    model.state.settings.reducedMotion = false;
    for (const [kind, x] of [
      ['king', 24],
      ['queen', 21],
    ] as const) {
      model.beginDecoration('hero-banner-' + kind);
      model.placeDecoration(x, 24);
    }
    scene.paused = false;
    game.loop.wake();
    scene.sync();
    hud.show('heroes');
  });
  const panel = hall(page);
  await panel.locator('.hall-defending[data-action="banner-pick:prince"]').tap();
  const picker = panel.locator('#hall-defence');
  await expect(picker).toBeInViewport({ ratio: 1 });
  await expect(picker.locator('.hall-post')).toHaveCount(2);
  await page.screenshot({ path: `output/menu-evidence/hero-hall-19/replace-${browserName}.png` });
  await picker.locator('[data-action="banner-pick:prince,1100"]').tap();
  await expect(panel.locator('.hall-defending[data-action="banner-pick:prince"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await panel.locator('.modal-header .close-btn').tap();
  const frame = () =>
    page.evaluate(() => {
      const im = window.__game.scene.decorationSprites.get(1100);
      return im?.texture.key === 'hero-banner-prince-motion' ? im.frame.name : null;
    });
  await expect.poll(frame).not.toBeNull();
  const first = await frame();
  await expect.poll(frame).not.toBe(first);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const point = await page.evaluate(() => window.__game.scene.screenFor(25, 25));
  await page.touchscreen.tap(point.x, point.y);
  await page.locator('[data-action="banner-remove:1100"]').tap();
  expect(await page.evaluate(() => window.__game.model.heroBanners)).toEqual([
    { kind: 'hero-banner-queen', id: 1101, x: 21, y: 24 },
  ]);
});

test('Hero Banners show the alert circle, assignment and upgrade state in landscape', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await boot(page);
  await setup(page, 10, 'working');
  const picker = hall(page).locator('#hall-defence');
  await hall(page).locator('[data-action="hall-defence"]').tap();
  const queen = picker.locator('[data-action="banner-pick:queen"]');
  await expect(queen).toHaveAccessibleDescription('Upgrading · Off defense');
  await expect(queen).toContainText('Off defense');
  await page.evaluate(() => {
    const { model, scene, game } = window.__game;
    model.state.nextId = 1100;
    scene.paused = false;
    game.loop.wake();
    scene.sync();
  });
  await queen.tap();
  await expect(page.locator('.placement-quote')).toContainText('13 tiles');
  const ring = await page.evaluate(async () => {
    const { model, scene, hud } = window.__game;
    if (!model.placeDecoration(24, 24)) throw Error('Queen banner placement failed');
    scene.sync();
    hud.render();
    const { iso } = await import('/src/game/scene.ts');
    const center = iso(25, 25);
    const result: number[][] = [];
    const overlay = scene.overlay;
    const original = overlay.strokeEllipse;
    try {
      overlay.strokeEllipse = function (x: number, y: number, w: number, h: number) {
        result.push([x - center.x, y - center.y, w, h]);
        return original.call(this, x, y, w, h);
      };
      scene.drawSelection();
    } finally {
      overlay.strokeEllipse = original;
    }
    return result;
  });
  expect(ring).toEqual([[0, 0, 13 * 64 * Math.SQRT2, 13 * 32 * Math.SQRT2]]);
  const info = page.locator('[data-action="banner-info:1100"]');
  await info.tap();
  const details = page.getByRole('dialog', { name: 'Hero Banner: Archer Queen' });
  await expect(details.locator('[data-banner-status]')).toContainText('Off defense');
  await expect(details.locator('tr', { hasText: 'Alert radius' })).toContainText('13 tiles');
  await expect(details.locator('tr', { hasText: 'Attack range' })).toContainText('5 tiles');
  await expect(page.locator('#toast.show')).toHaveCount(0);
  await expect(details.locator('tr', { hasText: 'Attack interval' })).toBeInViewport({ ratio: 1 });
  await expect(details.locator('.banner-details > p')).toBeInViewport({ ratio: 1 });
  await page.screenshot({
    path: `output/menu-evidence/hero-hall-19/queen-info-${browserName}.png`,
  });
  await page.evaluate(() => {
    const { model, hud } = window.__game;
    model.tick(model.clock + 3600001);
    hud.render();
  });
  await expect(details.locator('[data-banner-status]')).toHaveText('Defending');
  await expect(details.locator('thead')).toContainText('Level 2');
  await page.keyboard.press('Escape');
  await expect(info).toBeVisible();
});
