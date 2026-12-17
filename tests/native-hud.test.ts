import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import hud from '../reference/hud/native.json';
import village from '../reference/hud/v19.json';
import army from '../reference/hud/army-19.json';
import wallet from '../reference/hud/wallet-19.json';
import client from '../reference/full-client/manifest.json';

it('retains the pinned original campaign map pose and decoded RGBA pixels', async () => {
  for (const [path, hash] of Object.entries(hud.sources))
    expect(client.files.find((file) => file.path === path)?.sha256).toBe(hash);
  expect([
    hud.export,
    hud.exportId,
    hud.childSlot,
    hud.childName,
    hud.clipId,
    hud.frame,
    hud.label,
  ]).toEqual(['hud_button_fight', 217, 2, 'icon', 201, 0, 'no_stars']);
  expect([hud.background.childSlot, hud.background.childName, hud.background.shapeId]).toEqual([
    0,
    '',
    55,
  ]);
  expect(hud.controls.map((c) => [c.role, c.export, c.exportId, c.selection, c.frame])).toEqual([
    [
      'shop',
      'ui_bottom_right',
      23287,
      [
        { clip: 23287, slot: 2, name: 'button_shop', child: 23270 },
        { clip: 23270, slot: 1, name: '', child: 21791 },
      ],
      0,
    ],
    [
      'settings',
      'ui_bottom_right',
      23287,
      [
        { clip: 23287, slot: 0, name: 'button_settings', child: 22639 },
        { clip: 22639, slot: 0, name: '', child: 22637 },
      ],
      0,
    ],
  ]);
  for (const control of hud.controls) {
    expect(control.source).toBe('sc/ui.sc');
    expect(Object.keys(control.graph.shapes).length).toBe(control.role === 'shop' ? 1 : 2);
  }
});

it('keeps the chief badge, player name and Town Hall in their supplied slots', () => {
  const { slots, assets, leaderboard, levels } = village.profile;
  expect(levels).toBe(500);
  expect([assets.frame.width, assets.frame.height]).toEqual([90, 90]);
  expect(slots.image.bounds).toEqual([-30.15, -41.3, 39.85, 28.7]);
  expect(slots.xp_badge.x).toBeLessThan(slots.button_area.x);
  expect(slots.xp_badge.y).toBeLessThan(slots.button_area.y);
  expect(slots.TID_HUD_PLAYER_NAME.y).toBeLessThan(slots.TID_HUD_TOWNHALL_LEVEL.y);
  expect(slots.TID_HUD_PLAYER_NAME.x).toBe(slots.TID_HUD_TOWNHALL_LEVEL.x);
  expect(leaderboard.trophy.id).toBe(554);
  expect(leaderboard.notification.id).toBe(slots.notification.id);
});

it('keeps the troop-and-spell button separate from its optional train notice', () => {
  const { train, fight, notice, assets, label } = village.army;
  expect(label).toBe('Edit Army');
  expect(train.x).toBeLessThan(fight.x);
  expect(train.y).toBeLessThan(fight.y);
  expect(assets.edit.clip).toBe(train.id);
  expect(assets.edit.layers).toEqual([654]);
  expect(assets.edit.layers).not.toContain(notice.id);
  expect([assets.open.clip, assets.close.clip]).toEqual([462, 464]);
});

it('checks decoded pixels of the current village controls and retained panel artwork', async () => {
  expect(village.controls.map((entry) => entry.role)).toEqual([
    'battle',
    'build',
    'shop',
    'settings',
    'items',
    'edit',
    'awards',
  ]);
  const hash = (data: Buffer) => createHash('sha256').update(data).digest('hex');
  for (const asset of [
    hud,
    hud.background,
    ...hud.controls,
    ...village.controls,
    village.utility,
    village.battleStars,
    ...Object.values(village.profile.assets),
    ...Object.values(village.army.assets),
  ]) {
    const png = readFileSync(new URL('../public/' + asset.path, import.meta.url));
    expect(png.length).toBe(asset.bytes);
    expect(hash(png)).toBe(asset.sha256);
    const { data, info } = await sharp(png)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect([info.width, info.height, info.channels]).toEqual([asset.width, asset.height, 4]);
    expect(hash(data)).toBe(asset.rgbaSha256);
  }
});

it('retains the wallet artwork and the two Treasury entrances from the same HUD atlas', async () => {
  expect(wallet.displaySha256).toBe(village.displaySha256);
  expect(wallet.textures['hud_0.sctx']).toBe(village.textureSha256);
  expect(wallet.tray.motion.fps).toBe(60);
  const { poses } = wallet.tray.motion;
  expect(poses).toHaveLength(47);
  expect(poses[0]).toEqual([283.7, -1.45, 0]);
  expect(poses.at(-1)).toEqual([-21.35, -1.45, 1]);
  expect(poses[44][0]).toBeLessThan(poses[46][0]);
  for (const asset of Object.values(wallet.assets)) {
    const png = readFileSync(new URL('../public/' + asset.path, import.meta.url));
    expect(createHash('sha256').update(png).digest('hex')).toBe(asset.sha256);
    const { width, height } = await sharp(png).metadata();
    expect([width, height]).toEqual(asset.size);
  }
});

