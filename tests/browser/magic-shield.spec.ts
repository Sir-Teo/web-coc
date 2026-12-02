import { expect, test } from '@playwright/test';

test.use({ hasTouch: true });

test('Home shield, Shop confirmation, independent cooldowns and removal return to the correct controls', async ({page}) => {
  await page.setViewportSize({width:956,height:440});
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    const m = window.__game.model;
    delete m.state.magicShield;
    m.state.gems = 600;
    m.changed();
  });
  const home = page.locator('.home-shield-art');
  await expect(home).toContainText('None');
  await home.getByRole('button', {name:'Magic Shield, None'}).tap();
  let dialog = page.getByRole('dialog');
  await expect(dialog.locator('.shield-item')).toHaveCount(3);
  await dialog.getByRole('button', {name:'Shop',exact:true}).tap();
  const shop = page.locator('.shield-shop-strip');
  await expect(shop.locator('article')).toHaveCount(3);
  const day = shop.locator('[data-shield-hours="24"]');
  await day.getByRole('button', {name:'About One Day Magic Shield'}).tap();
  await expect(page.getByRole('dialog')).toContainText('combines their durations.');
  await page.keyboard.press('Escape');
  await expect(day.locator('.shield-shop-info')).toBeFocused();
  await day.locator('.shield-price').tap();
  await expect(shop).toBeVisible();
  await expect(page.locator('#drawer')).toHaveJSProperty('inert', true);
  await page.getByRole('button',{name:'Cancel'}).tap();
  await expect(day.locator('.shield-price')).toBeFocused();
  await day.locator('.shield-price').tap();
  await page.locator('[data-action="shield-buy-confirm"]').tap();
  await expect(day.locator('.shield-price')).toBeDisabled();
  await expect(shop.locator('.shield-price:enabled')).toHaveCount(2);
  await expect(page.locator('.shop-balances')).toContainText('500');
  await page.locator('[data-action="close-drawer"]').tap();
  dialog = page.getByRole('dialog', {name:'Magic Shield',exact:true});
  const remove = dialog.getByRole('button', {name:'Remove'});
  await expect(remove).toBeFocused();
  await remove.tap();
  await page.keyboard.press('Escape');
  await expect(remove).toBeFocused();
  await remove.tap();
  await page.locator('[data-action="shield-remove-confirm"]').tap();
  await expect(dialog).toContainText('No Shield');
  await dialog.getByRole('button', {name:'Continue'}).tap();
  await expect(home.locator('[data-action="shield-info"]')).toBeFocused();
  await page.reload();
  await home.getByRole('button',{name:'Open Shield Shop'}).tap();
  await expect(day.locator('.shield-price')).toBeDisabled();
  await expect(page.locator('.shop-balances')).toContainText('500');
  await page.keyboard.press('Escape');
  await expect(home.getByRole('button',{name:'Open Shield Shop'})).toBeFocused();
});

test('a live shield expires in the open information screen without restarting its entrance', async ({page}) => {
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.state.magicShield = {until: m.clock + 6 * 3600000};
    m.changed();
  });
  await page.locator('[data-action="shield-info"]').tap();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('.shield-remove')).toBeVisible();
  await dialog.locator('.shield-continue').focus();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.tick(m.state.magicShield!.until - 600000);
  });
  await expect(dialog.locator('[data-shield-level]')).toHaveText('Low');
  await expect(dialog.locator('.shield-continue')).toBeFocused();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.tick(m.state.magicShield!.until);
  });
  await expect(dialog.locator('.shield-buy')).toBeVisible();
  await expect(dialog.locator('.shield-continue')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-action="shield-info"]')).toHaveAccessibleName('Magic Shield, None');
});


test('after removing the last shield in stock the information panel counts down to the first available offer', async ({page}) => {
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => {
    const m = window.__game.model;
    const hour = 3600000;
    m.state.magicShield = {until: m.clock + hour, cooldowns: {24:m.clock + 6 * hour,48:m.clock + 7 * hour,168:m.clock + 8 * hour}};
    m.changed();
  });
  await page.locator('[data-action="shield-info"]').tap();
  await page.locator('.shield-remove').tap();
  await page.locator('[data-action="shield-remove-confirm"]').tap();
  const dialog = page.getByRole('dialog', {name:'Magic Shield',exact:true});
  await expect(dialog.locator('.shield-shop-wait')).toBeVisible();
  await expect(dialog.locator('.shield-buy')).toBeHidden();
  await expect(dialog.locator('.shield-continue')).toBeFocused();
  await page.evaluate(() => {
    const m = window.__game.model;
    m.tick(m.state.magicShield!.cooldowns![24]);
  });
  await expect(dialog.locator('.shield-buy')).toBeVisible();
});

test('the painted green plus remains tappable beside a four-currency wallet on the narrow phone', async ({page}) => {
  await page.setViewportSize({width:320,height:568});
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.evaluate(() => { const m = window.__game.model; m.townhall!.level = 9; m.changed(); });
  const box = (await page.locator('.home-shield-art').boundingBox())!;
  await page.touchscreen.tap(box.x + box.width * .88, box.y + box.height * .52);
  await expect(page.locator('.shield-shop-strip')).toBeVisible();
});

test('each illustrated shield rule fits its card in landscape and portrait', async ({page}) => {
  await page.goto('/?lazyart');
  await page.locator('[data-action="skip-tutorial"]').click();
  await page.locator('[data-action="shield-info"]').tap();
  await page.evaluate(() => document.fonts.ready);
  for (const [width, height] of [[956,440],[852,393],[390,844],[568,320],[320,568]]) {
    await page.setViewportSize({width,height});
    const layout = await page.locator('.shield-item p').evaluateAll(elements =>
      elements.map(el => ({ fits: el.scrollHeight <= el.clientHeight + 1,
        inView: el.getBoundingClientRect().left >= 0 && el.getBoundingClientRect().right <= innerWidth })));
    expect(layout, `${width}×${height}`).toEqual(Array(3).fill({ fits: true, inView: true }));
  }
});
