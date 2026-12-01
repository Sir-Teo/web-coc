import { heroPortraitMarkup } from './hero-portrait-motion';
import descriptions from '../../reference/hud/army-choice-descriptions.json';
import type { ArmyPreset } from '../game/army';
import type { GameModel } from '../game/model';
import { nativeRow, num } from '../game/native-data';
import {
  HERO_SOURCE, PET_SOURCE, PET_DISPLAY, ITEM_BY_SLUG, heroMaxLevel, heroUnlockHall, itemHero, itemName, itemRarity,
  itemStats, itemUnlockBlacksmith, petMaxLevel, petUnlockHouse, validHero, validItem, validPet,
} from '../game/native-hero-data';
import { heroStatsFor, petStatsFor } from '../game/native-heroes';
import type { NativeUnitStats } from '../game/native-units';
import type { HeroField } from '../game/recipe-heroes';
import { recipeChoicePortrait } from './recipe-hero-picker';

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
type Stat = [label: string, value: string, meter?: { icon: 'hp' | 'damage'; fraction: number }];

function unitStats(stats: NativeUnitStats, max: NativeUnitStats): Stat[] {
  const healing = stats.heal > 0;
  const output = (unit: NativeUnitStats) => healing ? unit.heal / unit.rate : unit.dps;
  return [
    ['Hitpoints', number.format(stats.hp), { icon: 'hp', fraction: stats.hp / max.hp }],
    [healing ? 'Healing per second' : 'Damage per second', number.format(output(stats)),
      { icon: healing ? 'hp' : 'damage', fraction: output(stats) / Math.max(1, output(max)) }],
    ['Attack range', number.format(stats.range) + (stats.range === 1 ? ' tile' : ' tiles')],
    ['Movement speed', number.format(stats.speed) + ' tiles/s'],
  ];
}

/** Both information screens use the same two native page icons. */
export function infoPageButtons(name: string, current: 'stats' | 'details', action: string) {
  return (['stats', 'details'] as const).map(page =>
    `<button data-action="${action}:${page}" aria-label="${name} ${page}" aria-pressed="${page === current}"><img src="/assets/hud-native/info-${page === 'stats' ? 'sword' : 'bars'}.webp" alt=""></button>`).join('');
}

export function recipeChoiceDetail(m: GameModel, draft: ArmyPreset, field: HeroField, value: string, page: 'stats' | 'details') {
  let name: string, description: string, level: number | undefined, unavailable: string, stats: Stat[];
  let rarity: string | undefined;
  if (field === 'hero' && validHero(value)) {
    name = HERO_SOURCE[value];
    level = m.heroProgress(value)?.level;
    unavailable = 'Requires Hero Hall level ' + heroUnlockHall(value);
    description = descriptions.heroes[HERO_SOURCE[value]];
    const hero = draft.heroes?.find(h => h.kind === value) ?? (level ? m.currentPresetHero(value) : undefined);
    const items = (hero?.items ?? []).filter(slug => m.gear.levels[slug]).map(slug => ({ slug, level: m.gear.levels[slug] }));
    const atLevel = (n: number) => heroStatsFor({ kind: value, level: n, items,
      ...(hero?.wardenMode === 'air' ? { wardenAir: true } : {}) }, m.townhallLevel);
    stats = unitStats(atLevel(level ?? 1), atLevel(heroMaxLevel(value)));
  } else if (field === 'pet' && validPet(value)) {
    name = PET_DISPLAY[value];
    level = m.petProgress.levels[value];
    unavailable = 'Requires Pet House level ' + petUnlockHouse(value);
    description = descriptions.pets[PET_SOURCE[value]];
    stats = unitStats(petStatsFor({ kind: value, level: level ?? 1 }), petStatsFor({ kind: value, level: petMaxLevel(value) }));
  } else if ((field === 'gear1' || field === 'gear2') && validItem(value)) {
    name = itemName(value);
    level = m.gear.levels[value];
    const epic = itemRarity(value) === 'EPIC';
    unavailable = epic ? 'Equipment not owned' : 'Requires Blacksmith level ' + itemUnlockBlacksmith(value);
    rarity = epic ? 'Epic' : 'Common';
    const item = itemStats(value, level ?? 1);
    const primary = item.abilities[0];
    const ability = primary && nativeRow('abilities', primary.name, primary.level);
    const copy: Record<string, string> = descriptions.items;
    description = copy[ITEM_BY_SLUG.get(value)!].replace(/<num(2?)>/g, (_, second: string) => {
      const key = 'InfoScreenAttribute' + (second || '1');
      return number.format(num(ability, key) / (num(ability, key + 'Divider') || 1));
    });
    stats = [['Hero', HERO_SOURCE[itemHero(value)]], ['Ability', item.passive ? 'Passive' : 'Active']];
    if (item.hp) stats.push(['Hitpoint increase', '+' + number.format(item.hp)]);
    if (item.dps) stats.push(['Damage per second increase', '+' + number.format(item.dps)]);
    if (item.heal) stats.push(['Health recovery', '+' + number.format(item.heal)]);
    if (item.attackSpeed) stats.push(['Attack speed increase', '+' + number.format(item.attackSpeed * 100) + '%']);
    if (num(ability, 'DeactivateAfterTime')) stats.push(['Ability duration', number.format(num(ability, 'DeactivateAfterTime') / 1000) + 's']);
  } else return '';
  const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const portrait = field === 'hero' && validHero(value) ? heroPortraitMarkup('info', value, m.reducedMotion)
    : `<img src="${field === 'pet' ? '/assets/hud-native/army-info-pet-' + value + '.webp' : recipeChoicePortrait(value, field)}" alt="" draggable="false">`;
  const tiles = stats.map(([label, val, meter]) =>
    `<div class="ci-tile${meter ? ' ci-meter-tile' : ''}">${meter ? `<img src="/assets/hud-native/info-${meter.icon}.webp" alt="">` : ''}
      <dt>${escape(label)}</dt><dd>${escape(val)}</dd>${meter ? `<i class="ci-meter" aria-hidden="true"><i style="width:${Math.min(100, meter.fraction * 100)}%"></i></i>` : ''}</div>`).join('');
  return `<div class="modal-backdrop ci-backdrop"><section class="native-info-window recipe-choice-detail" data-choice-kind="${field}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header class="ci-head"><h2 id="modal-title">${escape(name)} <span>Level ${level ?? 1}</span></h2>
    <button class="ci-close" data-action="close" aria-label="Close dialog"></button></header>
    <div class="ci-preview"><span class="choice-art">${portrait}</span>${rarity ? `<b class="choice-rarity ${rarity.toLowerCase()}">${rarity}</b>` : ''}</div>
    <div class="ci-well"><div class="ci-content">${level ? '' : `<p class="choice-locked">${escape(unavailable)}</p>`}
    ${page === 'stats' ? `<dl class="ci-tiles">${tiles}</dl>` : `<p class="choice-description">${escape(description)}</p>`}</div>
    <div class="ci-pages" role="group" aria-label="Information pages">${infoPageButtons(name, page, 'recipe-choice-page')}</div></div></section></div>`;
}
