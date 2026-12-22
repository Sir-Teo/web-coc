import { largePortrait } from './large-portrait';
import flags from '../../reference/hud/hero-banners-19.json';
import { bannerKey, bannerRadius } from '../game/decorations';
import hall from '../../reference/hud/hero-hall-19.json';
import { formatTime, type GameModel } from '../game/model';
import { HERO_KINDS, HERO_SOURCE, heroUnlockHall, type HeroKind } from '../game/native-hero-data';
import { resource } from './icons';
import { button, html, n, setText } from './menu-controls';
import { heroRosterIcon, petRosterIcon } from './roster-art';
import { heroHallUpgradeView } from './hero-hall';

const art = '/assets/hud-native/v19/hall-';
const labels = hall.labels;

// Card bounds use an off-center origin. Register both states of clip 419 and the
// cropped wood against that origin, independently of the minimum touch area.
const [left, top, right, bottom] = hall.slots.card.bounds.bounds;
const width = right - left;
const height = bottom - top;
const xPercent = (x: number) => (100 * (x - left)) / width;
const yPercent = (y: number) => (100 * (y - top)) / height;
const [woodWidth, woodHeight] = hall.assets.card.size;
const cardMetrics = [
  `--card-ratio:${width}/${height}`,
  `--wood-inset:${yPercent(-woodHeight / 2)}% ${100 - xPercent(woodWidth / 2)}% ` +
    `${100 - yPercent(woodHeight / 2)}% ${xPercent(-woodWidth / 2)}%`,
  `--info-inset:${yPercent(flags.infoButton.y)}% auto auto ${xPercent(flags.infoButton.x)}%`,
  `--info-width:${(100 * hall.assets.info.size[0] * flags.infoButton.scale) / width}%`,
  `--role-size:${(100 * flags.assets.defend.size[0]) / width}cqi`,
  ...Object.entries(flags.buttons).map(([key, anchor]) =>
    `--${key}:${yPercent(anchor.y)}% auto auto ${xPercent(anchor.x)}%`),
].join(';');
type HeroView = ReturnType<typeof heroHallUpgradeView>;

function badge(m: GameModel, kind: HeroKind, view: NonNullable<HeroView>) {
  const level = m.battleHeroLevel(kind);
  const state = level > view.hero.level ? 'boost' : view.state === 'maximum' ? 'max' : 'level';
  return `<b class="hall-level" data-level-state="${state}">${level}</b>`;
}

