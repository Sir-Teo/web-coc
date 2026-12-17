import { SQUADS, squadGroups, squadSpace, type SquadKind } from '../game/squads';
import { levelBoost } from './level-boost';
import { unitsThatFit } from '../game/army';
import { barrelStats } from '../game/barrel-stats';
import { type SpellKind, type TroopKind } from '../game/data';
import type { GameModel } from '../game/model';
import { flameFlingerBurstStats } from '../game/native-flame-flinger';
import { superDragonBurstStats } from '../game/native-super-dragon';
import { nativeUnitStats } from '../game/native-units';
import { isSiege } from '../game/special-troops';
import { icon } from './icons';
import { damageNumber, button, html } from './menu-controls';
import { rosterIcon, siegeIcon } from './roster-art';
import { boostControls, boostInventory, boostOptions, type BoostReview } from './super-boost';
import { troopSummonsOnly } from './troop-combat-guide';

export type ArmyFill = { room: number; description: string };
type Card = {
  type: 'spell' | 'troop' | 'squad';
  kind: SpellKind | TroopKind | SquadKind;
  name: string;
  art: string;
  level: number;
  powered?: string;
  space: number;
  prepared: number;
  available: number;
  issue: { label: string; message: string } | null;
  stats: string;
  role: string;
  siege?: boolean;
  boost?: BoostReview;
};

function trainingCard(card: Card, fills: Map<string, ArmyFill>) {
  const {
    type,
    kind,
    art,
    level,
    powered,
    space,
    prepared,
    available,
    issue,
    stats,
    role,
    siege,
    boost,
  } = card;
  const spell = type === 'spell';
  const command = spell ? 'brew' : 'train';
  const name = html(card.name);
  const room = issue ? 0 : siege ? Math.max(0, available) : unitsThatFit(available, space);
  const state = issue ? 'locked' : !room ? 'capacity' : prepared ? 'prepared' : 'ready';
  const limit = siege
    ? 'Reserve full'
    : `${space - available} more space${space - available === 1 ? '' : 's'}`;
  const reason = issue?.label ?? (room ? '' : limit);
  const hint = html(
    issue?.message ??
      (room
        ? 'Hold to keep adding'
        : siege
          ? 'Remove a Siege Machine or upgrade the Workshop to make room.'
          : spell
            ? 'Remove spells or upgrade a Spell Factory to make room.'
            : 'Remove troops or upgrade an Army Camp to make room.'),
  );
  const label = reason ? `${name}: ${html(reason)}` : `Add one ${name}`;
  const fill = `${command}-fill:${kind}`;
  const resource = spell ? 'spell' : 'housing';
  const cost = siege ? '' : `, ${room * space} ${resource} space${room * space === 1 ? '' : 's'}`;
  fills.set(fill, { room, description: `Fill: add ${room} ${card.name}${cost}` });
  const controls = boostControls(boost);
  const face = siege ? 'siege' : spell ? 'spell' : boost ? 'super' : 'troop';
  const remove = (all: boolean) => {
    const title = `Remove ${all ? 'every' : 'one'} ${name}`;
    return button(
      `remove-${all ? 'all-' : ''}${type}:${kind}`,
      `${icon('Minus', 12)} ${all ? 'All' : '1'}`,
      'army-remove',
      `aria-label="${title}" title="${title}" ${all ? '' : 'data-repeat'} ${prepared > (all ? 1 : 0) ? '' : 'disabled'}`,
    );
  };
  const action = button(
    `${command}:${kind}`,
    `<img src="${art}" alt="" draggable="false">`,
    'training-face',
    `${room ? '' : 'disabled'} data-repeat title="${hint}" aria-description="${hint}" aria-label="${label}"`,
  );
  const info = button(
    `${type}-info:${kind}`,
    '',
    'troop-info-button',
    `aria-label="About ${name}" title="${name} · ${html(role)}"`,
  );
  const housing = siege ? 'Siege reserve' : spell ? 'Spell housing' : 'Housing space';
  const five = spell
    ? ''
    : button(
        `train-five:${kind}`,
        '×5',
        'train-extra',
        `${room < 5 ? 'disabled' : ''} aria-label="Add five ${name}"`,
      );
  return `<article class="army-tile ${issue ? 'army-locked' : ''}" data-army-category="${type}s" data-army-super="${!!boost}" data-can-boost="${!!(boost?.potion || boost?.dark)}" data-army-prepared="${prepared > 0}" data-army-state="${state}" data-training="${face}">
    <div class="training-picture">
      ${action}
      <span class="training-cost" title="${housing}" aria-label="${space} ${housing.toLowerCase()}">${space}</span>
      <span class="army-prepared-count"><b data-army-count="${type}:${kind}">${prepared}</b> ready</span>
      ${boost?.active ? '<span class="training-timer" aria-hidden="true"></span>' : ''}
      ${info}
    </div>
    <h3>${spell ? name.replace(' Spell', '') : name} <small ${powered ? `class="potion-level" title="${powered}"` : ''}><span>★</span>${level}</small></h3>
    ${type === 'squad' && reason ? '' : `<small class="shop-count">${stats}</small>`}
    ${reason ? `<span class="training-reason">${html(reason)}</span>` : ''}
    ${controls.actions}
    <span class="army-bulk add-row">${five}${button(fill, 'Fill', 'train-extra', 'data-army-fill')}</span>
    <span class="army-bulk remove-row">${remove(false)}${remove(true)}</span>
    ${controls.details}
  </article>`;
}