it('keeps the Army overview actions and editable troop stack geometry', async () => {
  const { assets, slots, troop, controls } = army;
  expect(assets['troop-card'].source.clip).toBe(troop);
  expect(assets['troop-card'].size).toEqual([64, 66]);
  expect(assets.level.source.clip).toBe(slots.lvlbadge.id);
  expect(slots.level.bounds[3]).toBeLessThan(slots.troop_donate_count.bounds[1]);
  expect(assets.troops.source.clip).toBe(controls.title_troops);
  expect(assets.spells.source.clip).toBe(controls.title_spells);
  expect(assets.clear.source.clip).toBe(controls.trash_troops);
  for (const asset of Object.values(assets)) {
    const png = readFileSync(new URL('../public/' + asset.path, import.meta.url));
    expect(createHash('sha256').update(png).digest('hex')).toBe(asset.sha256);
    const { width, height } = await sharp(png).metadata();
    expect([width, height]).toEqual(asset.size);
  }
});

it('keeps both grouped Army layouts and distinguishes their badges from training', () => {
  const { areas, overviewItems, assets } = army;
  const width = (box: number[]) => Math.round(box[2] - box[0]);
  for (const frame of [areas.default, areas.wide]) {
    expect(width(frame.bounds)).toBe(1231);
    expect(frame.hero[2]).toBeLessThan(frame.troops[0]);
    expect(frame.spells[2]).toBeLessThan(frame.siege[0]);
    expect(frame.clan_castle[1]).toBeGreaterThan(frame.spells[3]);
  }
  expect(width(areas.default.hero) - width(areas.wide.hero)).toBe(177);
  expect(width(areas.wide.troops) - width(areas.default.troops)).toBe(177);
  for (const kind of ['troop', 'spell', 'hero'] as const) {
    const card = overviewItems[kind];
    const frame = assets[`summary-${kind}` as const];
    expect(frame.source.clip).toBe(card.clip);
    expect(frame.size).toEqual([84, 112]);
    expect(card.slots.level.y).toBeGreaterThan(0);
    if ('count' in card.slots) {
      expect(card.slots.count.y).toBeLessThan(0);
      expect(card.slots.minus_button.id).toBe(assets['summary-minus'].source.clip);
    }
  }
});

it('keeps the training window tab order, captions and shared recipe poses from the APK', () => {
  const { navigation, assets } = army;
  expect(navigation.root).toBe(22592);
  expect(army.recipe.handle.id).toBe(assets.reorder.source.clip);
  expect(army.recipe.hint).toBe('Tap and hold to reorder your Army Recipes');
  expect(navigation.textsSha256).toBe(village.profile.textsSha256);
  expect(navigation.tabs.map((t) => [t.id, t.label])).toEqual([
    [22584, 'Army'],
    [22586, 'Saved Recipes'],
    [22587, 'Cookbook'],
  ]);
  expect(navigation.tabs[0].x).toBeLessThan(navigation.tabs[1].x);
  expect(navigation.tabs[1].x).toBeLessThan(navigation.tabs[2].x);
  expect(navigation.close.x).toBeGreaterThan(navigation.tabs[2].x);
  expect(navigation.save.id).toBe(assets.save.source.clip);
  expect(assets['tab-active'].size).toEqual([392, 77]);
  expect(assets['recipes-active'].size).toEqual([348, 77]);
  expect(assets['recipes-inactive'].source.frame).toBe(1);
});


it('keeps the separate vacant card, the saved action column and the delete prompt from ui.sc', () => {
  const { slots, vacant, labels } = army.recipe;
  const { assets } = army;
  expect(army.recipe.item).toBe(22472);
  expect(army.recipe.empty).toBe(22467);
  const actions = [slots.button_load, slots.button_edit, slots.button_share];
  expect(actions.map(a => a.id)).toEqual(Array(3).fill(assets['recipe-action'].source.clip));
  expect(new Set(actions.map(a => a.x)).size).toBe(1);
  expect(actions[0].y).toBeLessThan(actions[1].y);
  expect(actions[1].y).toBeLessThan(actions[2].y);
  expect(slots.trash_preset.y).toBeLessThan(actions[0].y);
  expect(slots.scroll_area_army.bounds[2]).toBeLessThan(actions[0].x);
  expect(vacant.button_create.id).toBe(assets.create.source.clip);
  expect(vacant.button_save_army.id).toBe(assets.store.source.clip);
  expect(slots.button_save_army.id).toBe(assets.replace.source.clip);
  expect(labels.remove).toBe('Delete recipe?');
  expect(labels.confirm).toBe('Are you sure you want to delete this recipe?');
});

it('anchors both shared lineups to the same four counters and Copy button', () => {
  const { assets, shared } = army;
  const { singlerow, multirow } = shared.layouts;
  expect(shared.copy).toBe('Copy');
  for (const pose of ['singlerow', 'multirow'] as const) {
    const { slots, contents } = shared.layouts[pose];
    const inset = assets[`shared-${pose}`];
    expect(inset.source.clip).toBe(slots.shared_army.id);
    expect(inset.source.layer).toBe(contents.background.id);
    expect(slots.button_copy_previous.id).toBe(assets['shared-copy'].source.clip);
    expect(slots.army_size.id).toBe(singlerow.slots.army_size.id);
  }
  const [left, top, right, bottom] = singlerow.contents.container.bounds;
  const [width, height] = assets['shared-troop'].size;
  expect(Math.floor((right - left) / width)).toBe(7);
  expect(bottom - top).toBeLessThan(height * 2);
  const [, y, , end] = multirow.contents.container.bounds;
  expect(end - y).toBeGreaterThanOrEqual(2 * height);
  const counters = (['troops', 'spells', 'siege', 'cc'] as const).map(kind => {
    const slot = shared.capacities[kind];
    expect(slot.id).toBe(assets[`shared-${kind}`].source.clip);
    return slot.x;
  });
  expect(counters).toEqual([...counters].sort((a, b) => a - b));
  expect(counters[3]).toBeLessThan(singlerow.slots.button_copy_previous.x);
});
