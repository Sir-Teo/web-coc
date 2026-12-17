import trials from '../../reference/hud/super-trials-19.json' with { type: 'json' };
import order from '../../reference/hud/unit-stat-bars-19.json' with { type: 'json' };
import { barrelStats } from '../game/barrel-stats';
import { TROOP_SOURCE, unitKindForName } from '../game/native-units';
import { SPELL_NAMES } from '../game/troop-progression';
import { isSpellKind, SPELLS, TROOPS, type ResearchKind, type TroopKind } from '../game/data';
import { formatTime, type GameModel } from '../game/model';
import { PLAYGROUND, trialFor } from '../game/practice-mode';
import { superOriginal, superMinimum } from '../game/special-troops';
import { button, html, n } from './menu-controls';
import { rosterIcon, unitPortrait } from './roster-art';
import { fillScale } from './hud-state';
import type { troopDetailAvailability } from './troop-details';
import type { spellDetailAvailability } from './spell-details';

interface Details {
  kind: string;
  type: 'troop' | 'spell' | 'hero' | 'pet' | 'guardian';
  name: string;
  portrait: string;
  preview: boolean;
  aria: string;
  summary: string;
  actions: string;
  superUnit?: boolean;
  comparison?: string;
  facts: string;
  level: number;
  role: string;
  description: string;
  tactic: string;
}

export interface StatList {
  core: number;
  rows: [string, string][];
  meters: Record<string, [number, number]>;
}

interface UnitView extends StatList {
  kind: ResearchKind;
  level: number;
  role: string;
  description: string;
  tactic: string;
  availability?:
    ReturnType<typeof troopDetailAvailability> | ReturnType<typeof spellDetailAvailability>;
  boostNote: string;
  research: string;
}

// Match the half-width stat bars and the smaller troop_info_field rows.
const statIcons: Record<string, string> = {
  Hitpoints: 'hp',
  'Damage per second': 'damage',
  'Direct damage per second': 'damage',
  'Primary damage per second': 'damage',
  'Log damage per second': 'damage',
  'Healing per second': 'heal_troop',
  'Total troop healing': 'heal_troop',
  'Movement speed': 'unitSpeed',
  'Attack range': 'range',
  'Healing range': 'range',
  'Attack interval': 'attack_speed',
  'Burst interval': 'attack_speed',
  'Healing interval': 'attack_speed',
  'Attack targets': 'targets',
  Targets: 'targets',
  'Effect radius': 'damage_radius',
  'Housing space': 'capacity_housing',
  'Siege reserve space': 'capacity_siege',
  'Total hero healing': 'heal_hero',
  'Base lifetime': 'stun_duration',
  'Barrel stock': 'spawntroops',
  'Firemite stock': 'spawntroops',
  'Yetimite stock': 'spawntroops',
  'Electromite stock': 'spawntroops',
  'Skeleton limit': 'skeleton',
  'Flames per burst': 'burst_amount',
  'Shots per burst': 'burst_amount',
  'Payload troop levels': 'spawntroops',
  'Lifetime Knight limit': 'spawntroops',
  'Damage blocked': 'hp',
  'Movement slow': 'unitSpeed',
  'Attack slow': 'attack_speed',
  'Each copy lives': 'stun_duration',
  Damage: 'damage',
  'Stun duration': 'stun_duration',
  'Freeze duration': 'stun_duration',
  'Damage increase': 'damage',
  'Spell duration': 'stun_duration',
  'Root duration': 'stun_duration',
  'Breach holds for': 'stun_duration',
  'Maximum DPS': 'poison_damage',
  'Housing copied': 'capacity_housing',
  'Housing recalled': 'capacity_housing',
  'Hero returns with': 'hp_percentage',
  'Bats summoned': 'capacity_housing',
  'Skeletons summoned': 'skeleton',
  'Totem maximum hitpoints': 'hp',
  'First cast building damage': 'damage',
  'Defense priority duration': 'stun_duration',
  'Movement increase': 'unitSpeed',
};

