import { expect, test, type Page } from '@playwright/test';
import menuSheet from '../../reference/hud/building-menu-19.json' with { type: 'json' };
import phoneMenu from '../../reference/hud/phone-building-menu-19.json' with { type: 'json' };
import prices from '../../reference/hud/action-prices-19.json' with { type: 'json' };
import type { BuildingKind } from '../../src/game/data';
import { mkdirSync, writeFileSync } from 'node:fs';

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const evidence = 'output/ui-page-iterations/05-building';
const sizes = [
  [390, 844],
  [568, 320],
  [320, 568],
  [844, 390],
  [1440, 960],
];
const profiles = ['funded', 'maximum', 'running', 'empty-wallet', 'busy', 'gated'] as const;

async function boot(page: Page) {
  await page.goto('/?lazyart');
  await page.waitForFunction(() => window.__game?.scene.artSettled);
  await expect(page.locator('#loading')).toBeHidden();
  if (await page.locator('[data-action="skip-tutorial"]').count())
    await page.locator('[data-action="skip-tutorial"]').tap();
}

test('all building kinds, every quote state and every contextual control fit at five sizes', async ({
  page,
}) => {
  test.setTimeout(120000);
  await boot(page);
  const observations = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const samples = await page.evaluate(
      async ({ profiles, captions }) => {
        const { BUILDINGS, maxLevelFor, producedResource } = await import('/src/game/data.ts');
        const { makeBuilding } = await import('/src/game/model.ts');
        const { model: m, hud, scene } = window.__game;
        scene.paused = true;
        const original = structuredClone(m.state);
        m.addMagicItem('hammer-of-building', 10);
        m.addMagicItem('book-of-building', 10);
        m.addMagicItem('wall-ring', 10);
        const base = structuredClone(m.state);
        const result = [];
        const fmt = (value: number) => value.toLocaleString('en-US');
        for (const profile of profiles) {
          for (const kind of Object.keys(BUILDINGS) as BuildingKind[]) {
            m.cancel();
            m.state = structuredClone(base);
            const oldHall = m.townhall!;
            oldHall.level = profile === 'gated' ? 2 : 18;
            m.state.gold =
              m.state.elixir =
              m.state.dark =
                profile === 'empty-wallet' ? 0 : 200000000;
            m.state.gems = profile === 'empty-wallet' ? 0 : 10000;
            const def = BUILDINGS[kind];
            const level =
              profile === 'maximum'
                ? def.maxLevel
                : profile === 'empty-wallet'
                  ? Math.max(1, def.maxLevel - 1)
                  : profile === 'gated'
                    ? Math.max(1, maxLevelFor(kind, 2))
                    : kind === 'townhall'
                      ? 12
                      : 1;
            const b = makeBuilding(
              kind === 'townhall' ? oldHall.id : 900001,
              kind,
              oldHall.x + (kind === 'townhall' ? 0 : 3),
              oldHall.y + (kind === 'townhall' ? 0 : 3),
              level,
            );
            if (kind === 'townhall') m.state.buildings[m.state.buildings.indexOf(oldHall)] = b;
            else {
              m.state.buildings = m.state.buildings.filter(
                (v) => v.kind !== kind || kind === 'builder',
              );
              m.state.buildings.push(b);
            }
            if (profile === 'running') {
              b.upgradeStart = m.clock - 30000;
              b.upgradeEnd = m.clock + 90000;
              if (kind !== 'wall' && kind !== 'townhall' && def.build > 0) b.constructing = true;
            }
            if (
              profile === 'maximum' &&
              ['cannon', 'archertower', 'mortar', 'wizardtower'].includes(kind)
            )
              m.state.buildings.push(
                makeBuilding(900002, kind, oldHall.x + 8, oldHall.y + 3, level),
              );
            if (profile === 'busy') {
              m.state.buildings
                .filter((x) => x.id !== b.id && x.kind !== 'builder' && x.kind !== 'wall')
                .slice(0, m.builders)
                .forEach((x) => {
                  x.upgradeStart = m.clock;
                  x.upgradeEnd = m.clock + 360000;
                });
            }
            if (producedResource(kind)) b.stored = 110;
            m.selected = b.id;
            hud.render();
            const card = document.querySelector<HTMLElement>('#context .building-context')!;
            const bounds = card.getBoundingClientRect();
            const issues: string[] = [];
            const all = [...card.querySelectorAll<HTMLButtonElement>('button')];
            const controls = all.map((control) => {
              // A very short view permits vertical scrolling; evaluate the actual reachability
              // of that control inside the card, not just whether it is on the first scroll page.
              const initial = control.getBoundingClientRect();
              if (initial.top < bounds.top || initial.bottom > bounds.bottom)
                control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
              const rect = control.getBoundingClientRect();
              const hit = document.elementFromPoint(
                rect.x + rect.width / 2,
                rect.y + rect.height / 2,
              );
              const inside =
                rect.left >= bounds.left - 1 &&
                rect.right <= bounds.right + 1 &&
                rect.top >= bounds.top - 1 &&
                rect.bottom <= bounds.bottom + 1;
              if (!inside) issues.push(`${control.dataset.action} outside the card`);
              const caption = control.querySelector<HTMLElement>('.action-caption');
              const face = control.dataset.face;
              if (face && face in captions) {
                const label = captions[face as keyof typeof captions];
                if (!caption || (label && caption.textContent !== label)) issues.push(face + ' caption');
                else {
                  const r = caption.getBoundingClientRect();
                  if (
                    r.bottom > rect.top + rect.width + 0.1 ||
                    caption.scrollWidth > caption.clientWidth + 1 ||
                    caption.scrollHeight > caption.clientHeight + 1
                  ) issues.push(face + ' caption overflow');
                }
              }
              const amount = control.querySelector<HTMLElement>('.upgrade-amount');
              if (amount && control.dataset.face === 'upgrade') {
                const currency = control.querySelector('.action-price')!.getBoundingClientRect();
                const text = document.createRange();
                text.selectNodeContents(amount);
                const ink = text.getBoundingClientRect();
                if (ink.right > currency.left + 0.5 || ink.left < rect.left)
                  issues.push(`price ${amount.textContent} overlaps currency by ${ink.right - currency.left}px`);
              }
              if (control.scrollWidth > control.clientWidth + 1)
                issues.push(`${control.dataset.action} needs ${control.scrollWidth}px within ${control.clientWidth}px`);
              if (!control.disabled && !control.contains(hit))
                issues.push(`${control.dataset.action} covered by ${hit?.tagName}.${hit?.getAttribute('class')}`);
              if (
                control.matches('.game-btn,.context-close') &&
                (rect.width < 43.5 || rect.height < 43.5)
              )
                issues.push(`small touch target: ${control.dataset.action}`);
              return {
                action: control.dataset.action,
                text: control.innerText,
                enabled: !control.disabled,
                width: rect.width,
                height: rect.height,
                inside,
                hit: control.contains(hit),
              };
            });
            card.scrollTop = 0;
            if (
              bounds.left < -1 ||
              bounds.top < -1 ||
              bounds.right > innerWidth + 1 ||
              bounds.bottom > innerHeight + 1
            )
              issues.push('card outside viewport');
            if (card.scrollWidth > card.clientWidth + 1) issues.push('horizontal overflow');
            if (!card.querySelector('h2')?.textContent?.includes(def.name))
              issues.push('building name');
            if (kind !== 'wall' || b.upgradeEnd) {
              const upgrade = card.querySelector<HTMLButtonElement>('[data-action^="upgrade:"]');
              const finish = card.querySelector<HTMLButtonElement>('[data-action^="finish:"]');
              const hammer = card.querySelector<HTMLButtonElement>(
                '[data-action^="hammer-building:"]',
              );
              if (b.upgradeEnd) {
                if (!finish || finish.disabled !== m.state.gems < m.finishCost(b))
                  issues.push('finish eligibility');
                if (upgrade || hammer || !card.querySelector('[data-context-job]'))
                  issues.push('running controls');
              } else if (b.level < def.maxLevel && b.level < m.maxLevel(kind)) {
                const issue = m.upgradeIssue(b),
                  cost = m.upgradeCost(b);
                const possible =
                  !issue || (issue.kind === 'resources' && cost <= m.resourceCap(def.resource));
                if (
                  !upgrade ||
                  upgrade.disabled !== !possible ||
                  !upgrade.textContent!.includes(fmt(cost))
                )
                  issues.push('upgrade quote or availability');
                if (
                  issue &&
                  !card.querySelector('.upgrade-blocker')?.textContent?.includes(issue.reason)
                )
                  issues.push('upgrade explanation');
                if (!hammer || hammer.disabled !== (!!issue && issue.kind !== 'resources'))
                  issues.push('hammer eligibility');
              } else if (upgrade || hammer || !card.querySelector('.context-cap, .building-charges'))
                issues.push('maximum or gated controls');
            }
            if (producedResource(kind) && !card.querySelector('[data-context-collect]'))
              issues.push('collection action');
            result.push({
              profile,
              kind,
              level,
              state: card.dataset.buildingState ?? 'wall',
              cardWidth: bounds.width,
              cardHeight: bounds.height,
              issues,
              controls,
            });
          }
        }
        m.state = original;
        m.cancel();
        hud.render();
        return result;
      },
      { profiles, captions: menuSheet.captions },
    );
    const catalog = await page.evaluate(async () => {
      const { BUILDINGS } = await import('/src/game/data.ts');
      return Object.keys(BUILDINGS).sort();
    });
    expect(catalog.length).toBeGreaterThanOrEqual(54);
    for (const profile of profiles)
      expect(samples.filter((s) => s.profile === profile).map((s) => s.kind).sort()).toEqual(catalog);
    const errors = samples
      .filter((x) => x.issues.length)
      .map((x) => ({ kind: x.kind, profile: x.profile, issues: x.issues }));
    expect(errors, `${width}×${height}`).toEqual([]);
    observations.push({ width, height, samples });
  }
  mkdirSync(evidence, { recursive: true });
  writeFileSync(`${evidence}/verified-contexts.json`, JSON.stringify(observations, null, 2));
});