function heroCard(m: GameModel, kind: HeroKind, view: HeroView, selected: boolean, canSwap: boolean) {
  const name = html(HERO_SOURCE[kind]);
  const owned = m.heroUnlocked(kind) ? view : null;
  const level = owned ? badge(m, kind, owned) : '';
  const pet = owned && m.petProgress.assigned[kind];
  const status = owned && (selected || canSwap)
    ? button(`hall-swap:${kind}`, '', 'hall-attacking',
        `aria-label="Change attack lineup for ${name}" aria-pressed="${selected}"${canSwap ? ' aria-controls="hall-swap"' : ' disabled'}`)
    : '';
  const posted = m.heroBanners.some(d => d.kind === bannerKey(kind));
  const defense = owned && m.bannerSlots
    ? button(`banner-pick:${kind}`, '', 'hall-defending',
        `aria-label="${posted ? 'Move' : 'Assign'} Hero Banner for ${name}" aria-pressed="${posted}"`)
    : '';
  const portrait = button(
    `hero-jump:${kind}`,
    `<img class="hall-portrait" src="${largePortrait(heroRosterIcon(kind, m.wardenMode))}" alt="">
     <img class="hall-banner" src="${art}${kind}.png" alt="">
     <span class="hall-name">${name}</span>${level}
     ${pet ? `<img class="hall-pet" src="${petRosterIcon(pet)}" alt="">` : ''}`,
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
        `<small data-hall-left>${formatTime((owned.finishAt - m.clock) / 1000)}</small>
        <span data-hero-gems="${kind}">${owned.finishCost}</span>`,
        'hall-finish',
        `aria-label="Review finish for ${name}"`,
      )}
    </div>`;
  } else if (owned.capped || !owned.quote) {
    action = `<span class="hall-cap${owned.state === 'maximum' ? ' hall-max' : ' hall-locked'}">${owned.missingGates.at(-1) ?? 'Max level'}</span>`;
  } else {
    const { quote } = owned;
    action = button(
      `hall-review:${kind}`,
      `<small>Upgrade</small><span>${n(quote.cost)} ${resource(quote.resource)}</span>`,
      'hall-price',
      `aria-label="Review ${name} level ${quote.level}, ${n(quote.cost)} ${owned.currency}"`,
    );
  }
  return `<div class="hall-tile${owned?.missing ? ' hall-short' : ''}" data-hall-tile="${kind}" data-owned="${!!owned}">${portrait}<img class="hall-info" src="${art}info.png" alt="">${defense}${status}${action}</div>`;
}

export function heroGallery(m: GameModel, lineup: HeroKind[], views: Map<HeroKind, HeroView>) {
  const canSwap = HERO_KINDS.some((kind) => m.heroProgress(kind) && !lineup.includes(kind));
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
       <aside id="hall-defence" aria-label="${labels.HERO_TAVERN_POP_UP_DEFENCE_TITLE}" tabindex="-1" hidden></aside>`;
  const wallet = (['elixir', 'dark'] as const)
    .map((key) => `<div>${resource(key)}<b data-resource="${key}">${n(m.state[key])}</b></div>`)
    .join('');
  return `<section class="hall-gallery" style="${cardMetrics}">
    ${button('hall-scroll:left', '', 'hall-arrow hall-left', 'aria-label="Previous heroes"')}
    <div class="hall-track" role="group" aria-label="Heroes">
      ${HERO_KINDS.map((k) => heroCard(m, k, views.get(k) ?? null, lineup.includes(k), canSwap)).join('')}
    </div>
    ${button('hall-scroll:right', '', 'hall-arrow', 'aria-label="Next heroes"')}
    <div id="hall-swap" popover="auto" role="group"></div>
    <div class="hall-dock"><div class="hall-wallet">${wallet}</div>
      ${controls}

    </div>
  </section>`;
}

// Build just the open chooser. Card order always follows the current attack slots.
export function showHeroSwap(root: HTMLElement, m: GameModel, kind: HeroKind) {
  const popup = root.querySelector<HTMLElement>('#hall-swap');
  const trigger = root.querySelector<HTMLButtonElement>(`[data-action="hall-swap:${kind}"]`);
  if (!popup || !trigger || trigger.disabled || !m.heroProgress(kind)) return;
  const lineup = m.heroLineup;
  const selected = lineup.includes(kind);
  const choices = selected
    ? HERO_KINDS.filter((k) => m.heroProgress(k) && !lineup.includes(k))
    : lineup;
  if (!choices.length) return;
  popup.setAttribute('aria-label', `Swap ${HERO_SOURCE[kind]} with`);
  popup.innerHTML = choices.map((other) => {
    const incoming = selected ? other : kind;
    const outgoing = selected ? kind : other;
    const view = heroHallUpgradeView(m, other)!;
    const title = `Replace ${HERO_SOURCE[outgoing]} with ${HERO_SOURCE[incoming]}`;
    const busy = view.hero.upgradeEnd;
    return button(`hall-pick:${incoming}`,
      `<img src="${heroRosterIcon(other, m.wardenMode)}" alt="">${badge(m, other, view)}
       ${busy ? `<img class="hall-busy" src="${art}busy.png" alt="">` : ''}`,
      'hall-choice', `data-outgoing="${outgoing}" aria-label="${title}${busy ? ', upgrading' : ''}" title="${title}"`);
  }).join('');
  popup.showPopover();
  const box = trigger.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const left = Math.max(8, Math.min(innerWidth - popup.offsetWidth - 8, x - popup.offsetWidth / 2));
  popup.style.left = `${left}px`;
  popup.style.setProperty('--tip', `${x - left}px`);
  const below = box.top < popup.offsetHeight + 12;
  popup.classList.toggle('below', below);
  popup.style.top = `${below ? box.bottom + 6 : box.top - popup.offsetHeight - 6}px`;
  popup.querySelector('button')?.focus({ preventScroll: true });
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
      formatTime((view.finishAt - m.clock) / 1000),
    );
}

