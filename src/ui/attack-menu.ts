import source from '../../reference/hud/attack-menu-19.json' with { type: 'json' };
import {
  PRACTICE_LEVELS,
  PRACTICE_TOWN_HALL,
  type PracticeLevel,
} from '../game/practice-mode';
import { SPELLS, TROOPS } from '../game/data';
import { HERO_SOURCE } from '../game/native-hero-data';
import type { GameModel } from '../game/model';
import { campaignScore, campaignStageView, type CampaignStageView } from './campaign-view';
import {
  campaignAmount,
  campaignResourceKeys,
  type CampaignResources,
} from '../game/campaign-loot';
import { GEM_TEXTS } from '../game/gem-costs';
import { button, html, n, starCountLabel } from './menu-controls';
import { goblinBadge, goblinScore, goblinRoute } from './goblin-route';
import { heroRosterIcon, rosterIcon } from './roster-art';

const { assets, labels } = source;
const tabs = ['battle', 'trail', 'practice'] as const;
const pages = [...tabs, 'list'] as const;
export const attackTab = (page: AttackPage) => page === 'list' ? 'trail' : page;
export type AttackPage = (typeof pages)[number];
export const attackPage = (name: string): name is AttackPage => pages.some((page) => page === name);
export const attackTitle = {
  battle: labels.MULTIPLAYER,
  list: 'Campaign',
  trail: labels.SINGLEPLAYER,
  practice: labels.TRAINING_LEVELS,
};
export type AttackNavigation = ReturnType<typeof attackNavigation>;
export function attackNavigation(page: AttackPage, model: GameModel) {
  const stars = goblinRoute.positions.reduce(
    (total, _, index) => total + campaignScore(model, index),
    0,
  );
  const cleared = PRACTICE_LEVELS.filter((level) => campaignScore(model, level.stage - 1) > 0).length;
  return { page, stars, cleared };
}

export function attackTabs({ page, stars, cleared }: AttackNavigation) {
  const faces = {
    battle: [assets['battle-small'].path, assets.battle.path],
    trail: [assets['single-small'].path, goblinBadge],
    practice: [assets.practice.path, assets.practice.path],
  };
  const progress = {
    battle: '',
    trail: goblinScore(stars),
    practice: `<span class="practice-score"><img alt="" src="/${assets.check.path}">${cleared} / ${PRACTICE_LEVELS.length}</span>`,
  };
  return `<nav role="tablist" class="attack-tabs" aria-label="Attack modes">${tabs
    .map((key) => {
      const active = attackTab(page) === key;
      return button(
        `campaign-view:${key}`,
        `<img class="attack-tab-icon" src="/${faces[key][+active]}" alt=""><span>${html(attackTitle[key])}${progress[key]}</span>`,
        'attack-tab',
        `id="attack-tab-${key}" role="tab" aria-label="${html(attackTitle[key])}" aria-selected="${active}" tabindex="${active ? 0 : -1}" aria-controls="attack-content"`,
      );
    })
    .join('')}</nav>`;
}

export function rewardAmounts(loot: CampaignResources) {
  return campaignResourceKeys(loot)
    .map((kind) => {
      const amount = n(campaignAmount(loot, kind));
      return `<span data-campaign-loot="${kind}" aria-label="${amount} ${html(GEM_TEXTS[kind])}">${amount}</span>`;
    })
    .join('');
}

export const campaignStars = (score: number) =>
  `<div class="campaign-stars" role="img" aria-label="${starCountLabel(score)}">${[0, 1, 2].map((i) => `<i class="campaign-star ${i < score ? 'earned' : 'empty'}" aria-hidden="true"></i>`).join('')}</div>`;

// The compact strip previews the supplied lineup. Scout shows every unit,
// level, hero and siege passenger, including those beyond the preview.
function practiceRoster(level: PracticeLevel) {
  const cards = level.lineup;
  const shown = cards.length > 5 ? 4 : 5;
  const icons = cards.slice(0, shown).map((unit) => {
    const [name, src, count] = 'troop' in unit
      ? [TROOPS[unit.troop].name, rosterIcon(unit.troop)!, level.army[unit.troop]]
      : 'spell' in unit
        ? [SPELLS[unit.spell].name, rosterIcon(unit.spell)!, level.spells[unit.spell]]
        : [HERO_SOURCE[unit.hero], heroRosterIcon(unit.hero), 1];
    return `<span><img loading="lazy" decoding="async" alt="${html(name)}" src="${src}"><b>${count}×</b></span>`;
  });
  return icons.join('') + (cards.length > shown ? `<b>+${cards.length - shown}</b>` : '');
}

function lessonCard(row: CampaignStageView, level: PracticeLevel) {
  const { index, gate, score, loot } = row;
  const name = html(level.name);
  const preview = button(
    `campaign-scout:${index}`,
    practiceRoster(level),
    'lesson-army',
    `aria-label="Scout ${name}" aria-description="Inspect the provided army and village."`,
  );
  const guided = level.steps.length && !score;
  const help =
    gate.reason || (guided ? 'Starts with the deployment guide.' : 'Uses the provided army.');
  const start = button(
    `attack:${index}`,
    gate.open ? html(labels.ATTACK_BUTTON) : '',
    'lesson-attack',
    `${gate.open ? '' : 'disabled'} aria-label="${gate.open ? 'Attack' : 'Locked'} · ${name}" aria-description="${html(help)}"`,
  );
  return `<article id="campaign-stage-${index}" class="lesson-card" data-stage="${level.stage}" data-campaign-state="${row.state}">
    <h3>${name}</h3>${campaignStars(score)}
    <div class="lesson-loot">${rewardAmounts(loot)}</div>
    <small>${html(gate.reason || (guided ? 'Guided attack' : 'Army provided'))}</small>
    ${preview}${start}
  </article>`;
}

export function practiceLessons(model: GameModel, cleared: number) {
  let group = 0;
  const cards = PRACTICE_LEVELS.map((level) => {
    const heading =
      group !== level.townHall
        ? `<h2>${html(labels.TOWNHALL_LEVEL.replace('<level>', String(level.townHall)))}</h2>`
        : '';
    group = level.townHall;
    return heading + lessonCard(campaignStageView(model, level.stage - 1, false), level);
  });
  const description = model.townhallLevel < PRACTICE_TOWN_HALL
    ? labels.PRACTICE_MODE_UNLOCKS_LATER
    : labels.TRAINING_LEVELS_DESCRIPTION;
  return `<div class="lesson-summary"><h2>${html(labels.TRAINING_LEVELS)}</h2>
    <span>${html(labels.CLEARED_LEVELS)} <b>${cleared} / ${PRACTICE_LEVELS.length}</b><img alt="" src="/${assets.check.path}"></span>
    </div>
    <div class="modal-body campaign-list practice-lessons">${cards.join('')}</div>
    <p class="lesson-description">${html(description)}</p>`;
}
