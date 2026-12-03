import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

async function scout(page: Page) {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.evaluate(() => {
    const m = window.__game.model;
    m.skipTutorial();
    m.state.army.swordsman = 8;
    m.startBattle(0, true);
  });
  await expect(page.locator('#battle-stars .damage-star')).toHaveCount(3);
}

function observeAwards(page: Page) {
  return page.evaluateHandle(() => {
    const field = document.querySelector<HTMLElement>('#star-callout')!;
    const history: { stars: number; text: string; flight: boolean; painted: number; blocked: boolean; receipt: boolean; travelError: number }[] = [];
    new MutationObserver(() => {
      if (field.hidden) return;
      const stars = Number(field.dataset.stars), flight = field.classList.contains('flying');
      const meter = document.querySelector<HTMLElement>('#battle-stars')!;
      const dest = meter.children[stars - 1].getBoundingClientRect();
      const style = getComputedStyle(field);
      const dx = parseFloat(style.getPropertyValue('--fly-x')) || 0;
      const dy = parseFloat(style.getPropertyValue('--fly-y')) || 0;
      const travelError = Math.hypot(field.offsetLeft + field.offsetWidth / 2 + dx - dest.left - dest.width / 2,
        field.offsetTop + field.offsetHeight / 2 + dy - dest.top - dest.height / 2);
      history.push({ stars, text: field.textContent!, flight, painted: Number(meter.dataset.painted),
        blocked: window.__game.scene.uiBlocked, receipt: !!document.querySelector('#result-title'), travelError });
    }).observe(field, { attributes: true });
    return history;
  });
}

test('a structural refresh keeps the first award and a simultaneous final pair lands before the receipt', async ({ page }) => {
  await scout(page);
  const history = await observeAwards(page);
  await page.evaluate(() => {
    const m = window.__game.model, b = m.battle!;
    b.started = true;
    b.buildings.find(v => v.kind === 'townhall')!.hp = 0;
    m.refreshBattleScore();
    m.changed();
  });
  const field = page.locator('#star-callout'), meter = page.locator('#battle-stars');
  await expect(field).toHaveText('Awesome!');
  await expect(meter).toHaveAccessibleName('1 of 3 stars');
  await expect(meter.locator('.earned')).toHaveCount(1);
  expect(await history.evaluate(h => h.filter(s => s.stars === 1).every(s => !s.blocked && !s.receipt))).toBe(true);
  await page.evaluate(() => {
    const m = window.__game.model;
    for (const v of m.battle!.buildings) v.hp = 0;
    m.finishBattle();
    m.changed();
  });
  const receipt = page.getByRole('dialog', { name: 'Practice complete' });
  await expect(receipt).toBeVisible();
  const events = await history.jsonValue();
  expect(events.map(e => [e.text, e.flight])).toEqual([
    ['Awesome!', false], ['Awesome!', true], ['Excellent!', false], ['Excellent!', true], ['Perfect!', false], ['Perfect!', true],
  ]);
  for (const e of events.filter(e => e.flight)) {
    expect(e.travelError).toBeLessThan(1.5);
    expect(e.painted).toBe(e.stars - 1);
  }
  expect(events.filter(e => e.stars > 1).every(e => e.blocked && !e.receipt)).toBe(true);
  await expect(field).toBeHidden();
});

test('reduced motion keeps a stationary award and opens the finished receipt immediately', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await scout(page);
  const history = await observeAwards(page);
  await page.evaluate(() => {
    const m = window.__game.model;
    m.battle!.started = true;
    m.battle!.buildings.find(v => v.kind === 'townhall')!.hp = 0;
    m.refreshBattleScore();
    m.changed();
  });
  await expect(page.locator('#star-callout')).toHaveText('Awesome!');
  await expect(page.locator('#battle-stars .earned')).toHaveCount(1);
  await page.locator('#battle-exit').tap();
  const exit = page.getByRole('dialog', { name: 'End Battle?' });
  await expect(exit).toBeVisible();
  await page.evaluate(() => {
    const m = window.__game.model;
    for (const v of m.battle!.buildings) v.hp = 0;
    m.step(.05);
  });
  await expect(exit).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Practice complete' })).toBeVisible();
  expect(await page.evaluate(() => window.__game.model.battle!.result!.stars)).toBe(3);
  await expect(page.locator('#star-callout')).toBeHidden();
  expect((await history.jsonValue()).map(e => [e.text, e.flight])).toEqual([['Awesome!', false]]);
});

test('the regular damage panel keeps each landing slot at its native position on phones and tablets', async ({ page }) => {
  await page.goto('/?lazyart');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 });
  await page.evaluate(() => {
    const m = window.__game.model;
    m.skipTutorial();
    m.findRegularMatch();
  });
  await expect(page.locator('.regular-battle')).toBeVisible();
  await page.evaluate(() => {
    const m = window.__game.model, b = m.battle!;
    b.started = true;
    b.buildings.find(v => v.kind === 'townhall')!.hp = 0;
    m.refreshBattleScore();
    m.changed();
  });
  await expect(page.locator('#battle-stars .earned')).toHaveCount(1);
  for (const viewport of [{ width: 844, height: 390 }, { width: 1142, height: 646 }]) {
    await page.setViewportSize(viewport);
    const meter = page.locator('.destruction');
    await expect(meter.locator(':scope > span')).toHaveCSS('font-family', /Clash Headline/);
    const { slots, width, height } = await meter.evaluate(el => {
      const p = el.getBoundingClientRect();
      const slots = [...el.querySelectorAll('.damage-star')].map(slot => {
        const r = slot.getBoundingClientRect();
        return [r.left + r.width / 2 - p.left, r.top + r.height / 2 - p.top];
      });
      return { slots, width: p.width, height: p.height };
    });
    for (const [index, x] of [.115, .27611, .43722].entries()) {
      expect(Math.abs(slots[index][0] - width * x)).toBeLessThanOrEqual(.5);
      expect(Math.abs(slots[index][1] - height * .65)).toBeLessThanOrEqual(.5);
    }
  }
});
