import { TROOPS } from '../game/data';
import type { GameModel } from '../game/model';
import { squadAbilityText } from './squad-ability';
import { SQUADS, squadLabels, squadAbility, squadGroups, squadSize, squadSpace, type SquadKind } from '../game/squads';
import { deploymentLevel } from './deployment-card';
import { rosterIcon } from './roster-art';
import { statArt } from './unit-stat-art';
import { button, html, n, damageNumber } from './menu-controls';
import { detailWindow, statRows } from './unit-window';

function memberRows(m: GameModel, groups: ReturnType<typeof squadGroups>) {
  return groups.map(({ troop, count }) => {
    const level = m.armyLevel(troop);
    const stats = m.troopStats(troop, level);
    const name = html(TROOPS[troop].name);
    const rate = damageNumber((stats.heal ?? stats.damage) / stats.rate);
    const inspect = button('troop-info:' + troop,
      `<img src="${rosterIcon(troop)}" alt=""><span>${name}<small>${count} × Level ${level}</small></span>`,
      'squad-inspect', `aria-label="View ${name} details"`);
    return `<div class="squad-member"><dt>${inspect}</dt>
      <dd><span><img src="${statArt('hp')}" alt="">${n(stats.hp)} HP</span>
      <span><img src="${statArt(stats.healer ? 'heal_troop' : 'damage')}" alt="">${rate} ${stats.healer ? 'healing/s' : 'DPS'}</span></dd></div>`;
  }).join('');
}

export function squadInfo(m: GameModel, kind: SquadKind, members = false) {
  const squad = SQUADS[kind];
  const level = m.squadLevel(kind);
  const ability = squadAbility(kind, level);
  const groups = [...squadGroups(kind)].sort((a, b) => a.delays[0] - b.delays[0]);
  const rows: [string, string][] = [
    ['Housing space', String(squadSpace(kind, level))],
    ['Squad members', String(squadSize(kind))],
  ];
  const icons = new Map<string, string>();
  for (const group of groups) {
    const label = TROOPS[group.troop].name;
    icons.set(label, group.troop);
    const last = group.delays.at(-1)!;
    const timing = group.delays.length > 1
      ? `${group.delays[0] / 1000}–${last / 1000}s`
      : last ? `After ${last / 1000}s` : 'Immediate';
    rows.push([label, `${group.count} × Level ${m.armyLevel(group.troop)} · ${timing}`]);
  }
  const core = rows.length;
  if (ability) rows.push([`${ability.name} · Lv ${ability.rank}`,
    ability.mode === 'splash' ? `${ability.value} troops per blast` : squadAbilityText(kind, level)]);
  rows.push(['Squad Barracks', `Level ${squad.unlock}`]);
  const name = html(squad.name);
  return detailWindow({
    type: 'squad', kind, name, level, role: squad.name, aria: name + ' details',
    portrait: '/' + squad.portrait, preview: true,
    comparison: `<div class="squad-switch" role="group" aria-label="Squad details">
      ${button('squad-stats:formation', html(squadLabels.stats), '', `aria-pressed="${!members}"`)}
      ${button('squad-stats:troops', html(squadLabels.troops), '', `aria-pressed="${members}"`)}
    </div>`,
    facts: members ? memberRows(m, groups) : statRows({ rows, core, meters: {} }, ['Housing space', 'Squad members', ...icons.keys()], false, icons),
    description: groups.map(g => `${g.count} × ${TROOPS[g.troop].name}`).join(' + '),
    tactic: members ? 'Stats are per troop. Tap a portrait to see its attacks and abilities.' : squadLabels.help,
    summary: '',
    actions: button('squad-catalog:' + kind, 'Squads', 'unit-barracks') +
      (m.laboratory && !m.battle && level < squad.housing.length
        ? button('research-view:' + kind, 'Research', 'unit-upgrade') : ''),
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
