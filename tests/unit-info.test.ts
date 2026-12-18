import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { html } from '../src/ui/menu-controls';
import descriptions from '../reference/hud/unit-descriptions-19.json' with { type: 'json' };
import manifest from '../reference/hud/unit-info-19.json' with { type: 'json' };
import { TROOP_KEYS, SPELL_KEYS, isSpellKind, maxTroopLevel } from '../src/game/data';
import { GameModel } from '../src/game/model';
import { TROOP_SOURCE } from '../src/game/native-units';
import { SPELL_NAMES } from '../src/game/troop-progression';
import siegeControls from '../reference/hud/siege-controls-19.json' with { type: 'json' };
import { isSiege } from '../src/game/special-troops';
import { unitPortrait, rosterIcon, siegeIcon } from '../src/ui/roster-art';
import { troopInfo, spellInfo } from '../src/ui/unit-info';

const pictures: Record<string, { path: string }> = manifest.pictures;
it('covers every playable kind with the declared BigPicture, sharing the spell artwork', () => {
  expect(Object.keys(pictures)).toHaveLength(TROOP_KEYS.length + SPELL_KEYS.length);
  for (const kind of [...TROOP_KEYS, ...SPELL_KEYS]) {
    const name = isSpellKind(kind) ? SPELL_NAMES[kind] : TROOP_SOURCE[kind];
    expect(unitPortrait(kind), name).toBe('/' + pictures[name].path);
    expect(existsSync('public' + unitPortrait(kind)), name).toBe(true);
    if (isSpellKind(kind)) expect(unitPortrait(kind)).toBe(rosterIcon(kind));
  }
});

it('renders each packaged description in its own portrait panel', () => {
  const model = new GameModel();
  const text: Record<string, string> = descriptions;
  expect(Object.keys(text).sort()).toEqual(Object.keys(pictures).sort());
  for (const kind of [...TROOP_KEYS, ...SPELL_KEYS]) {
    const name = isSpellKind(kind) ? SPELL_NAMES[kind] : TROOP_SOURCE[kind];
    const markup = isSpellKind(kind) ? spellInfo(model, kind) : troopInfo(model, kind);
    expect(markup, name).toContain(`<p>${html(text[name])}</p>`);
  }
});

it('uses active simulation levels for the stat bars without changing village progress', () => {
  const m = new GameModel();
  const level = maxTroopLevel('swordsman');
  m.state.troopLevels = Object.fromEntries(
    TROOP_KEYS.map((kind) => [kind, kind === 'swordsman' ? level : 1]),
  ) as NonNullable<typeof m.state.troopLevels>;
  const state = JSON.stringify(m.state);
  const unit = troopInfo(m, 'swordsman');
  expect(unit.match(/scaleX\(1\.0000\)/g)).toHaveLength(2);
  expect(unit).toContain('research-view:swordsman');
  expect(troopInfo(m, 'superarcher')).toContain('research-view:archer');
  expect(spellInfo(m, 'lightning')).toContain('research-view:lightning');
  expect(JSON.stringify(m.state)).toBe(state);
});

it('uses each Workshop training face and actual self-destruct emblem', () => {
  const machines = TROOP_KEYS.filter(isSiege);
  expect(machines).toHaveLength(9);
  for (const kind of machines) {
    const key = TROOP_SOURCE[kind] as keyof typeof siegeControls.machines;
    const machine = siegeControls.machines[key];
    for (const role of ['train', 'release'] as const) {
      const asset = machine[role].asset as keyof typeof siegeControls.assets;
      const path = siegeIcon(kind, role);
      expect(path).toBe('/' + siegeControls.assets[asset].path);
      expect(existsSync('public' + path)).toBe(true);
      expect(path).not.toBe(rosterIcon(kind));
    }
  }
});