test('the selected upgrade distinguishes gem offers, storage, builders, prerequisites and live running jobs', async ({
  page,
}) => {
  await boot(page);
  const mine = await page.evaluate(() => {
    const m = window.__game.model;
    const b = m.state.buildings.find((x) => x.kind === 'goldmine')!;
    m.state.elixir = 0;
    m.addMagicItem('hammer-of-building', 1);
    m.selected = b.id;
    m.changed();
    return b.id;
  });
  const card = page.locator('.selected-building');
  const upgrade = card.locator(`[data-action="upgrade:${mine}"]`);
  await expect(card.locator('.upgrade-control')).toHaveAttribute('data-quote-state', 'short');
  await expect(upgrade).toBeEnabled();
  await upgrade.tap();
  await page.locator('[data-action="confirm-upgrade"]').tap();
  await expect(page.locator('.shortfall-body')).toBeVisible();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await page.locator('[data-panel="building-upgrade"] .close-btn').tap();
  await expect(card).toHaveAttribute('data-anchor', String(mine));
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.elixir = 1000000;
    m.state.buildings
      .filter((b) => b.kind === 'cannon')
      .slice(0, m.builders)
      .forEach((b) => {
        b.upgradeStart = m.clock;
        b.upgradeEnd = m.clock + 600000;
      });
    m.changed();
  });
  await expect(card.locator('.upgrade-control')).toHaveAttribute('data-quote-state', 'builders');
  await expect(upgrade).toBeDisabled();
  await expect(card.locator(`[data-action="hammer-building:${mine}"]`)).toBeDisabled();
  await page.evaluate(() => {
    const m = window.__game.model;
    for (const b of m.state.buildings) {
      b.upgradeEnd = undefined;
      b.upgradeStart = undefined;
    }
    m.state.gems = 0;
    m.changed();
  });
  await expect(upgrade).toBeEnabled();
  await upgrade.tap();
  await page.locator('[data-action="confirm-upgrade"]').tap();
  await expect(card).toHaveAttribute('data-building-state', 'upgrading');
  await expect(card.locator('.context-job-label')).toContainText('Upgrading to level');
  const finish = card.locator(`[data-action="finish:${mine}"]`);
  await expect(finish).toBeDisabled();
  await expect(finish).toContainText('Need gems');
  await page.evaluate((id) => {
    const { model: m, hud } = window.__game;
    const b = m.state.buildings.find((x) => x.id === id)!;
    m.tick(b.upgradeStart! + (b.upgradeEnd! - b.upgradeStart!) / 2);
    m.state.gems = m.finishCost(b);
    hud.updateLive();
  }, mine);
  await expect(card.locator('progress')).toHaveAttribute('value', '50');
  await expect(finish).toBeEnabled();
  await finish.tap();
  await page.locator('[data-action="confirm-finish"]').tap();
  await expect(card).toHaveAttribute('data-building-state', 'ready');
  await expect(card.locator('.context-job-progress')).toHaveCount(0);

  const storage = await page.evaluate(async () => {
    const { BUILDINGS } = await import('/src/game/data.ts');
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.townhall!.level = 18;
    m.state.gold = m.state.elixir = m.state.dark = 0;
    for (const kind of Object.keys(BUILDINGS) as BuildingKind[]) {
      if (kind === 'wall' || kind === 'townhall' || BUILDINGS[kind].maxLevel < 2) continue;
      const b = makeBuilding(m.state.nextId++, kind, 31, 31, BUILDINGS[kind].maxLevel - 1);
      if (
        m.upgradeCost(b) <= m.resourceCap(BUILDINGS[kind].resource) ||
        m.upgradeIssue(b)?.kind !== 'resources'
      )
        continue;
      m.state.buildings.push(b);
      m.selected = b.id;
      m.changed();
      return b.id;
    }
    throw Error('No storage-limited test building');
  });
  await expect(card.locator('.upgrade-control')).toHaveAttribute('data-quote-state', 'storage');
  await expect(card.locator(`[data-action="upgrade:${storage}"]`)).toBeDisabled();
  await expect(card.locator('.upgrade-blocker')).toContainText('Upgrade storage');
  await expect(card.locator(`[data-action="hammer-building:${storage}"]`)).toBeEnabled();

  const hall = await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.townhall!.level = 8;
    m.state.gold = 200000000;
    const hall = makeBuilding(m.state.nextId++, 'herohall', 33, 33, 1);
    m.state.buildings.push(hall);
    m.selected = m.townhall!.id;
    m.changed();
    return hall.id;
  });
  await expect(card.locator('.upgrade-control')).toHaveAttribute(
    'data-quote-state',
    'prerequisite',
  );
  await expect(card.locator('.upgrade-control [data-action^="upgrade:"]')).toBeDisabled();
  await expect(card.locator('.upgrade-blocker')).toContainText('Hero Hall level 2');
  await card.locator(`[data-action="select-building:${hall}"]`).tap();
  await expect(card).toHaveAttribute('data-anchor', String(hall));
  await expect(card.locator('h2')).toHaveText('Hero Hall');
});

