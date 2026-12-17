import { labels as info } from '../../reference/hud/snacks-19.json';
import type { GameModel } from '../game/model';
import { buildingPortrait } from './building-portrait-art';
import { resource } from './icons';
import { STAR_BONUS_TIERS, TOWN_HALL_BOOST_MULTIPLIER } from '../game/leagues';
import { labels } from '../../reference/hud/star-bonus-19.json';
import { button, html, n } from './menu-controls';

const art = '/assets/hud-native/v19/star-bonus-';

export const bonusOverviewButton = () =>
  button(
    'bonus-info',
    '',
    'bonus-overview-button',
    `aria-label="${html(info.STAR_BONUS_WINDOW_TITLE + ' rewards')}" title="${html(info.STAR_BONUS_WINDOW_TITLE + ' rewards')}"`,
  );

function slot(kind: string, label: string, amount: number) {
  const icon = amount ? kind : 'locked';
  return `<div data-amount="${kind}">
    <img src="${art}${icon}.png" alt="${label}" />
    ${amount ? n(amount) : '<span aria-label="Locked">–</span>'}
  </div>`;
}

export function starBonusOverview(current: number) {
  // These are the base rewards. Temporary boosts only change the actual payout.
  const tiers = STAR_BONUS_TIERS.map((reward, index) => {
    const level = index + 1;
    return `<article data-bonus-level="${level}" ${current === level ? 'aria-current="true"' : ''}>
      <img class="bonus-townhall" src="${buildingPortrait('townhall', level)}" alt="" loading="lazy">
      <h2>Town Hall ${level}</h2>
      <h3>${html(labels.TITLE_CATEGORY_RESOURCES)}</h3>
      <div class="bonus-amounts">
        ${slot('pair', 'Gold and Elixir each', reward.gold)}
        ${slot('dark', 'Dark Elixir', reward.dark)}
      </div>
      <h3>${html(labels.TITLE_CATEGORY_ORES)}</h3>
      <div class="bonus-ores">
        ${slot('shiny', 'Shiny Ore', reward.shiny)}
        ${slot('glowy', 'Glowy Ore', reward.glowy)}
        ${slot('starry', 'Starry Ore', reward.starry)}
      </div>
    </article>`;
  }).join('');
  return `<div class="modal-body bonus-track" tabindex="0" role="region" aria-label="Base Star Bonus rewards by Town Hall">${tiers}</div>`;
}

export function showCurrentBonus(root: HTMLElement) {
  const current = root.querySelector<HTMLElement>('.bonus-track [aria-current]');
  current?.scrollIntoView({ inline: 'center', block: 'nearest' });
}

// Both frames of starbonus_info_popup_05 include the stars and pack art.
// Keep amounts and the overview link interactive over their exported slots.
export function starBonusInfo(m: GameModel) {
  const reward = m.starBonusPayout;
  const resources = (['gold', 'elixir', 'dark'] as const).filter((k) => reward[k]);
  const ores = (['shiny', 'glowy', 'starry'] as const).filter((k) => reward[k]);
  const multiplier = m.starBonusBoosted ? ` · ×${TOWN_HALL_BOOST_MULTIPLIER}` : '';
  return `<div class="modal-body bonus-info" data-ores="${!!ores.length}" data-tier="${m.townhallLevel}" data-boost="${m.starBonusBoosted}">
    <strong>Town Hall ${m.townhallLevel}${multiplier}</strong>
    <span data-snack-pack="pack-2">${html(info.ALLIANCE_WAR_STAT_NUM_2STARS)}${m.starBonus.smallClaimed ? ' ✓' : ''}</span>
    <span data-snack-pack="pack-5">${html(info.STARBONUS_INFO_TITLE_FIVE_STARS)}</span>
    <p>${html(info.STARBONUS_WINDOW_TREASURY)}</p>
    <div class="bonus-resources">${resources.map((k) => `<b data-payout="${k}">${resource(k)}${n(reward[k])}</b>`).join('')}</div>
    ${
      ores.length
        ? `<p class="bonus-delivery">${html(info.STAR_BONUS_DESCRIPTION_BLACKSMITH)}</p>
    <div class="bonus-metals">${ores.map((k) => `<b data-payout="${k}"><img alt="${k} ore" src="${art}${k}.png">${n(reward[k])}</b>`).join('')}</div>`
        : ''
    }
    ${button('bonus-tiers', html(labels.BUTTON_STARBONUS_TOWNHALL_INFO), 'bonus-tier-link')}
  </div>`;
}