// The package selects fields by mechanic. Exclude unsupported mechanics and
// prefer the actual values available under the battle's replay rules.
const sourceOrder: Readonly<Record<string, readonly string[]>> = order;
const fieldLabels: Record<string, string[]> = {
  HitPoints: ['Hitpoints'],
  DamagePerSecond: ['Damage per second'],
  HousingSpace: ['Housing space', 'Siege reserve space'],
  DegenerationTime: ['Base lifetime'],
  NumAttacks: ['Barrel stock'],
  SplitLevelOfUnitsSpawnedByProjectileHitSpell: ['Payload troop levels'],
  UnifiedLevelOfUnitsSpawnedByProjectileHitSpell: ['Payload troop levels'],
  UnitsSpawned: ['Yetimite stock', 'Electromite stock'],
  MaxSummonedUnitsCount: ['Skeleton limit'],
  SummonedUnitsCount: ['Firemite stock'],
  TotalSummonedUnits: ['Lifetime Knight limit'],
  TargetType: ['Attack targets', 'Targets'],
  MovementSpeed: ['Movement speed', 'Movement increase', 'Movement slow'],
  Range: ['Attack range'],
  AttackSpeed: ['Attack interval', 'Attack slow'],
  Heal: ['Total troop healing'],
  HeroHeal: ['Total hero healing'],
  StunTime: ['Stun duration'],
  Damage: ['Damage', 'Damage increase'],
  DamagePoison: ['Maximum DPS'],
  GivenAbilityShieldPercent: ['Damage blocked'],
  GivenAbilityDuration: ['Freeze duration', 'Defense priority duration'],
  Radius: ['Effect radius'],
  UnitsSpawnedByChainSpellHP: ['Totem maximum hitpoints'],
  DuplicateCapacity: ['Housing copied'],
  DuplicateDuration: ['Each copy lives'],
  SpellTime: ['Spell duration'],
  SpellTimeExtraTick: ['Spell duration'],
};

function stats(view: UnitView, spell: boolean) {
  const kind = view.kind;
  const fields = sourceOrder[isSpellKind(kind) ? SPELL_NAMES[kind] : TROOP_SOURCE[kind]];
  const cargoIcons = new Map<string, string>();
  const cargoFields: Record<string, string[]> = {};
  if (kind === 'trooplauncher' || kind === 'skywagon') {
    barrelStats(kind, view.level).payload.forEach(({ name }, i) => {
      const label = `${name}s per barrel`;
      const troop = unitKindForName(name);
      if (troop) cargoIcons.set(label, troop);
      cargoFields[`NumUnitSpawnedByProjectileHitSpell${i + 1}`] = [label];
    });
  }
  const priority =
    fields?.flatMap((field) => fieldLabels[field] ?? cargoFields[field] ?? []) ??
    Object.keys(view.meters);
  return statRows(view, priority, spell, cargoIcons);
}

export function statRows(
  view: StatList,
  priority: readonly string[],
  spell = false,
  cargoIcons = new Map<string, string>(),
) {
  const candidates = view.rows
    .filter(([label, value]) => statIcons[label] && value !== 'None' && value.length <= 24)
    .map(([label]) => label);
  const ranked = [
    ...new Set([...priority.filter((label) => candidates.includes(label)), ...candidates]),
  ];
  const cards = ranked.slice(0, ranked.length >= 4 ? 4 : 2);
  const rankedFields = [
    ...new Set([
      ...cards,
      ...priority.filter((label) => cargoIcons.has(label) || label === 'Payload troop levels'),
    ]),
  ];
  return view.rows
    .map(([label, value], i) => {
      const icon = spell && label === 'Housing space' ? 'capacity_spell' : statIcons[label];
      const cargo = cargoIcons.get(label);
      const path = cargo ? rosterIcon(cargo) : icon && `/assets/hud-native/v19/unit-${icon}.png`;
      const rank = cards.indexOf(label);
      const index = rankedFields.indexOf(label);
      const artwork =
        path && value !== 'None'
          ? ` class="${rank >= 0 ? 'unit-stat' : 'unit-field'}" style="${index >= 0 ? `order:${index - rankedFields.length};` : ''}--stat-icon:url('${path}')"`
          : '';
      const pair = view.meters[label];
      const bar =
        pair && rank >= 0 && pair[1] > 0
          ? `<span class="unit-meter" aria-hidden="true"><i style="transform:${fillScale((100 * pair[0]) / pair[1])}"></i></span>`
          : '';
      return `<div data-troop-stat-group="${i < view.core ? 'core' : 'ability'}"${artwork}><dt>${html(label)}</dt><dd>${html(value)}${bar}</dd></div>`;
    })
    .join('');
}

function availability(v: UnitView['availability'], type: string, clock: number) {
  if (!v) return '';
  const boost =
    'boostEnd' in v && v.boostEnd
      ? ` · Boost active · <b data-boost-end="${v.boostEnd}">${formatTime((v.boostEnd - clock) / 1000)}</b> left`
      : '';
  return `<div class="troop-availability" data-${type}-availability="${v.state}">
    <strong>${html(v.label)}</strong><span>${html(v.detail)}</span>
    <small>${n(v.prepared)} prepared${boost}</small></div>`;
}

