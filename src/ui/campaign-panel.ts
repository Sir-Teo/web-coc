import { NATIVE_CAMPAIGN } from '../game/native-campaign';
import type { GameModel } from '../game/model';
import { PRACTICE_TEXTS, type PracticeLevel } from '../game/practice-mode';
import {
  CAMPAIGN_RANGES,
  CAMPAIGN_FILTERS,
  campaignView,
  campaignStageView,
  type CampaignFilter,
  type CampaignStageView,
} from './campaign-view';
import {
  attackNavigation,
  campaignStars,
  rewardAmounts,
  practiceLessons,
  type AttackNavigation,
  type AttackPage,
} from './attack-menu';
import { attackFooter } from './attack-footer';
import { goblinAttack, goblinRoute, routeHeading, routeLoot } from './goblin-route';
import { icon } from './icons';
import { button, html, n } from './menu-controls';
import { campaignBiome } from './rea-helpers';
import { villageArt, villageIcon } from './village-controls';

// Tally complete contiguous regions before filtering. Practice stages resume
// after the fan-made villages, so a biome name by itself isn't a unique key.
function trailBanners(view: ReturnType<typeof campaignView>) {
  const visible = new Set(view.visible.map((row) => row.index));
  const banners = new Map<number, string>();
  let start = 0;
  while (start < view.total) {
    const region = campaignBiome(view.rows[start].stage.stage, view.rows[start].family);
    let end = start,
      first: number | undefined,
      score = 0;
    while (end < view.total) {
      const row = view.rows[end];
      if (campaignBiome(row.stage.stage, row.family).id !== region.id) break;
      if (visible.has(row.index)) first ??= row.index;
      score += row.score;
      end++;
    }
    const max = 3 * (end - start);
    if (first !== undefined)
      banners.set(
        first,
        `<h2 id="region-${start}" class="trail-biome-banner" data-biome="${region.id}" data-campaign-key="${score}">${html(region.name)}<b>★ ${score} / ${max}</b></h2>`,
      );
    start = end;
  }
  return banners;
}

/** A Practice level's army in a few words: "26 troops, 2 spells and a hero". */
const practiceArmyLine = (drill: PracticeLevel) => {
  const troops = Object.values(drill.army).reduce((a, b) => a + b, 0),
    spells = Object.values(drill.spells).reduce((a, b) => a + b, 0),
    heroes = drill.heroes.length;
  const parts = [
    `${troops} troops`,
    ...(spells ? [`${spells} spell${spells === 1 ? '' : 's'}`] : []),
    ...(heroes ? [heroes === 1 ? 'a hero' : `${heroes} heroes`] : []),
  ];
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
};
const sectionName = {
  goblin: 'Goblin map',
  challenge: PRACTICE_TEXTS.title,
  forged: 'Fan-made villages',
};
const sections = CAMPAIGN_RANGES.map(
  (group) =>
    `<optgroup label="${html(sectionName[group.family])} · ${NATIVE_CAMPAIGN[group.first].stage}–${NATIVE_CAMPAIGN[group.last].stage}">${NATIVE_CAMPAIGN.slice(
      group.first,
      group.last + 1,
    )
      .map(
        (stage, offset) =>
          `<option value="${group.first + offset}">${stage.stage} · ${html(stage.name)}</option>`,
      )
      .join('')}</optgroup>`,
).join('');

// The Attack control sits below an open pin. Leave enough room for its whole hit
// area when a short viewport cannot fit it below a centered pin.
export function centerRoutePin(route: HTMLElement, pin: HTMLElement) {
  const box = pin.getBoundingClientRect();
  const middle = (box.top + box.bottom) / 2;
  const attack = pin.querySelector<HTMLElement>('[data-action^="attack:"]:enabled');
  const below = attack?.getClientRects()[0]?.bottom ?? box.bottom;
  const center = Math.min(route.clientHeight / 2, route.clientHeight - (below - middle) - 2);
  route.scrollTop += middle - route.getBoundingClientRect().top - Math.max(box.height / 2, center);
}

