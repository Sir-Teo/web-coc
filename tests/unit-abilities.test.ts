import { expect, it } from 'vitest';
import data from '../reference/hud/unit-abilities-19.json';
import { TROOP_KEYS } from '../src/game/data';
import { GameModel } from '../src/game/model';
import { GUARDIAN_KINDS, GUARDIAN_NAMES } from '../src/game/native-guardians';
import { HERO_KINDS, HERO_SOURCE, PET_KINDS, PET_SOURCE } from '../src/game/native-hero-data';
import { TROOP_SOURCE } from '../src/game/native-units';
import { html } from '../src/ui/menu-controls';
import { rosterInfo } from '../src/ui/roster-info';
import { troopInfo } from '../src/ui/unit-info';

it('shows only linked special abilities, including locked previews', () => {
  const m = new GameModel();
  const seen = new Set<string>();
  function check(source: string, markup: string) {
    const entry = data.abilities[source as keyof typeof data.abilities];
    expect(markup.includes('class="unit-ability"'), source).toBe(!!entry);
    if (!entry) return;
    seen.add(source);
    expect(markup).toContain(html(entry.name));
    expect(markup).toContain(html(entry.description));
    expect(entry.description).not.toMatch(/<num/);
  }
  for (const k of TROOP_KEYS) check(TROOP_SOURCE[k], troopInfo(m, k));
  for (const k of HERO_KINDS) check(HERO_SOURCE[k], rosterInfo(m, k));
  for (const k of PET_KINDS) check(PET_SOURCE[k], rosterInfo(m, k));
  for (const k of GUARDIAN_KINDS) check(GUARDIAN_NAMES[k], rosterInfo(m, k));
  expect(seen.size).toBe(34);
  expect(data.abilities['Super Minion'].description).toContain('first 8 attacks');
  expect(data.abilities['Dragon Duke'].description).toMatch(/100%.*50%.*20%/);
});