test('each army facility opens its own catalog; collection text follows the selected producer without rebuilding', async ({
  page,
}) => {
  await boot(page);
  const buildings = await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const m = window.__game.model;
    m.townhall!.level = 18;
    return (
      [
        'barracks',
        'darkbarracks',
        'camp',
        'spellfactory',
        'darkspellfactory',
        'workshop',
      ] as BuildingKind[]
    ).map((kind) => {
      const b =
        m.state.buildings.find((x) => x.kind === kind) ??
        makeBuilding(m.state.nextId++, kind, 28, 28);
      if (!m.state.buildings.includes(b)) m.state.buildings.push(b);
      return { kind, id: b.id };
    });
  });
  for (const { kind, id } of buildings) {
    await page.evaluate((id) => {
      const { model: m, hud } = window.__game;
      m.selected = id;
      hud.render();
    }, id);
    await page.locator('.selected-building [data-action="army"]').tap();
    const family =
      kind === 'barracks'
        ? 'elixir'
        : kind === 'darkbarracks'
          ? 'dark'
          : kind === 'camp'
            ? 'all'
            : kind === 'workshop'
              ? 'siege'
              : 'spells';
    await expect(page.locator('#army-family')).toHaveValue(family);
    await page.locator('[data-action="close-drawer"]').tap();
    await expect(page.locator('.selected-building')).toHaveAttribute('data-anchor', String(id));
  }
  const mine = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const b = m.state.buildings.find((x) => x.kind === 'goldmine')!;
    b.stored = 50;
    m.state.gold = m.resourceCap('gold') - 12;
    m.selected = b.id;
    hud.render();
    return b.id;
  });
  const collect = page.locator(`[data-context-collect="${mine}"]`);
  await expect(collect).toHaveAttribute('data-collect-state', 'ready');
  await expect(collect).toContainText('12 ready');
  await expect(collect).toHaveAttribute('aria-description', /38 will remain stored/);
  await collect.tap();
  await expect(collect).toHaveAttribute('data-collect-state', 'blocked');
  await expect(collect).toContainText('Storage full');
  await collect.evaluate((el) => el.setAttribute('data-retained', 'true'));
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.state.gold = 0;
    hud.updateLive();
  });
  await expect(collect).toHaveAttribute('data-retained', 'true');
  await expect(collect).toHaveAttribute('data-collect-state', 'ready');
  await expect(collect).toContainText('38 ready');
});

