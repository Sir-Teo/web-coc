import data from '../../reference/hud/journey-19.json';
import type { GameModel } from '../game/model';
import { ORES, ORE_KEYS } from '../game/equipment';
import { JOURNEY_TIERS, journeyMagicItem, questTarget } from '../game/heroes-journey';
import { HERO_SOURCE } from '../game/native-hero-data';
import { MAGIC_ITEMS } from '../game/magic-items';
import { oreImage, heroPortrait, nativeItemImage } from './equipment-art';
import { button, html, n } from './menu-controls';
import type { journeyView } from './journey-view';

type View = ReturnType<typeof journeyView>;
type Row = View['rows'][number];
const art = '/assets/hud-native/v19/journey-';
const labels = data.labels;
const { claimedAlpha, prizeAlpha } = data.platform;

function marker(name: 'lock' | 'check') {
  const { x, y, width } = data.platform[name];
  return `<img src="${art}${name}.png" style="left:${x}%;top:${y}%;width:${width}%" alt="">`;
}

function prize(row: Row) {
  const reward = row.tier.reward;
  switch (reward.type) {
    case 'elixir':
    case 'dark':
      return `<img src="/assets/hud-native/v19/upgrade-${reward.type === 'dark' ? 'dark_elixir' : 'elixir'}.png" alt="">`;
    case 'ore':
      return oreImage(reward.ore);
    case 'item': {
      const item = MAGIC_ITEMS[journeyMagicItem(reward.item)!];
      return item.icon ? `<img src="/${item.icon.path}" alt="">` : '';
    }
    case 'skin':
      return `<img src="${heroPortrait(reward.hero)}" alt="">`;
    case 'equipment':
      return `<img src="${art}epic.png" alt="">`;
    case 'quest': {
      const target = questTarget(row.index);
      const portrait = target?.item
        ? nativeItemImage(target.item)
        : target
          ? `<img src="${heroPortrait(target.hero)}" alt="">`
          : '';
      return `<img src="${art}ore.png" alt=""><span>${portrait}</span>`;
    }
  }
}

function tierTile(row: Row, points: number) {
  const { tier, index, title, state, chest } = row;
  const quest = tier.reward.type === 'quest';
  const frame = quest
    ? 'quest'
    : ['equipment', 'skin'].includes(tier.reward.type)
      ? 'skin'
      : 'resource';
  const badge = !row.reached
    ? 'lock'
    : row.taken && !chest && state !== 'quest-active' && state !== 'quest-ended'
      ? 'check'
      : '';
  const status = {
    claimed: 'Claimed',
    'quest-completed': 'Quest complete',
    'quest-active': 'In progress',
    'quest-ended': 'Quest ended',
    'quest-blocked': 'Finish the active quest first',
    locked: `${n(tier.level - points)} more hero level${tier.level - points === 1 ? '' : 's'}`,
    blacksmith: labels.HERO_PROGRESSION_BLACKSMITH_REQUIRED,
    claimable: '',
  }[state];
  const verb = chest ? 'Collect chests' : quest ? 'Start' : 'Claim';
  const action =
    state === 'claimable' || chest?.smith
      ? button(
          `journey-${chest ? 'collect' : 'claim'}:${index}`,
          verb,
          'game-btn green',
          `aria-label="${verb} level ${tier.level}: ${html(title)}"`,
        )
      : `<span>${chest ? labels.HERO_PROGRESSION_BLACKSMITH_REQUIRED : status}</span>`;
  const note = chest
    ? ORE_KEYS.map((k) => `${n(chest.kept[k] + chest.lost[k])} ${ORES[k].name}`).join(' · ')
    : row.preview?.note;
  return `<li class="journey-tier${row.reached ? ' reached' : ''}" id="journey-tier-${index}" data-journey-tier-state="${state}" tabindex="-1">
    <div class="journey-level"><b>${n(tier.level)}</b></div>
    <div class="journey-platform" data-frame="${frame}" data-marker="${badge}"><div class="journey-prize">${prize(row)}</div>
      ${badge ? marker(badge) : ''}
    </div>
    <div class="journey-caption"><strong>${html(title)}</strong>
    ${note ? `<small ${row.preview ? `data-journey-preview="${index}"` : ''}>${html(note)}</small>` : ''}</div>
    <div class="journey-action">${action}</div>
  </li>`;
}

