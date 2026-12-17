import hall from '../../reference/hud/hero-hall-19.json';
import { formatTime, type GameModel } from '../game/model';
import { HERO_KINDS, HERO_SOURCE, heroUnlockHall, type HeroKind } from '../game/native-hero-data';
import { resource } from './icons';
import { button, html, n, setText } from './menu-controls';
import { heroRosterIcon, petRosterIcon } from './roster-art';
import { heroHallUpgradeView } from './hero-hall';

const art = '/assets/hud-native/v19/hall-';
const labels = hall.labels;
type HeroView = ReturnType<typeof heroHallUpgradeView>;

function heroCard(m: GameModel, kind: HeroKind, view: HeroView, selected: boolean) {
  const name = html(HERO_SOURCE[kind]);
  const owned = m.heroUnlocked(kind) ? view : null;
  const level = owned ? `<b class="hall-level">${owned.hero.level}</b>` : '';
  const pet = owned && m.petProgress.assigned[kind];
  const status = selected
    ? `<img class="hall-selected" src="${art}attack.png" alt="In lineup">`
    : '';
  const portrait = button(
    `hero-jump:${kind}`,
    `<img class="hall-portrait" src="${heroRosterIcon(kind, m.wardenMode)}" alt="">
     <img class="hall-banner" src="${art}${kind}.png" alt="">
     <span class="hall-name">${name}</span>${level}${status}
     ${pet ? `<img class="hall-pet" src="${petRosterIcon(pet)}" alt="">` : ''}
     <img class="hall-info" src="${art}info.png" alt="">`,
    'hall-face',
    `aria-label="View ${name}${owned ? ', level ' + owned.hero.level : ', locked'}${selected ? ', in lineup' : ''}"`,
  );
  let action: string;
  if (!owned) {
    action = `<span class="hall-locked">${m.heroUnlocked(kind) ? 'Joining…' : 'Hero Hall ' + heroUnlockHall(kind)}</span>`;
  } else if (owned.hero.upgradeEnd) {
    action = `<div class="hall-job">
      ${button(`hall-cancel:${kind}`, '', 'hall-cancel', `aria-label="Review cancellation for ${name}"`)}
      ${button(
        `hall-review:${kind}`,
        `<small data-hall-left>${formatTime((owned.hero.upgradeEnd - m.clock) / 1000)}</small>
        <span data-hero-gems="${kind}">${owned.finishCost}</span>`,
        'hall-finish',
        `aria-label="Review finish for ${name}"`,
      )}
    </div>`;
  } else if (owned.capped || !owned.quote) {
    action = `<span class="hall-cap">${owned.missingGates.at(-1) ?? 'Max level'}</span>`;
  } else {
    const { quote } = owned;
    action = button(
      `hall-review:${kind}`,
      `<small>Upgrade</small><span>${n(quote.cost)} ${resource(quote.resource)}</span>`,
      'hall-price',
      `aria-label="Review ${name} level ${quote.level}, ${n(quote.cost)} ${owned.currency}"`,
    );
  }
  return `<div class="hall-tile${owned?.missing ? ' hall-short' : ''}" data-hall-tile="${kind}" data-owned="${!!owned}">${portrait}${action}</div>`;
}