test('special upgrade jobs preserve their identities and guardian mode remains correctly gated', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await boot(page);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall!.level = 18;
    m.townhall!.guardian = 'longshot';
    m.state.gold = m.state.elixir = m.state.dark = 200000000;
    m.state.gems = 200000;
    m.selected = m.townhall!.id;
    hud.render();
  });
  const card = page.locator('.selected-building');
  const guardian = card.locator('[data-action="guardian-next"]');
  const old = await guardian.getAttribute('aria-label');
  await guardian.tap();
  await expect(guardian).not.toHaveAttribute('aria-label', old!);
  await card.locator('[data-action="guardians"]').tap();
  await page.locator('[data-action="guardian-details:smasher"]').tap();
  await page.locator('[data-action="guardian-upgrade:smasher:2"]').tap();
  await expect(page.locator('[data-defender="smasher"]')).toHaveAttribute('data-guard-state','training');
  await page.locator('[data-panel="guardians"] [data-action="close"]').tap();
  await expect(card).toHaveAttribute('data-building-state', 'guardian');
  await expect(card.locator('.context-job-label')).toContainText('Guardian level 2');
  await expect(guardian).toBeEnabled();
  await guardian.tap();
  await expect(guardian).toHaveAccessibleName(/Logger/);
  await expect(card.locator('.context-job-label')).toContainText('Smasher');
  await card.locator('[data-action^="finish:"]').tap();
  await page.locator('[data-action="confirm-finish"]').tap();
  await expect(guardian).toBeEnabled();
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall!.level = 17;
    m.townhall!.weaponLevel = 1;
    m.selected = m.townhall!.id;
    hud.render();
  });
  await expect(card.locator('[data-action^="th-weapon:"]')).toHaveCount(0);
  await card.locator('[data-action="info"]').tap();
  const hit = page.locator('.info-table tr').filter({hasText: 'Damage per hit'});
  await expect(hit.locator('td').nth(1)).toHaveText('210');
  await page.locator('[data-panel="info"] [data-action="close"]').tap();
  await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    m.townhall!.level = 18;
    const cannon = makeBuilding(m.state.nextId++, 'cannon', 30, 30, 7);
    m.state.buildings.push(cannon);
    m.selected = cannon.id;
    hud.render();
  });
  await card.locator('[data-action^="gear-up:"]').tap();
  await expect(card).toHaveAttribute('data-building-state', 'gearup');
  await expect(card.locator('.context-job-label')).toContainText('Gear Up');
  await card.locator('[data-action^="finish:"]').tap();
  await page.locator('[data-action="confirm-finish"]').tap();
  const charge = await page.evaluate(async () => {
    const { model: m, hud } = window.__game;
    const { makeBuilding } = await import('/src/game/model.ts');
    const { BUILDINGS } = await import('/src/game/data.ts');
    const { superchargeQuote } = await import('/src/game/native-supercharge.ts');
    const kind = (Object.keys(BUILDINGS) as BuildingKind[]).find((k) => {
      const q = superchargeQuote(k);
      return q && q.townhall <= 18;
    })!;
    const b = makeBuilding(m.state.nextId++, kind, 31, 31, BUILDINGS[kind].maxLevel);
    m.state.buildings.push(b);
    m.selected = b.id;
    hud.render();
    return b.id;
  });
  await card.locator(`[data-action="supercharge:${charge}"]`).tap();
  await expect(page.locator('.charge-review')).toBeVisible();
  await page.locator('[data-action="confirm-upgrade"]').tap();
  await expect(card).toHaveAttribute('data-building-state', 'supercharge');
  await expect(card.locator('.context-job-label')).toContainText('Supercharge 1');
});