export function journeyTrack(view: View, selected: number, quest: string, inventory: string) {
  const pending = view.rows.filter((r) => r.chest?.smith).length;
  const count = view.claimable.length + pending;
  const options = view.rows
    .map(
      (r) =>
        `<option value="${r.index}" ${selected === r.index ? 'selected' : ''}>Level ${r.tier.level} · ${html(r.title)}${r.chest ? ' · Chests' : ''}</option>`,
    )
    .join('');
  const arrow = (dir: string, label: string) =>
    button(
      `journey-scroll:${dir}`,
      `<img src="${art}${dir}.png" alt="">`,
      'journey-arrow',
      `aria-label="${label} rewards"`,
    );
  return `<div class="modal-body journey-body">
    <section class="journey-gallery" style="--taken:${claimedAlpha};--prize:${prizeAlpha}" aria-label="Hero’s Journey rewards">
      <div class="journey-stage">
        ${arrow('previous', 'Previous')}
        <ol class="journey-track" aria-label="Hero’s Journey milestones">${view.rows.map((row) => tierTile(row, view.points)).join('')}</ol>
        ${arrow('next', 'More')}
      </div>
      <footer class="journey-progress">
        <b>${n(view.points)}</b>
        <div class="journey-meter"><span>${labels.HERO_REWARDS_INFO}</span>
          <div role="progressbar" aria-label="Total Hero Journey levels" aria-valuemin="0" aria-valuemax="${view.last}" aria-valuenow="${Math.min(view.points, view.last)}"><i style="width:${Math.min((view.points / view.last) * 100, 100)}%"></i></div>
        </div>
        ${view.active ? button('journey-active', 'Quest', 'game-btn blue') : button('journey-details', 'Details', 'game-btn blue')}
        ${button('journey-ready', `${pending ? 'Chests' : 'Ready'} (${count})`, 'game-btn green', count ? '' : 'disabled')}
        ${button('journey-next', 'Next', 'game-btn stone', `aria-label="Next milestone" ${view.next < 0 ? 'disabled' : ''}`)}
      </footer>
    </section>
    <div class="journey-details">
      <div class="journey-jump"><select id="journey-jump" aria-label="Jump to reward tier"><option value="-1">Overview</option>${options}</select>${button('journey-jump', 'View', 'game-btn stone', 'aria-label="View selected reward tier"')}</div>
      ${quest}
      <section class="journey-overview">
        <h2 id="journey-overview-heading" tabindex="-1">Journey overview</h2>
        <p>${n(view.reached)} / ${view.rows.length} milestones reached · ${n(view.claimed)} claimed or started</p>
        <p>Only permanent hero levels count toward progress.</p>
        <div class="journey-heroes">${view.heroes.map((h) => `<div><img src="${heroPortrait(h.kind)}" alt=""><span>${html(HERO_SOURCE[h.kind])}<b>${h.level ? `Level ${h.level}` : 'Not recruited'}</b></span></div>`).join('')}</div>
      </section>
      ${inventory}
      <p class="journey-note">Battle and Ladder matches count for multiplayer stars. Expired quests cannot be restarted in this village.</p>
    </div>
  </div>`;
}

export function scrollJourney(root: HTMLElement, forward: boolean) {
  const track = root.querySelector<HTMLElement>('.journey-track');
  if (!track) return;
  track.scrollBy({ left: (forward ? 1 : -1) * track.clientWidth });
}

export function dismissJourneyReview(root: HTMLElement) {
  const review = root.querySelector<HTMLElement>('.journey-warning');
  if (!review) return;
  review.remove();
  root.querySelector<HTMLElement>(`#journey-tier-${review.dataset.tier} button`)?.focus();
}

export function requestJourneyReward(
  root: HTMLElement,
  model: GameModel,
  index: number,
  verb: string,
) {
  const receipt = model.journeyOreReceipt(index);
  const review = root.querySelector<HTMLElement>('.journey-warning');
  const confirm = verb === 'journey-confirm-loss';
  if (confirm) {
    if (!review) return false;
    const unchanged = review.dataset.signature === JSON.stringify(receipt);
    dismissJourneyReview(root);
    if (!unchanged) return false;
  } else if (review || (verb === 'journey-collect') !== !!receipt?.pending) return false;
  if (receipt && !receipt.smith) return false;
  if (receipt?.overflow && !confirm) {
    const body = root.querySelector<HTMLElement>('.journey-body');
    if (!body) return false;
    const equipment = JOURNEY_TIERS[index].reward.type === 'equipment';
    const rows = ORE_KEYS.filter((k) => receipt.kept[k] + receipt.lost[k])
      .map(
        (k) =>
          `<li>${oreImage(k)} ${ORES[k].name}<strong>Keep ${n(receipt.kept[k])}</strong><strong>Lose ${n(receipt.lost[k])}</strong></li>`,
      )
      .join('');
    body.insertAdjacentHTML(
      'afterbegin',
      `<section class="journey-warning" role="alertdialog" aria-labelledby="journey-warning-title" aria-describedby="journey-loss" data-tier="${index}">
      <h2 id="journey-warning-title">${equipment ? labels.HERO_PROGRESSION_EQUIPMENT_OWNED_TITLE : labels.HERO_PROGRESSION_ORE_OVERFLOW_TITLE}</h2>
      <p>${equipment ? labels.HERO_PROGRESSION_EQUIPMENT_OWNED_OVER_CAP : labels.HERO_PROGRESSION_ORE_OVERFLOW_BODY}</p>
      <ul id="journey-loss">${rows}</ul>
      <div>${button('journey-keep', 'Keep reward', 'game-btn blue')}${button(`journey-confirm-loss:${index}`, 'Claim anyway', 'game-btn green')}</div>
    </section>`,
    );
    const warning = body.querySelector<HTMLElement>('.journey-warning')!;
    warning.dataset.signature = JSON.stringify(receipt);
    body.scrollTop = 0;
    warning.querySelector('button')!.focus();
    return false;
  }
  return receipt?.pending ? model.collectJourneyChests(index, confirm) : model.claimJourney(index);
}