export class CampaignPanel {
  private page: AttackPage = 'list';
  navigation?: AttackNavigation;
  private scroll: Partial<Record<AttackPage, number>> = {};
  get inPractice() {
    return this.page === 'practice';
  }
  get onMap() {
    return this.page === 'trail';
  }
  private selectedPin: number | null = null;
  private pinMarkup = '';
  // Only the selected village and reward strip change when tapping a map pin.
  selectPin(root: HTMLElement, model: GameModel, index: number | null, center = true) {
    const route = root.querySelector<HTMLElement>('.goblin-route');
    const footer = root.querySelector<HTMLElement>('.goblin-available');
    if (!route || !footer) return;
    const pin =
      index === null ? null : route.querySelector<HTMLElement>(`#campaign-stage-${index}`);
    const row =
      pin && index !== null && pin.dataset.campaignFamily === 'goblin'
        ? campaignStageView(model, index)
        : null;
    const previous = route.querySelector<HTMLElement>('[data-route-selected]');
    if (previous && previous !== pin) previous.removeAttribute('data-route-selected');
    if (!row?.gate.open || !pin) {
      previous?.removeAttribute('data-route-selected');
      this.selectedPin = null;
      footer.hidden = true;
      footer.replaceChildren();
      return;
    }
    this.selectedPin = index;
    if (previous !== pin) pin.dataset.routeSelected = '';
    if (footer.hidden) footer.hidden = false;
    const markup = routeLoot(row, model.townhallLevel);
    // The DOM serializes quoted village names differently. Compare the original
    // strings to preserve the focused Scout button during unrelated HUD updates.
    if (!footer.firstElementChild || this.pinMarkup !== markup) {
      const restore = previous === pin && footer.contains(document.activeElement);
      footer.innerHTML = markup;
      this.pinMarkup = markup;
      if (restore) footer.querySelector('button')?.focus({ preventScroll: true });
    }
    if (center) centerRoutePin(route, pin);
  }
  refreshPin(root: HTMLElement, model: GameModel) {
    if (this.selectedPin !== null) this.selectPin(root, model, this.selectedPin, false);
  }
  next: number | null = null;
  ladder?: ReturnType<typeof campaignView>['ladder'];
  /** Card markup by stage; rebuilt only when that stage's state changes. */
  private campaignCards = new Map<number, { key: string; markup: string }>();
  private campaignCardStatus(row: CampaignStageView) {
    if (row.state === 'pending') return 'Unavailable';
    if (row.state === 'locked') return 'Locked';
    if (row.state === 'complete') return 'Three stars earned';
    if (row.state === 'partial') return `${row.score} of 3 stars earned`;
    return row.needsArmy ? 'Open · army needed' : 'Open · not yet won';
  }
  private campaignRow(row: CampaignStageView) {
    const { stage: v, index: i, gate, score, drill, loot, needsArmy, state } = row;
    const frontier = this.next === i;
    const key = `${frontier}|${gate.reason}|${state}|${needsArmy}|${score}|${loot.gold}|${loot.elixir}|${loot.dark}`;
    const cached = this.campaignCards.get(i);
    if (cached?.key === key) return cached.markup;
    const label = gate.pending
      ? 'Coming soon'
      : !gate.open
        ? 'Locked'
        : needsArmy
          ? 'Scout'
          : goblinAttack;
    const description =
      gate.reason ||
      (drill
        ? 'The level provides its army.'
        : needsArmy
          ? 'Scout the village and prepare an army.'
          : 'Start this raid with your prepared army.');
    const info =
      gate.reason ||
      (drill
        ? `Army provided: ${practiceArmyLine(drill)}. Your own army stays home.`
        : score === 3
          ? ''
          : score
            ? 'Replay to earn the remaining stars.'
            : v.dependencies.length
              ? 'Win a star to open the next path.'
              : 'Your campaign begins here.');
    const lootNote = !row.hasLoot
      ? row.originallyHadLoot
        ? 'Loot depleted'
        : 'No loot reward'
      : score === 3
        ? 'Loot remains after the three-star clear.'
        : '';
    const kind = drill
      ? 'Provided-army Practice'
      : row.family === 'forged'
        ? 'Fan-made raid'
        : 'Single-player raid';
    const attack = button(
      `attack:${i}`,
      label,
      `game-btn ${gate.open ? 'orange' : 'stone'}`,
      `${gate.open ? '' : 'disabled'} aria-description="${html(description)}"`,
    );
    const markup = `<article class="campaign-card trail-node ${gate.open ? '' : 'locked'}" id="campaign-stage-${i}"
      ${goblinRoute.positions[i] ? `style="${goblinRoute.positions[i]}"` : ''}
      data-stage="${v.stage}" data-campaign-state="${state}" data-campaign-family="${row.family}" data-campaign-key="${html(key)}">
      <div class="campaign-number" aria-label="Stage ${v.stage}">${v.stage}</div>
      ${this.campaignMap(i)}
      <div class="campaign-info">
        ${frontier ? '<span class="trail-frontier-pill">NEXT FRONTIER</span>' : ''}
        <span class="campaign-kind${row.family === 'forged' ? ' campaign-fan-made' : ''}">${kind}</span>
        <h3>${html(v.name)}</h3>
        <small class="campaign-stage-status">${html(this.campaignCardStatus(row))}</small>
        ${info ? `<p>${html(info)}</p>` : ''}
        ${v.recommendedTownHall ? `<small class="campaign-recommendation">Suggested Town Hall: ${v.recommendedTownHall}</small>` : ''}
        <span class="campaign-loot-caption">Remaining loot</span>
        <div class="campaign-loot" aria-label="Remaining loot">
          ${rewardAmounts(loot)}
        </div>
        ${lootNote ? `<small class="campaign-depleted">${html(lootNote)}</small>` : ''}
      </div>
      <div class="campaign-action">
        ${campaignStars(score)}
        ${attack}
      </div>
    </article>`;
    this.campaignCards.set(i, { key, markup });
    return markup;
  }
  render(model: GameModel, filter: CampaignFilter) {
    this.navigation = attackNavigation(this.page, model);
    if (this.inPractice) {
      this.next = null;
      this.ladder = undefined;
      return practiceLessons(model, this.navigation.cleared);
    }
    const view = campaignView(model, filter, this.onMap);
    this.ladder = view.ladder;
    this.next = view.next;
    const filterNames: Record<CampaignFilter, string> = {
      all: 'All villages',
      open: 'Not yet won',
      stars: 'Missing stars (open)',
      done: 'Three stars',
    };
    const filterOptions = CAMPAIGN_FILTERS.map(
      (value) =>
        `<option value="${value}" ${value === filter ? 'selected' : ''}>${filterNames[value]} · ${view.counts[value]}</option>`,
    ).join('');
    const ladder = view.ladder.match,
      opponent = NATIVE_CAMPAIGN[view.ladder.index];
    const prepare = 'Prepare a deployable army first.';
    const actions = this.onMap
      ? []
      : [
          button(
            'practice',
            `${villageArt('catalog-native/town-hall/level-1.png')}<span>Test defense<small>Keep army</small></span>`,
            `game-btn ${view.armyReady ? 'blue' : 'stone'}`,
            `${view.armyReady ? '' : 'disabled'} aria-label="Practice your defense" aria-description="${view.armyReady ? 'Timed practice against your village without spending your army.' : prepare}"`,
          ),
          view.cargoReady
            ? button(
                'practice-cargo',
                `${villageArt('catalog-native/siege-workshop/level-1.png')}<span>Siege cargo</span>`,
                'game-btn blue',
                'aria-label="Practice siege cargo" aria-description="Configure the troops carried by a siege machine in practice."',
              )
            : '',
          button(
            'ladder',
            `${villageIcon('awards')}<span>Ladder<small>+${ladder.win} / −${ladder.loss}</small><small class="campaign-ladder-opponent">Local · ${n(ladder.opponent)} trophies</small></span>`,
            `game-btn ${view.armyReady ? 'orange' : 'stone'}`,
            `${view.armyReady ? '' : 'disabled'} aria-label="Ladder match: win up to ${ladder.win} trophies, lose ${ladder.loss}" aria-description="${view.armyReady ? html(`Local opponent ${opponent.name}, ${n(ladder.opponent)} trophies. Timed. Wins earn trophies and a resource bonus.`) : prepare}"`,
          ),
        ];
    const next =
      view.next === null
        ? `<p class="campaign-complete-note" data-campaign-next>${view.complete === view.total ? 'All villages have three stars.' : 'All open villages have three stars; other paths remain locked.'}</p>`
        : button(
            'campaign-continue',
            `<span>Continue · <span class="campaign-continue-name">${html(NATIVE_CAMPAIGN[view.next].name)}</span></span>`,
            'game-btn orange',
            `data-campaign-next aria-label="Continue · ${html(NATIVE_CAMPAIGN[view.next].name)}" title="${html(NATIVE_CAMPAIGN[view.next].name)}"`,
          );
    const empty =
      filter === 'done'
        ? 'No three-star villages yet.'
        : filter === 'open'
          ? 'No open villages without a star.'
          : filter === 'stars'
            ? 'No open villages missing stars.'
            : 'No villages to show.';
    const banners = this.onMap ? trailBanners(view) : undefined;
    const route = this.onMap && filter === 'all';
    if (!route) this.selectedPin = null;
    const rows = view.visible.map((row) => {
      const terrain = route ? goblinRoute.terrain.get(row.index) : undefined;
      return (banners?.get(row.index) ?? '') + (terrain ?? '') + this.campaignRow(row);
    });
    const summary = this.onMap ? routeHeading(this.navigation.stars) : `
      <div class="campaign-mode-actions">${actions.join('')}</div>
      <div class="campaign-counts">
        <span>${view.total} villages · ${view.familyCounts.forged} fan-made</span>
        <b>${n(view.stars)} / ${n(view.maxStars)} ${icon('Star', 15)}</b>
        <small>Showing ${view.visible.length} / ${view.total}</small>
      </div>`;
    return `<div class="campaign-summary">${summary}</div>
    <div class="campaign-nav">${next}
      <select id="campaign-filter" aria-label="Show villages">${filterOptions}</select>
      <select id="campaign-section" aria-label="Jump to"><option value="">Jump to village…</option>${sections}</select>
    </div>
    <p class="campaign-rules">Campaign villages: no time limit · no trophy changes · loot does not replenish</p>
    <div class="modal-body campaign-list${this.onMap ? ' campaign-trail-map' : ''}${route ? ' goblin-route' : ''}">${rows.join('') || `<div class="campaign-empty" id="campaign-empty" data-campaign-key="${filter}"><h2>${empty}</h2><p>Choose another filter or jump to a village above.</p></div>`}</div>
    <footer class="goblin-available" aria-live="polite" hidden></footer>
    ${this.onMap ? '' : attackFooter(view.armyReady)}`;
  }
  private campaignMap(index: number) {
    return `<button class="campaign-map-button" data-action="campaign-scout:${index}" aria-label="Scout ${html(NATIVE_CAMPAIGN[index].name)}"><img class="campaign-map" data-campaign-map="${index}" alt="${html(NATIVE_CAMPAIGN[index].name)} base layout" width="94" height="94" decoding="async" draggable="false"></button>`;
  }
  // Keep the same village in sight as region headings enter or leave the list.
  switchView(root: HTMLElement, mode: AttackPage, render: () => void) {
    const list = root.querySelector<HTMLElement>('.campaign-list');
    if (!list || mode === this.page) return;
    const focus = () =>
      root.querySelector<HTMLElement>(`#attack-tab-${mode}`)?.focus({ preventScroll: true });
    if (this.inPractice || mode === 'practice') {
      this.scroll[this.page] = list.scrollTop;
      this.page = mode;
      render();
      const destination = root.querySelector<HTMLElement>('.campaign-list');
      if (destination) {
        destination.scrollTop = this.scroll[mode] ?? 0;
        if (mode === 'trail' && !destination.scrollTop) {
          const first = destination.querySelector('.trail-node');
          if (first)
            destination.scrollTop =
              first.getBoundingClientRect().top -
              destination.getBoundingClientRect().top -
              destination.clientHeight / 2 +
              first.clientHeight / 2;
        }
      }
      focus();
      return;
    }
    const { top, bottom } = list.getBoundingClientRect();
    const cards = Array.from(list.querySelectorAll<HTMLElement>('.campaign-card'));
    // The winding route can have several villages across one row. A jump puts
    // its destination in the center, which may be a later village in DOM order.
    let anchor: HTMLElement | undefined;
    let distance = Infinity;
    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      if (rect.bottom <= top || rect.top >= bottom) continue;
      const delta = list.classList.contains('goblin-route')
        ? Math.abs(rect.top + rect.bottom - top - bottom)
        : Math.abs(rect.top - top);
      if (delta < distance) {
        anchor = card;
        distance = delta;
      }
    }
    if (!list.scrollTop) anchor = cards[0];
    this.page = mode;
    render();
    if (anchor?.isConnected) {
      const pin =
        list.classList.contains('goblin-route') && anchor.dataset.campaignFamily === 'goblin';
      if (pin) centerRoutePin(list, anchor);
      else list.scrollTop += anchor.getBoundingClientRect().top - list.getBoundingClientRect().top - 8;
    } else list.scrollTop = 0;
    focus();
  }
  /** Keep native campaign pickers mounted while their input events refresh the list. */
  patch(root: HTMLElement, markup: string) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    const nav = root.querySelector('.campaign-nav'),
      nextNav = template.content.querySelector('.campaign-nav');
    const filter = nav?.querySelector<HTMLSelectElement>('#campaign-filter'),
      nextFilter = nextNav?.querySelector<HTMLSelectElement>('#campaign-filter');
    const list = root.querySelector<HTMLElement>('.campaign-list'),
      nextList = template.content.querySelector<HTMLElement>('.campaign-list');
    const parts = ['.modal-header', '.campaign-summary', '.campaign-rules'].map((selector) => [
      root.querySelector(selector),
      template.content.querySelector(selector),
    ]);
    if (
      !nav ||
      !nextNav ||
      !filter ||
      !nextFilter ||
      !list ||
      !nextList ||
      parts.some(([old, next]) => !old || !next)
    )
      return false;
    for (const [old, next] of parts)
      if (old && next && old.outerHTML !== next.outerHTML) old.replaceWith(next);
    const footer = root.querySelector('.attack-footer');
    const nextFooter = template.content.querySelector('.attack-footer');
    if (!nextFooter) footer?.remove();
    else if (!footer) root.querySelector('#attack-content')!.append(nextFooter);
    else {
      // The bonus clock is patched in place. Keep both its button and focus alive.
      const army = footer.querySelector('.attack-army')!;
      const label = nextFooter.querySelector('.attack-army')!.getAttribute('aria-label')!;
      if (army.getAttribute('aria-label') !== label) army.setAttribute('aria-label', label);
    }
    const currentContinue = nav.querySelector('[data-campaign-next]'),
      nextContinue = nextNav.querySelector('[data-campaign-next]');
    if (currentContinue && nextContinue && currentContinue.outerHTML !== nextContinue.outerHTML)
      currentContinue.replaceWith(nextContinue);
    else if (!currentContinue && nextContinue) nav.prepend(nextContinue);
    else if (currentContinue && !nextContinue) currentContinue.remove();
    // Both native select elements stay mounted through filtering and section changes.
    for (const option of Array.from(filter.options)) {
      const next = Array.from(nextFilter.options).find((o) => o.value === option.value);
      if (next && next.textContent !== option.textContent) option.textContent = next.textContent;
    }
    if (filter.value !== nextFilter.value) filter.value = nextFilter.value;
    const content = root.querySelector('#attack-content');
    content?.setAttribute('aria-labelledby', `attack-tab-${this.page}`);
    list.className = nextList.className;
    if (!list.classList.contains('goblin-route')) {
      const footer = root.querySelector<HTMLElement>('.goblin-available');
      if (footer) {
        footer.hidden = true;
        footer.replaceChildren();
      }
    }
    // A mounted map image gains its src lazily. Comparing the whole list's HTML would
    // rebuild every card each time, so compare the stage's semantic key instead.
    const existing = new Map(Array.from(list.children).map((el) => [el.id, el as HTMLElement]));
    let cursor = list.firstElementChild;
    for (const next of Array.from(nextList.children) as HTMLElement[]) {
      const old = existing.get(next.id);
      existing.delete(next.id);
      const node = old && old.dataset.campaignKey === next.dataset.campaignKey ? old : next;
      if (old && node !== old) {
        const before = old.querySelector<HTMLImageElement>('img[data-campaign-map][src]');
        const after = node.querySelector<HTMLImageElement>('img[data-campaign-map]');
        if (before && after && before.dataset.campaignMap === after.dataset.campaignMap)
          after.src = before.src;
        if (old === cursor) cursor = old.nextElementSibling;
        old.remove();
      }
      if (node !== cursor) list.insertBefore(node, cursor);
      cursor = node.nextElementSibling;
    }
    for (const old of existing.values()) old.remove();
    return true;
  }
}