test('returning from facility dialogs and wall offers keeps the selected building or row', async ({
  page,
}) => {
  await boot(page);
  const lab = await page.evaluate(async () => {
    const { makeBuilding } = await import('/src/game/model.ts');
    const { model: m, hud } = window.__game;
    m.townhall!.level = 5;
    const b = makeBuilding(m.state.nextId++, 'laboratory', 30, 30, 1);
    m.state.buildings.push(b);
    m.selected = b.id;
    hud.render();
    return b.id;
  });
  const card = page.locator('.selected-building');
  await card.locator('[data-action="research"]').tap();
  await expect(page.locator('[data-panel="research"]')).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).tap();
  await expect(card).toHaveAttribute('data-anchor', String(lab));
  const walls = await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    const b = m.state.buildings.find(
      (b) =>
        b.kind === 'wall' &&
        m.state.buildings.some(
          (other) =>
            other.kind === 'wall' &&
            other.id !== b.id &&
            Math.abs(other.x - b.x) + Math.abs(other.y - b.y) === 1,
        ),
    )!;
    m.state.gold = 0;
    m.selected = b.id;
    hud.render();
    return b.id;
  });
  const row = page.locator('.wall-context');
  await row.locator('[data-action="wall-row"]').tap();
  const before = await page.evaluate(() => window.__game.model.selectedWalls.map((b) => b.id));
  expect(before.length).toBeGreaterThan(1);
  await row.locator('[data-action="wall-upgrade:gold"]').tap();
  await expect(page.locator('.shortfall-body')).toBeVisible();
  await page.locator('.shortfall-body [data-action="close"]').tap();
  await expect(row).toHaveAttribute('data-anchor', String(walls));
  expect(await page.evaluate(() => window.__game.model.selectedWalls.map((b) => b.id))).toEqual(
    before,
  );
});