function superComparison(m: GameModel, kind: TroopKind, base: TroopKind) {
  const trial = trialFor(kind)?.army[0];
  if (!trial) return '';
  const current = m.troopLevel(base);
  const minimum = superMinimum(kind);
  const note =
    current < minimum
      ? trials.unlock
          .replace('<num>', String(minimum))
          .replace('<troop>', TROOPS[base].name)
          .replace(/\.$/, ' to boost.')
      : trials.matches
          .replace('<super>', TROOPS[kind].name)
          .replace('<original>', TROOPS[base].name);
  const tile = (troop: TroopKind, level: number) => `<span class="super-tile">
    <img src="${rosterIcon(troop)}" alt="${html(TROOPS[troop].name)}">
    <b aria-label="Level ${level}">${level}</b>
  </span>`;
  return `<section class="super-comparison" aria-label="Super Troop levels">
    <img class="super-emblem" src="/${trials.comparison.assets.emblem.path}" alt="">
    ${tile(base, current)}${tile(kind, m.troopDisplayLevel(kind))}
    <div><p>${html(note)}</p><strong>Free trial · ${trial.count} × Level ${trial.level}</strong></div>
    </section>`;
}

export function unitWindow(m: GameModel, view: UnitView) {
  const { kind, role, level, description, tactic, research, boostNote } = view;
  const spell = isSpellKind(kind);
  const type = spell ? 'spell' : 'troop';
  const base = spell ? undefined : superOriginal(kind);
  const name = html(spell ? SPELLS[kind].name : TROOPS[kind].name);
  const researchText = spell ? 'Research spell' : base ? 'Research base troop' : 'Research troop';
  const researchName = base ? html(TROOPS[base].name) : name;
  const aria = spell ? 'Spell effects and requirements' : 'Troop statistics and requirements';
  return detailWindow({
    kind,
    role,
    level,
    description,
    tactic,
    type,
    name,
    aria,
    superUnit: !!base,
    comparison: !spell && base && !m.battle ? superComparison(m, kind, base) : undefined,
    portrait: unitPortrait(kind),
    preview: !m.battle,
    facts: stats(view, spell),
    summary: boostNote + availability(view.availability, type, m.clock) + research,
    actions: `${
      base && !m.battle
        ? button(
            `super-trial:${kind}`,
            html(PLAYGROUND.action),
            'unit-barracks',
            `aria-label="Try ${name}" aria-description="Use a provided army in the Playground without activating a boost."`,
          )
        : button(
            'army',
            spell ? 'Brew spells' : 'Train troops',
            'unit-barracks',
            `title="Return to ${name} in the Army catalog" aria-description="Opens the Army catalog at this ${type}"`,
          )
    }
      ${m.battle ? '' : button(`research-view:${base ?? kind}`, researchText, 'unit-upgrade', spell ? `title="Review ${name} research"` : `aria-label="${researchText}: ${researchName}"`)}`,
  });
}

export function detailWindow(details: Details) {
  const {
    type,
    kind,
    name,
    role,
    level,
    portrait,
    description,
    tactic,
    aria,
    superUnit,
    summary,
    facts,
    actions,
  } = details;
  const spell = type === 'spell';
  return `<div class="modal-body troop-info-body${spell ? ' spell-info-body' : ''}" data-${type}-kind="${kind}">
    <div class="troop-info-scroll" id="${type}-details-scroll" role="region" aria-label="${aria}" tabindex="0">
      <div class="unit-summary">
        <div class="troop-info-hero${superUnit ? ' super-unit' : ''}">
          <img src="${portrait}" alt="${name}" draggable="false">
          ${details.preview ? button(`unit-preview:${kind}`, '', 'unit-preview', `aria-label="Watch ${name} ${type === 'guardian' ? 'defend' : 'in action'}"`) : ''}
          <div><span class="eyebrow">${html(role)} · LEVEL ${level}</span>
          <p>${html(description)}</p></div>
        </div>
        ${summary}
      </div>
      <div class="unit-facts">
        ${details.comparison ?? ''}
        <dl class="troop-stats">${facts}</dl>
        <p class="troop-tactic">${html(tactic)}</p>
      </div>
    </div>
    <div class="troop-info-actions">${actions}</div>
  </div>`;
}
