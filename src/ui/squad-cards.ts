import { TROOPS } from '../game/data';
import type { GameModel } from '../game/model';
import { squadAbilityText } from './squad-ability';
import { SQUADS, squadAbility, squadGroups, squadSpace, type SquadKind } from '../game/squads';
import { deploymentLevel } from './deployment-card';
import { button, html } from './menu-controls';
import { detailWindow, statRows } from './unit-window';

export function squadInfo(m: GameModel, kind: SquadKind) {
  const squad = SQUADS[kind];
  const level = m.squadLevel(kind);
  const ability = squadAbility(kind, level);
  const groups = [...squadGroups(kind)].sort((a, b) => a.delays[0] - b.delays[0]);
  const rows: [string, string][] = [['Housing space', String(squadSpace(kind, level))]];
  const icons = new Map<string, string>();
  for (const group of groups) {
    const label = TROOPS[group.troop].name;
    icons.set(label, group.troop);
    rows.push([label, `${group.count} × Level ${m.armyLevel(group.troop)}`]);
  }
  const core = rows.length;
  if (ability) rows.push([ability.name, squadAbilityText(kind, level)]);
  for (const group of groups) {
    const last = group.delays.at(-1)!;
    const timing = group.delays.length > 1
      ? `${group.delays[0] / 1000}–${last / 1000}s`
      : last ? `After ${last / 1000}s` : 'Immediate';
    rows.push([TROOPS[group.troop].name + ' deployment', timing]);
  }
  rows.push(['Squad Barracks', `Level ${squad.unlock}`]);
  const name = html(squad.name);
  return detailWindow({
    type: 'squad', kind, name, level, role: squad.name, aria: name + ' details',
    portrait: '/' + squad.portrait, preview: true,
    facts: statRows({ rows, core, meters: {} }, ['Housing space', ...icons.keys()], false, icons),
    description: groups.map(g => `${g.count} × ${TROOPS[g.troop].name}`).join(' + '),
    tactic: 'Deploy the squad with one tap. Each member fights at your current troop level.',
    summary: '', actions: (m.laboratory && !m.battle && level < squad.housing.length
      ? button('research-view:' + kind, 'Research', 'unit-barracks') : '') + button('squad-catalog:' + kind, 'Squads', 'unit-barracks'),
  });
}

export function squadCard(m: GameModel, kind: SquadKind) {
  const battle = m.battle;
  const count = (battle ? battle.remaining : m.state.army)[kind] ?? 0;
  const name = html(SQUADS[kind].name);
  const selected = squadSelected(m, kind);
  const state = battle ? `aria-pressed="${selected}" data-card-state="${count ? 'ready' : 'empty'}"` : '';
  const face = `<img src="/${SQUADS[kind].icon}" alt="" draggable="false">
    <span class="troop-count">x${count}</span>${deploymentLevel(m.squadLevel(kind))}`;
  return button(`${battle ? 'squad' : 'squad-catalog'}:${kind}`,
    (battle ? `<span class="deployment-face" data-slot="unit">${face}</span>` : face) +
    `<span class="troop-name${battle ? ' visually-hidden' : ''}">${name}</span>`,
    `troop-card${selected ? ' selected' : ''}${count ? '' : ' empty'}`,
    `aria-label="${name}, ${count} available" title="${name}" ${state} ${count ? '' : 'disabled'}`);
}

export function squadSelected(m: GameModel, kind: SquadKind) {
  return m.activeSquad === kind && !m.activeSpell && !m.activeHero && !m.activeHeroKind;
}