test('selected-building and wall controls respect real safe-area insets', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Safe-area emulation uses Chromium CDP.');
  for (const { width, height, insets } of [
    { width: 390, height: 844, insets: { top: 59, right: 0, bottom: 34, left: 0 } },
    { width: 568, height: 320, insets: { top: 0, right: 59, bottom: 21, left: 59 } },
  ]) {
    await page.setViewportSize({ width, height });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride' as never, { insets } as never);
    await boot(page);
    await page.evaluate(() => {
      const { model: m, hud } = window.__game;
      m.townhall!.level = 18;
      m.state.gold = m.state.elixir = m.state.dark = 200000000;
      m.selected = m.townhall!.id;
      hud.render();
    });
    for (const kind of ['townhall', 'wall']) {
      await page.evaluate((kind) => {
        const { model: m, hud } = window.__game;
        const b = m.state.buildings.find((x) => x.kind === kind)!;
        if (kind === 'wall') {
          b.level = 5;
          m.addMagicItem('wall-ring', 10);
        }
        m.selected = b.id;
        hud.render();
      }, kind);
      const card = page.locator('#context .building-context');
      const violations = await card.evaluate((card, insets) => {
        const r = card.getBoundingClientRect();
        return [
          r.left < insets.left - 1,
          r.right > innerWidth - insets.right + 1,
          r.top < insets.top - 1,
          r.bottom > innerHeight - insets.bottom + 1,
        ];
      }, insets);
      expect(violations, `${width}×${height} ${kind}`).toEqual([false, false, false, false]);
      await card.locator('[data-action="cancel"]').tap();
      await expect(card).toHaveCount(0);
    }
    await cdp.detach();
  }
});

