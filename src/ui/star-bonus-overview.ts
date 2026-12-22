import { labels as info } from '../../reference/hud/snacks-19.json';
import type { GameModel } from '../game/model';
import { buildingPortrait } from './building-portrait-art';
import { largePortrait } from './large-portrait';
import { resource } from './icons';
import { STAR_BONUS_TIERS, TOWN_HALL_BOOST_MULTIPLIER } from '../game/leagues';
import { labels, starEdges } from '../../reference/hud/star-bonus-19.json';
import { button, html, n } from './menu-controls';

const art = '/assets/hud-native/v19/star-bonus-';

// The native empty and settled rows share a crop. Reveal only whole
// stars at the measured gaps, including when a previous cycle carries over.
export function bonusStars(shown: number, smallClaimed: boolean) {
  return `<div class="star-bonus-stars" style="--earned:${starEdges[shown]}%">
    <span data-bonus-pack="2"><img src="/assets/hud-native/v19/snack-pack-2.png" alt="">2 stars<b data-pack-earned ${smallClaimed ? '' : 'hidden'} aria-label="Received">✓</b></span>
    <i aria-hidden="true"></i>
    <span data-bonus-pack="5"><img src="/assets/hud-native/v19/snack-pack-5.png" alt="">5 stars</span>
  </div>`;
}

export function updateBonusStars(card: HTMLElement, shown: number, smallClaimed: boolean) {
  const progress = card.querySelector('[role="progressbar"]');
  if (progress && progress.getAttribute('aria-valuenow') !== String(shown)) {
    progress.setAttribute('aria-valuenow', String(shown));
    card
      .querySelector<HTMLElement>('.star-bonus-stars')
      ?.style.setProperty('--earned', starEdges[shown] + '%');
  }
  card.querySelector('[data-pack-earned]')?.toggleAttribute('hidden', !smallClaimed);
  const description = smallClaimed ? 'Two-star pack received' : 'Packs at two and five stars';
  if (progress && progress.getAttribute('aria-description') !== description)
    progress.setAttribute('aria-description', description);
}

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

let overview: { level: number; markup: string } | undefined;

export function starBonusOverview(current: number) {
  if (overview?.level === current) return overview.markup;
  // These are the base rewards. Temporary boosts only change the actual payout.
  const tiers = STAR_BONUS_TIERS.map((reward, index) => {
    const level = index + 1;
    return `<article tabindex="-1" data-bonus-level="${level}" ${current === level ? 'aria-current="true"' : ''}>
      <img class="bonus-townhall" src="${largePortrait(buildingPortrait('townhall', level)!)}" alt="" loading="lazy">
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
  const markup = `<div class="modal-body bonus-track" role="region" aria-label="Base Star Bonus rewards by Town Hall">${tiers}</div>`;
  overview = { level: current, markup };
  return markup;
}

export function showCurrentBonus(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('.bonus-track');
  if (!track) return;
  const cards = Array.from(track.querySelectorAll<HTMLElement>('article'));
  let active: HTMLElement | undefined;
  function visit(index: number) {
    const card = cards[Math.max(0, Math.min(cards.length - 1, index))];
    if (active) active.tabIndex = -1;
    active = card;
    card.tabIndex = 0;
    card.focus({ preventScroll: true });
    card.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  visit(cards.findIndex((card) => card.hasAttribute('aria-current')));
  // Native swipes can move the focused card completely off screen.
  const browse = (direction: number) => {
    const view = track.getBoundingClientRect();
    const focused = cards.indexOf(document.activeElement as HTMLElement);
    const box = cards[focused]?.getBoundingClientRect();
    if (box && box.left >= view.left - 1 && box.right <= view.right + 1) {
      visit(focused + direction);
      return;
    }
    const first = cards[0].getBoundingClientRect();
    const stride = cards[1].getBoundingClientRect().left - first.left;
    const center = (view.left + view.right - first.left - first.right) / 2;
    visit(Math.round(center / stride) + direction);
  };
  track.onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    switch (event.key) {
      case 'ArrowLeft':
        browse(-1);
        break;
      case 'ArrowRight':
        browse(1);
        break;
      case 'Home':
        visit(0);
        break;
      case 'End':
        visit(cards.length - 1);
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  };
  // Accumulate small trackpad deltas so snapping doesn't swallow each tick.
  let delta = 0;
  let last = 0;
  track.onwheel = (event) => {
    if (event.ctrlKey || event.shiftKey || event.deltaX || !event.deltaY) return;
    event.preventDefault();
    if (event.timeStamp - last > 200 || delta * event.deltaY < 0) delta = 0;
    last = event.timeStamp;
    delta += event.deltaY * (event.deltaMode === 1 ? 20 : event.deltaMode === 2 ? 100 : 1);
    if (Math.abs(delta) < 40) return;
    browse(Math.sign(delta));
    delta = 0;
  };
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
    <span data-snack-pack="pack-2">${html(info.ALLIANCE_WAR_STAT_NUM_2STARS)}<b data-pack-earned ${m.starBonus.smallClaimed ? '' : 'hidden'}> ✓</b></span>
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
