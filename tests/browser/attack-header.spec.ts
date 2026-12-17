import { test, expect } from '@playwright/test';
import layout from '../../reference/hud/attack-menu-19.json' with { type: 'json' };
import { openVillage } from './open-village';

test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
test('Attack header artwork and progress follow the selected tab', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await openVillage(page, 'tap');
  await page.evaluate(async () => {
    const { freshNativeCampaign } = await import('/src/game/native-campaign.ts');
    const m = window.__game.model;
    m.state.nativeCampaign = freshNativeCampaign();
    m.state.nativeCampaign.stars.fill(3);
    m.townhall!.level = 13;
    m.changed();
  });
  await page.locator('.attack-btn').tap();
  const header = page.locator('.attack-header');
  for (const key of ['battle', 'trail', 'practice'] as const) {
    const selected = page.locator('#attack-tab-' + key);
    await selected.tap();
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    await expect(header.locator('.goblin-score')).toHaveText('270 / 270');
    await expect(header.locator('.practice-score')).toHaveText('19 / 19');
    for (const [width, height] of [
      [1024, 800],
      [844, 390],
      [390, 844],
      [320, 480],
      [568, 320],
    ]) {
      await page.setViewportSize({ width, height });
      await header.evaluate(async (el) => {
        await document.fonts.ready;
        await Promise.all([...el.querySelectorAll('img')].map((i) => i.decode()));
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      });
      const tabs = page.getByRole('tab');
      const report = await tabs.evaluateAll(
        (buttons, { layout, key }) => {
          const failures: string[] = [];
          for (const button of buttons) {
            const name = button.id.replace('attack-tab-', '') as keyof typeof layout.tabLayout;
            const pose = layout.tabLayout[name][key === name ? 'active' : 'inactive'];
            const box = button.getBoundingClientRect();
            if (
              box.width < 44 ||
              box.height < 44 ||
              !button.contains(
                document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2),
              )
            )
              failures.push(name + ' touch');
            if (button.scrollWidth > button.clientWidth + 2) failures.push(name + ' clipped label');
            const area = button.parentElement!.getBoundingClientRect();
            if (area.width < 440) continue;
            const origin = layout.tabLayout[name].active.face;
            const check = (selector: string, rect: number[]) => {
              const child = button.querySelector(selector)!.getBoundingClientRect();
              const values = [child.left, child.top, child.right, child.bottom];
              for (const [i, v] of rect.entries()) {
                const axis = i % 2;
                const ratio = (v - origin[axis]) / (origin[axis + 2] - origin[axis]);
                const expected =
                  axis === 0 ? box.left + ratio * box.width : box.top + ratio * box.height;
                if (Math.abs(expected - values[i]) > 0.6)
                  failures.push(name + selector + ' edge ' + i);
              }
            };
            check('.attack-tab-face', pose.face);
            check('.attack-tab-icon', pose.icon);
            check('.attack-tab-title', pose.title);
            if ('count' in pose) check('.tab-progress', pose.count);
          }
          return failures;
        },
        { layout, key },
      );
      expect.soft(report, `${width} / ${key}`).toEqual([]);
      const out = `output/menu-evidence/attack-header-19/${browserName}-${key}-${width}`;
      await header.screenshot({ path: out + '.png' });
      if (key === 'battle' || width === 1024) await page.screenshot({ path: out + '-full.png' });
    }
  }
});