test('dismissing a wall selection uses the same source close treatment as other buildings', async ({
  page,
}, info) => {
  await boot(page);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const treatments = [];
    for (const kind of ['townhall', 'wall']) {
      await page.evaluate((kind) => {
        const { model, hud } = window.__game;
        model.selected = model.state.buildings.find((building) => building.kind === kind)!.id;
        hud.render();
      }, kind);
      const close = page.locator('#context .context-close');
      treatments.push(
        await close.evaluate((button) => {
          const css = getComputedStyle(button);
          return {
            color: css.color,
            backgroundColor: css.backgroundColor,
            backgroundImage: css.backgroundImage,
            borderColor: css.borderColor,
            boxShadow: css.boxShadow,
          };
        }),
      );
      await expect(close).toBeInViewport({ ratio: 1 });
      if (kind === 'wall')
        await page.screenshot({ path: info.outputPath(`wall-${width}x${height}.png`) });
      await close.tap();
      await expect(close).toHaveCount(0);
    }
    expect(treatments[1], `${width}×${height} wall dismissal`).toEqual(treatments[0]);
  }
});

test('building menu keeps the title and action faces centered as the camera moves', async ({
  page,
}) => {
  await boot(page);
  const menu = page.locator('#context .building-menu');
  await page.evaluate(() => {
    const { model: m } = window.__game;
    m.state.settings.reducedMotion = true;
    m.state.gold = m.state.elixir = 500;
    const mine = m.state.buildings.find((b) => b.kind === 'goldmine')!;
    mine.stored = 75;
    m.selected = mine.id;
    m.changed();
  });
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await expect(menu.locator('[data-face="collect_gold"]')).toBeVisible();
    const geometry = await menu.evaluate((el) => {
      const title = el.querySelector('.building-caption')!.getBoundingClientRect();
      const first = el.querySelector('[data-face="info"]')!;
      const menu = el.getBoundingClientRect();
      const overlaps = [
        ...document.querySelectorAll<HTMLElement>(
          '#hud .attack-btn, #hud .shop-btn, #hud .collect-btn, #hud .left-tools button, #hud .right-tools button',
        ),
      ]
        .filter((button) => {
          if (getComputedStyle(button).visibility === 'hidden') return false;
          const rect = button.getBoundingClientRect();
          return (
            menu.bottom > rect.top &&
            menu.top < rect.bottom &&
            menu.left < rect.right &&
            menu.right > rect.left
          );
        })
        .map((button) => button.dataset.action);
      const left = first.getBoundingClientRect();

      return {
        titleBottom: title.bottom,
        center: title.left + title.width / 2,
        top: left.top,
        overlaps,
        face: getComputedStyle(first, '::before').backgroundImage,
      };
    });
    const sheet = width <= 700 || height <= 550 ? 'phone-building-menu' : 'building-menu';
    expect(geometry.face).toContain(`/assets/hud-native/v19/${sheet}.png`);
    const cell = await page.evaluate(async ({name,columns,rows}) => {
      const img = new Image();
      img.src = `/assets/hud-native/v19/${name}.png`;
      await img.decode();
      return [img.naturalWidth / columns, img.naturalHeight / rows];
    }, { name:sheet, columns:menuSheet.columns, rows:menuSheet.rows });
    expect(cell).toEqual(sheet === 'phone-building-menu' ? [114, 114] : [100, 100]);
    expect(geometry.overlaps, String(width)).toEqual([]);
    expect(geometry.titleBottom).toBeLessThan(geometry.top);
    expect(Math.abs(geometry.center - width / 2)).toBeLessThan(2);
    await page.screenshot({ path: `output/menu-evidence/building-menu-19/mine${width}.png` });
  }
  await page.setViewportSize({ width: 844, height: 390 });
  const before = await menu.boundingBox();
  await page.evaluate(() => {
    const { model, scene } = window.__game;
    scene.focusBuilding(model.selected!);
    window.__game.hud.positionContext();
  });
  await expect.poll(() => menu.boundingBox()).toEqual(before);
  await page.evaluate(() => {
    const { model: m, hud } = window.__game;
    m.townhall!.level = 18;
    m.selected = m.townhall!.id;
    window.__game.scene.focusBuilding(m.selected);
    hud.render();
  });
  await page.screenshot({ path: 'output/menu-evidence/building-menu-19/hall844.png' });
  const rows = await menu
    .locator('.game-btn')
    .evaluateAll((buttons) => new Set(buttons.map((b) => b.getBoundingClientRect().top)).size);
  expect(rows).toBe(1);
  // The newly earned Town Hall achievement must wait for the action strip to close.
  await expect(page.locator('[data-award-notice]')).toHaveCount(0);
  await menu.locator('.context-close').tap();
  await expect(page.locator('[data-award-notice]')).toBeVisible();
});