export function heroGallery(m: GameModel, lineup: HeroKind[], views: Map<HeroKind, HeroView>) {
  const shortcut = (action: string, image: string, label: string, extra = '') =>
    button(
      action,
      `<img src="${art}${image}.png" alt="">`,
      'hall-shortcut',
      `aria-label="${html(label)}" title="${html(label)}" ${extra}`,
    );
  const controls = !m.journeyOpen
    ? `<p>${labels.HERO_TAVERN_LATER_TH_UNLOCKS}</p>`
    : `<div class="hall-shortcuts">
       ${shortcut('army', 'attack', labels.HERO_TAVERN_POP_UP_ATTACK_BUTTON)}
       ${shortcut('hall-defence', 'defence', labels.HERO_TAVERN_POP_UP_DEFENCE_TITLE, 'aria-controls="hall-defence" aria-expanded="false"')}
       ${shortcut('blacksmith', 'smith', labels.HERO_TAVERN_POP_UP_BLACKSMITH_BUTTON)}
       ${shortcut('pets', 'pets', labels.HERO_TAVERN_POP_UP_PET_SHOP_BUTTON)}
       </div>
       <aside id="hall-defence" tabindex="-1" hidden>
         <b>${labels.HERO_TAVERN_POP_UP_DEFENCE_TITLE}</b>
         <p>In Practice battles, defending heroes guard their assigned banners. Your attack lineup is separate.</p>
       </aside>`;
  const wallet = (['elixir', 'dark'] as const)
    .map((key) => `<div>${resource(key)}<b data-resource="${key}">${n(m.state[key])}</b></div>`)
    .join('');
  return `<section class="hall-gallery">
    ${button('hall-scroll:left', '', 'hall-arrow hall-left', 'aria-label="Previous heroes"')}
    <div class="hall-track" role="group" aria-label="Heroes">
      ${HERO_KINDS.map((k) => heroCard(m, k, views.get(k) ?? null, lineup.includes(k))).join('')}
    </div>
    ${button('hall-scroll:right', '', 'hall-arrow', 'aria-label="Next heroes"')}
    <div class="hall-dock"><div class="hall-wallet">${wallet}</div>
      ${controls}

    </div>
  </section>`;
}

export function patchHeroTile(
  root: HTMLElement,
  m: GameModel,
  kind: HeroKind,
  view: NonNullable<HeroView>,
) {
  const tile = root.querySelector<HTMLElement>(`[data-hall-tile="${kind}"]`);
  if (!tile) return;
  tile.classList.toggle('hall-short', !!view.missing);
  if (view.hero.upgradeEnd)
    setText(
      tile.querySelector('[data-hall-left]'),
      formatTime((view.hero.upgradeEnd - m.clock) / 1000),
    );
}

export function toggleHallDefence(root: HTMLElement) {
  const note = root.querySelector<HTMLElement>('#hall-defence');
  const launcher = root.querySelector<HTMLElement>('[aria-controls="hall-defence"]');
  if (!note || !launcher) return;
  note.hidden = !note.hidden;
  launcher.setAttribute('aria-expanded', String(!note.hidden));
  (note.hidden ? launcher : note).focus({ preventScroll: true });
}

export function returnToHeroTile(root: HTMLElement, kind: HeroKind) {
  const target = root.querySelector<HTMLElement>(`[data-hall-tile="${kind}"] .hall-face`);
  target?.scrollIntoView({ inline: 'center', block: 'nearest' });
  root.querySelector('.hero-hall-body')?.scrollTo(0, 0);
  target?.focus({ preventScroll: true });
}

export function hallTabs(active: 'heroes' | 'journey') {
  const heroes = active === 'heroes';
  return `<nav class="hall-tabs" aria-label="Hero Hall">
    ${button(heroes ? 'hall-home' : 'heroes', labels.HERO_HALL_TAB_HEROES, '', heroes ? 'aria-current="page"' : 'aria-label="Open Hero Hall"')}
    ${button(heroes ? 'journey' : 'journey-overview', labels.HERO_HALL_TAB_REWARDS, '', heroes ? '' : 'aria-current="page"')}
  </nav>`;
}

export function scrollHeroes(root: HTMLElement, right: boolean) {
  const track = root.querySelector<HTMLElement>('.hall-track');
  if (!track) return;
  const box = track.getBoundingClientRect();
  const heroes = Array.from(track.querySelectorAll<HTMLElement>('.hall-face'));
  const ordered = right ? heroes : heroes.reverse();
  const next = ordered.find((el) =>
    right
      ? el.getBoundingClientRect().right > box.right + 1
      : el.getBoundingClientRect().left < box.left - 1,
  );
  const target = next ?? ordered[0];
  target?.scrollIntoView({ inline: right ? 'start' : 'end', block: 'nearest' });
  target?.focus({ preventScroll: true });
}