function attackSummary(
  m: GameModel,
  kind: TroopKind,
  level: number,
  damage: number,
  direct: boolean,
) {
  if (
    kind === 'skywagon' ||
    (kind === 'trooplauncher' && (!m.battle || m.battle.nativeTroopLauncherFriendly))
  ) {
    return `${icon('Sparkles', 11)} ${barrelStats(kind, level).count} barrels`;
  }
  if (!direct) return `${icon('Sparkles', 11)} Summons`;
  const hit =
    kind === 'superdragon' && (!m.battle || m.battle.nativeSuperDragonBurst)
      ? superDragonBurstStats(level).damage
      : kind === 'flameflinger' && (!m.battle || m.battle.nativeFlameFlingerBursts)
        ? flameFlingerBurstStats(level).damage
        : damage;
  return `${icon('Swords', 11)} ${damageNumber(hit)}`;
}

/** A catalog render shares capacity and boost totals. The model rechecks them on input. */
export function trainingCards(
  m: GameModel,
  troopSpace: number,
  spellSpace: number,
  siegeRoom: number,
) {
  const inventory = boostInventory(m);
  const power = levelBoost(m, 'army')?.name;
  const fills = new Map<string, ArmyFill>();
  return {
    fills,
    squad(kind: SquadKind) {
      const { name, icon, unlock } = SQUADS[kind];
      const total = squadGroups(kind).reduce((n, g) => n + g.count, 0);
      return trainingCard({
        type: 'squad', kind, name, level: 1, art: '/' + icon,
        space: squadSpace(kind), prepared: m.state.army[kind] ?? 0, available: troopSpace,
        issue: m.squadBarracksLevel >= unlock ? null : {
          label: `Squad Barracks ${unlock}`, message: `Requires Squad Barracks level ${unlock}`,
        },
        stats: `${total} troops`, role: 'Squad',
      }, fills);
    },
    troop(kind: TroopKind) {
      const level = m.armyLevel(kind);
      const research = m.troopLevel(kind);
      const d = m.troopStats(kind, level);
      const siege = isSiege(kind);
      const direct = !troopSummonsOnly(nativeUnitStats(kind, level));
      const attack = attackSummary(m, kind, level, d.damage, direct);
      return trainingCard(
        {
          type: 'troop',
          kind,
          name: d.name,
          art: siege ? siegeIcon(kind, 'train') : rosterIcon(kind)!,
          level: m.troopDisplayLevel(kind) + level - research,
          powered: level > research ? power : undefined,
          space: siege ? 1 : d.space,
          prepared: m.state.army[kind] ?? 0,
          available: siege ? siegeRoom : troopSpace,
          issue: m.troopTrainingIssue(kind),
          siege,
          boost: boostOptions(m, kind, inventory),
          role: direct ? d.role : 'SUMMONER',
          stats: `<span title="Hitpoints">${icon('Heart', 11)} ${d.hp}</span><span title="Attack">${attack}</span>${d.flying ? '<span class="air-tag">AIR</span>' : ''}`,
        },
        fills,
      );
    },
    spell(kind: SpellKind) {
      const level = m.armySpellLevel(kind);
      const d = m.spellStats(kind, level);
      return trainingCard(
        {
          type: 'spell',
          kind,
          name: d.name,
          art: rosterIcon(kind)!,
          level,
          powered: level > m.spellLevel(kind) ? power : undefined,
          space: d.space,
          prepared: m.state.spells[kind] ?? 0,
          available: spellSpace,
          issue: m.spellTrainingIssue(kind),
          stats: d.effect,
          role: d.role,
        },
        fills,
      );
    },
  };
}