test('upgrade prices keep the amount, currency and caption in their package slots', async ({
  page,
}, info) => {
  await boot(page);
  await page.evaluate(async () => {
    const { model: m, scene, hud } = window.__game;
    scene.paused = true;
    m.townhall!.level = 18;
    m.selected = m.townhall!.id;
    hud.render();
    await document.fonts.ready;
  });
  const upgrade = page.locator('#context .upgrade-control [data-face="upgrade"]');
  for (const [width, height] of [
    [1440, 960],
    [568, 320],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    for (const level of [2, 17]) {
      await page.evaluate((level) => {
        const { model: m, hud } = window.__game;
        m.townhall!.level = level;
        m.selected = m.townhall!.id;
        hud.render();
      }, level);
      const result = await upgrade.evaluate((el) => {
        const root = el.getBoundingClientRect();
        const parts = ['.upgrade-amount', '.action-price', ':scope > span:first-child'].map(
          (selector) => {
            const child = el.querySelector<HTMLElement>(selector)!;
            const b = child.getBoundingClientRect();
            return {
              bounds: [b.left - root.x, b.top - root.y, b.right - root.x, b.bottom - root.y],
              size: getComputedStyle(child).fontSize,
              overflow: child.scrollWidth - child.clientWidth,
            };
          },
        );
        return {
          width: root.width,
          parts,
          amount: el.querySelector('.upgrade-amount')!.textContent,
        };
      });
      const sheet = width === 1440 ? menuSheet : phoneMenu;
      const face = sheet.faces.upgrade;
      const source = width === 1440 ? 'buildingbutton_upgrade' : 'iphone_buildingbutton_upgrade';
      const amount = level === 17 ? 'amountbig' : 'amount';
      const expected = [
        face.slots[amount].bounds,
        prices.assets.gold.frames[source].bounds,
        face.slots.TID_BUTTON_UPGRADE.bounds,
      ];
      expect(result.amount).toBe(level === 17 ? '20,000,000' : '4,000');
      for (const [i, part] of result.parts.entries()) {
        for (const [j, edge] of part.bounds.entries()) {
          const position = result.width * (0.5 + expected[i][j] / sheet.cell);
          expect(Math.abs(position - edge)).toBeLessThan(0.06);
        }
        expect(part.overflow).toBeLessThanOrEqual(1);
      }
      if (width === 1440)
        expect(parseFloat(result.parts[0].size)).toBe(prices.fields[source][amount].fontSize);
      await page
        .locator('#context .building-menu')
        .screenshot({ path: info.outputPath(`menu-${width}-${level}.png`) });
    }
  }
});
