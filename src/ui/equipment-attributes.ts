import texts from '../../reference/equipment/texts-19.json' with { type: 'json' };
import { equipmentAbilityRow, equipmentStatBars } from '../game/equipment-profile';
import { ITEM_BY_SLUG, itemSlug, itemStats } from '../game/native-hero-data';
import { flag, nativeRow, num, seconds, text, tiles } from '../game/native-data';

export const EQUIPMENT_DESCRIPTIONS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(texts.items).map(([name, item]) => [itemSlug(name), item.info]),
);
const f = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });
const percent = (v: number) => `${f(v)}%`;
const sec = (v: number) => `${f(v)}s`;
const tile = (v: number) => `${f(v)} ${v === 1 ? 'tile' : 'tiles'}`;
const bonus = (v: number) => `+${f(v)}`;
type Attribute = [string, string];
type Stat = [label: string, value: string, bar?: string];
/** Player-facing attributes read directly from each item's linked ability and spell level. */
export function equipmentAttributes(slug: string, level: number, preview = false): Attribute[] {
  const stats = itemStats(slug, level),
    rows = stats.abilities.map((a) => equipmentAbilityRow(a.name, a.level));
  const a = rows[0],
    extra = rows[1];
  const value = (key: string) => num(a, key),
    duration = seconds(a, 'DeactivateAfterTime');
  const spellKey = ['AuraSpell', 'SelfSpell', 'CastSpell'].find((k) => text(a, k));
  const spell = spellKey
    ? nativeRow('spells', text(a, spellKey), num(a, `${spellKey}Level`, 1))
    : undefined;
  const sp = (key: string) => num(spell, key),
    radius = tile(tiles(spell, 'Radius'));
  const base: Stat[] = [
    ['Hitpoint increase', stats.hp ? bonus(stats.hp) : '—', 'HitPoints'],
    ['Damage per second', stats.dps ? bonus(stats.dps) : '—', 'DamagePerSecond'],
    ['Hitpoint recovery', stats.heal ? f(stats.heal) : '—', 'HeroAbilityHealthBoost'],
    [
      'Attack speed',
      stats.attackSpeed ? `+${percent(stats.attackSpeed * 100)}` : '—',
      'AttackSpeedPercentage',
    ],
  ];
  const summon = (name: string): Attribute[] => [
    [`${name} summoned`, f(value('TroopCount'))],
    [
      `Summoned ${name === 'Barbarians' ? 'Barbarian' : name === 'Archers' ? 'Archer' : name === 'Healers' ? 'Healer' : name === 'Hog Riders' ? 'Hog Rider' : name === 'Henchmen' ? 'Henchman' : name === 'Lavaloons' ? 'Lavaloon' : name} level`,
      flag(a, 'CopySpawnnedTroopLevelFromAvatar')
        ? `Matches your ${name === 'Barbarians' ? 'Barbarian' : 'Archer'} level`
        : f(num(a, 'TroopLevel', 1)),
    ],
  ];
  let effect: Stat[] = [];
  switch (slug) {
    case 'blizzard-axe':
      effect = [
        ['Duration', sec(duration), 'HeroAbilityDuration'],
        ['Aura damage per second', f(sp('Damage') / seconds(spell, 'TimeBetweenHitsMS')), 'AuraDamagePerSecond'],
        ['Radius', radius, 'DamageRadius'],
        ['Slowdown', percent(sp('FreezePercent')), 'FreezePercent'],
        ['Activations', f(value('MaxActivations'))],
        ['Cooldown', sec(seconds(a, 'ActivationCooldown'))],
      ];
      break;
    case 'barbarian-puppet':
      effect = summon('Barbarians');
      break;
    case 'archer-puppet':
      effect = summon('Archers');
      break;
    case 'rage-vial':
      effect = [
        ['Damage boost', `+${percent(value('BoostDamagePercentage'))}`],
        ['Movement speed boost', `+${f(tiles(a, 'SpeedBoost'))} tiles/s`],
        ['Duration', sec(duration)],
      ];
      break;
    case 'earthquake-boots':
      effect = [
        ['Building damage per pulse', percent(sp('BuildingDamagePermil') / 10)],
        ['Ground troop damage per pulse', percent(sp('TroopDamagePermil') / 10)],
        ['Radius', radius],
        ['Pulses', f(sp('NumberOfHits'))],
        ['Pulse interval', sec(seconds(spell, 'TimeBetweenHitsMS'))],
      ];
      break;
    case 'vampstache':
      effect = [['Healing per hit', f(-value('SelfDamagePerHit'))]];
      break;
    case 'giant-gauntlet':
      effect = [
        ['Damage reduction', percent(value('ShieldProtectionPercent'))],
        ['Splash radius', tile(tiles(a, 'DamageRadius'))],
        ['Duration', sec(duration)],
        ['Regeneration per pulse', f(num(extra, 'Regeneration'))],
      ];
      break;
    case 'spiky-ball':
      effect = [
        ['Damage per target', f(value('Damage'))],
        ['Targets', f(value('ProjectileBounces') + 1)],
      ];
      break;
    case 'snake-bracelet':
      effect = [
        ['Damage taken per activation', f(value('ActiveAfterTakingDamage'))],
        ['Maximum activations', f(value('MaxActivations'))],
        ['Snake level', f(sp('SpawnUpgradeLevel'))],
      ];
      break;
    case 'stick-horse':
      effect = [
        ['Duration', sec(duration)],
        ['Movement speed boost', `+${f(tiles(a, 'SpeedBoost'))} tiles/s`],
        ['Attack interval while active', sec(seconds(a, 'AttackSpeed'))],
      ];
      break;
    case 'invisibility-vial':
      effect = [
        ['Invisibility duration', sec(duration)],
        ['Extra damage per shot', bonus(value('ExtraDamageFlat'))],
      ];
      break;
    case 'piercing-arrow':
      effect = [
        ['Arrow damage', f(value('Damage'))],
        [
          'Damage to Air Defenses',
          f(value('Damage') * (1 + value('ExtraDamagePercentageAgainstTarget') / 100)),
        ],
        ['Piercing radius', tile(tiles(a, 'PenetratingRadius'))],
      ];
      break;
    case 'healer-puppet':
      effect = [...summon('Healers'), ['Regeneration per pulse', f(num(extra, 'Regeneration'))]];
      break;
    case 'frozen-arrow':
      effect = [
        ['Target slowdown', percent(value('FrostOnHitPercent'))],
        ['Slow duration', sec(seconds(a, 'FrostOnHitTime'))],
      ];
      break;
    case 'magic-mirror':
      effect = [
        ['Queen copies', f(value('TroopCount'))],
        ['Invisibility duration', sec(duration)],
      ];
      break;
    case 'action-figure':
      effect = [
        ['Giant Giants summoned', f(value('TroopCount'))],
        ['Summoned Giant Giant level', f(value('TroopLevel'))],
        ['Invisibility duration', sec(duration)],
        ['Regeneration per pulse', f(num(extra, 'Regeneration'))],
      ];
      break;
    case 'monolith-arrow':
      effect = [
        [
          'Target health damage · initial',
          percent(value('DamagePermilHp') / 10),
          'IncreasingAdditionalDamagePerTargetHp',
        ],
        ['Target health damage · middle', percent(num(rows[1], 'DamagePermilHp') / 10)],
        ['Target health damage · final', percent(num(rows[2], 'DamagePermilHp') / 10)],
        ['First threshold (housing deployed)', f(value('DeactivateAfterHousingSpaceDeployed') - 1)],
        [
          'Second threshold (housing deployed)',
          f(num(rows[1], 'DeactivateAfterHousingSpaceDeployed') - 1),
        ],
        ['Damage reduction', percent(value('ShieldProtectionPercent')), 'ShieldPercent'],
      ];
      break;
    case 'henchmen-puppet':
      effect = [...summon('Henchmen'), ['Invisibility duration', sec(duration)]];
      break;
    case 'dark-orb':
      effect = [
        ['Damage', f(value('Damage'))],
        ['Slowdown', percent(value('FrostOnHitPercent'))],
        ['Slow duration', sec(seconds(a, 'FrostOnHitTime'))],
        ['Path radius', tile(tiles(a, 'PenetratingRadius'))],
      ];
      break;
    case 'cosmic-portal':
      effect = [
        ['Radius', tile(tiles(a, 'RecallTroopsRadius')), 'Radius'],
        ['Recall healing', percent(value('RecallHealPercent')), 'Heal'],
        ['Movement speed', bonus(value('RecallSpeedBoost')), 'MovementSpeedBoost'],
        ['Recall capacity', f(value('RecallHousing')), 'RecallCapacity'],
        ['Haste duration', sec(seconds(a, 'RecallSpeedBoostTimeMS'))],
        ['Activation delay', sec(seconds(a, 'PreActivationDelayTime'))],
      ];
      break;
    case 'metal-pants':
      effect = [
        ['Damage reduction', percent(value('ShieldProtectionPercent'))],
        ['Duration', sec(duration)],
      ];
      break;
    case 'noble-iron':
      effect = [
        ['Empowered shots', f(value('DeactivateAfterNumberOfHits'))],
        ['Extra damage per shot', bonus(value('ExtraDamageFlat'))],
        ['Attack range', tile(tiles(a, 'AttackRange'))],
      ];
      break;
    case 'dark-crown':
      effect = [
        ['Maximum health bonus', percent(value('PercentHealthIncrease')), 'MaxHealthIncrease'],
        ['Maximum damage bonus', percent(value('BoostDamagePercentage')), 'MaxDamageIncrease'],
        ...rows
          .filter((r) => num(r, 'ActiveAfterFriendlyHousingSpaceDied'))
          .sort(
            (x, y) =>
              num(x, 'ActiveAfterFriendlyHousingSpaceDied') -
              num(y, 'ActiveAfterFriendlyHousingSpaceDied'),
          )
          .map((r): Stat => [
            `${f(num(r, 'ActiveAfterFriendlyHousingSpaceDied'))} housing lost`,
            `+${percent(num(r, 'PercentHealthIncrease'))} HP · +${percent(num(r, 'BoostDamagePercentage'))} damage`,
          ]),
      ];
      break;
    case 'meteor-staff':
      effect = [
        ['Meteor damage', f(sp('Damage')), 'AbilitySpellDamage'],
        ['Radius', radius, 'DamageRadius'],
        ['Interval', sec(seconds(a, 'ActivationCooldown')), 'AbilityCooldown'],
      ];
      break;
    case 'eternal-tome':
      effect = [
        ['Protection time', sec(duration + seconds(spell, 'ShieldTime'))],
        ['Damage reduction', percent(sp('ShieldProtectionPercent'))],
        ['Aura radius', radius],
      ];
      break;
    case 'life-gem':
      effect = [
        ['Health bonus', percent(sp('ExtraHealthPermil') / 10)],
        ['Maximum bonus HP', f(sp('ExtraHealthMax'))],
        ['Aura radius', radius],
      ];
      break;
    case 'rage-gem':
      effect = [
        ['Allied damage boost', percent(sp('DamageBoostPercent'))],
        ['Aura radius', radius],
      ];
      break;
    case 'healing-tome':
      effect = [
        [
          'Healing per second',
          f(Math.abs(sp('Damage')) / Math.max(0.001, seconds(spell, 'TimeBetweenHitsMS'))),
        ],
        ['Aura radius', radius],
        ['Duration', sec(duration)],
      ];
      break;
    case 'fireball':
      effect = [
        ['Fireball damage', f(value('Damage'))],
        ['Splash radius', tile(tiles(a, 'DamageRadius'))],
      ];
      break;
    case 'lavaloon-puppet':
      effect = summon('Lavaloons');
      break;
    case 'heroic-torch':
      effect = [
        ['Activation time', sec(duration), 'HeroAbilityDuration'],
        ['Movement bonus', percent(value('InfoScreenAttribute1')), 'SpeedBoostFromSpell'],
        ['Damage reduction', percent(sp('ShieldProtectionPercent')), 'DamageReductionFromSpell'],
        ['Aura radius', radius],
      ];
      break;
    case 'seeking-shield':
      effect = [
        ['Damage per target', f(value('Damage'))],
        ['Targets', f(value('ProjectileBounces') + 1)],
      ];
      break;
    case 'shield-brooch':
      effect = [
        ['Damage absorbed', f(value('AbsorbChargeMax')), 'DamageAbsorbed'],
        ['Burst damage', f(sp('Damage')), 'AbilitySpellDamage'],
        ['Burst radius', radius, 'DamageRadius'],
      ];
      break;
    case 'royal-gem':
      effect = [['Ability healing', f(value('HealOnActivation'))]];
      break;
    case 'hog-rider-puppet':
      effect = [...summon('Hog Riders'), ['Invisibility duration', sec(duration)]];
      break;
    case 'haste-vial':
      effect = [
        ['Duration', sec(duration)],
        ['Movement speed boost', `+${f(tiles(a, 'SpeedBoost'))} tiles/s`],
        ['Attack interval while active', sec(seconds(a, 'AttackSpeed'))],
      ];
      break;
    case 'rocket-spear':
      effect = [
        ['Empowered throws', f(value('DeactivateAfterNumberOfHits'))],
        ['Extra damage per throw', bonus(value('ExtraDamageFlat'))],
        ['Attack range', tile(tiles(a, 'AttackRange'))],
        ['Splash radius', tile(tiles(a, 'DamageRadius'))],
      ];
      break;
    case 'electro-boots':
      effect = [
        ['Damage per pulse', f(sp('Damage'))],
        ['Pulse interval', sec(seconds(spell, 'TimeBetweenHitsMS'))],
        ['Aura radius', radius],
        ['Regeneration per pulse', f(num(extra, 'Regeneration'))],
      ];
      break;
    case 'frost-charm':
      effect = [
        ['Projectiles', f(value('ProjectileOnActivationCount'))],
        ['Damage per projectile', f(value('Damage'))],
        ['Freeze duration', sec(seconds(a, 'FrostOnHitTime'))],
      ];
      break;
    case 'fire-heart':
      effect = [
        ['Death explosion damage', f(sp('Damage')), 'SelfSpellDamage'],
        ['Radius', radius, 'DamageRadius'],
        ['Regeneration per pulse', f(num(extra, 'Regeneration')), 'RepairPerSecond'],
      ];
      break;
    case 'flame-blower':
      effect = [
        ['Flame damage', f(sp('Damage')), 'SelfSpellDamage'],
        ['Range', radius],
        ['Cone angle', `${f(sp('ConeAngle'))}°`],
      ];
      break;
    case 'stun-blaster':
      effect = [
        ['Blast damage', f(sp('Damage')), 'SelfSpellDamage'],
        ['Radius', radius, 'DamageRadius'],
        ['Stun duration', sec(seconds(spell, 'StunTimeMS')), 'StunTime'],
      ];
      break;
    case 'electroattack':
      effect = [
        ['Lightning damage', f(value('Damage')), 'Damage'],
        ['Additional chain targets', f(value('ChainAttackDepth') - 1), 'NumberTargets'],
        ['Chain reach', tile(tiles(a, 'ChainAttackDistance'))],
        ['Damage reduction per jump', percent(value('ChainAttackDamageReductionPercent'))],
      ];
      break;
    case 'rocket-backpack':
      effect = [
        ['Damage along path', f(value('ActAsPenetratingDamage')), 'ActAsPenetratingDamage'],
        ['Path radius', tile(tiles(a, 'ActAsPenetratingRadius'))],
        ['Activation delay', sec(seconds(a, 'PreActivationDelayTime'))],
        ['Dash speed', `${f(tiles(a, 'Speed'))} tiles/s`],
      ];
      break;
    case 'draconic-counter':
      effect = [
        ['Counterattack damage', f(value('ReflectedDamage')), 'ReflectedDamage'],
        ['Healing per counter', f(value('HealOnReflect')), 'HealOnReflect'],
        ['Cooldown per attacker', sec(seconds(a, 'ReflectCooldownMS'))],
      ];
      break;
  }
  // The client defines the first rows for some items. Preserve the other
  // effect details below them and omit bonuses the item never supplies.
  const order = equipmentStatBars[ITEM_BY_SLUG.get(slug) ?? ''];
  const bonuses = base.filter(([, value]) => value !== '—');
  let rowsToShow = [...bonuses, ...effect];
  if (order) {
    const rank = ([, , bar]: Stat) => {
      const index = bar ? order.indexOf(bar) : -1;
      return index < 0 ? order.length : index;
    };
    rowsToShow.sort((left, right) => rank(left) - rank(right));
  } else if (preview) {
    rowsToShow = [...effect.slice(0, 2), ...bonuses.slice(0, 1)];
  }
  if (preview) rowsToShow = rowsToShow.slice(0, 3);
  return rowsToShow.map(([label, value]) => [label, value]);
}