// A hero selected on a full roster needs a post. A selected post needs a new hero.
export function toggleHallDefence(root: HTMLElement, m: GameModel, choice?: HeroKind | number) {
  const note = root.querySelector<HTMLElement>('#hall-defence');
  const launcher = root.querySelector<HTMLElement>('[aria-controls="hall-defence"]');
  if (!note || !launcher) return;
  if (!note.hidden && choice === undefined) {
    note.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    launcher.focus({ preventScroll: true });
    return;
  }
  const posts = m.heroBanners;
  const incoming = typeof choice === 'string' ? choice : undefined;
  const replace = typeof choice === 'number' ? choice : undefined;
  const title = incoming ? `Choose a banner for ${HERO_SOURCE[incoming]}`
    : replace ? 'Assign a defending hero' : labels.HERO_TAVERN_POP_UP_DEFENCE_TITLE;
  const rows = HERO_KINDS.map(kind => {
    const hero = m.heroProgress(kind);
    if (!m.heroUnlocked(kind) || !hero) return '';
    const current = posts.find(d => d.kind === bannerKey(kind));
    if ((incoming && !current) || (replace && current)) return '';
    const target = incoming ?? kind;
    const id = incoming ? current?.id : replace;
    const action = incoming ? 'Replace' : id ? 'Assign' : current ? 'Move' : posts.length < m.bannerSlots ? 'Place' : 'Replace';
    const name = HERO_SOURCE[kind];
    const coverage = hero.upgradeEnd ? 'Upgrading · Off defense' : `Alert radius · ${bannerRadius(kind)} tiles`;
    return button(`banner-pick:${target}${id ? ',' + id : ''}`,
      `<img alt="" src="/${flags.assets[kind].path}"><span>${name}<small>${action}</small><small class="hall-coverage">${coverage}</small></span>`,
      'hall-post', `aria-label="${action} · ${name}" aria-description="${coverage}"`);
  }).join('');
  const status = incoming && m.heroProgress(incoming)?.upgradeEnd
    ? `${HERO_SOURCE[incoming]} will defend after the upgrade finishes.`
    : choice !== undefined ? '' : m.state.bannerDefense
    ? posts.length ? flags.labels.HERO_SLOT_DESCRIPTION : flags.labels.NO_HERO_FLAGS_PLACED
    : 'Practice uses your attack lineup until you place your first banner.';
  const empty = posts.length ? 'All available heroes are assigned.' : 'Unlock a hero to place a banner.';
  note.innerHTML = `<header><b>${title} · ${posts.length}/${m.bannerSlots}</b>
    ${button('hall-defence-close', '×', 'hall-post-close', 'aria-label="Close defending heroes"')}</header>
    ${status ? `<p>${html(status)}</p>` : ''}
    <div class="hall-posts">${rows || `<p>${empty}</p>`}</div>`;
  note.dataset.choice = String(choice ?? '');
  note.hidden = false;
  launcher.setAttribute('aria-expanded', 'true');
  note.scrollTop = 0;
  note.focus({ preventScroll: true });
}

// A live change to a quote or hero can rebuild the roster during a touch interaction.
export function rememberHeroGallery(root: HTMLElement, model: GameModel) {
  const scroll = root.querySelector('.hall-track')?.scrollLeft;
  const note = root.querySelector<HTMLElement>('#hall-defence:not([hidden])');
  const choice = note?.dataset.choice;
  const top = note?.scrollTop ?? 0;
  return () => {
    if (scroll) root.querySelector('.hall-track')?.scrollTo(scroll, 0);
    if (choice === undefined || !model.bannerSlots) return;
    const hero = HERO_KINDS.find(kind => kind === choice);
    const post = model.heroBanners.find(d => String(d.id) === choice);
    if (choice && !hero && !post) return;
    toggleHallDefence(root, model, hero ?? post?.id);
    root.querySelector('#hall-defence')?.scrollTo(0, top);
  };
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
