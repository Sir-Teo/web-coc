import { BUILDINGS } from '../game/data';
import type { Building, GameModel } from '../game/model';
import { button, html, n, setText } from './menu-controls';
import { icon } from './icons';
import { listPortrait } from './large-portrait';
import { ownedPortrait } from './building-portrait-art';
import {
  BUILDING_LIST_CATEGORIES,
  BUILDING_STATUS_FILTERS,
  buildingListTile,
  buildingListSearchText,
  buildingStatusGroup,
  buildingStatusReader,
  matchesBuildingSearch,
  sortedVillageBuildings,
  type BuildingStatusFilter,
} from './building-list';

type Row = {
  button: HTMLButtonElement;
  status: HTMLElement;
  entry: HTMLElement;
  group?: BuildingStatusFilter;
};

/** One instance per mounted directory. Filter changes and live ticks keep
 * native pickers, the search caret and the scroll container in place. */
export class BuildingDirectory {
  private search: HTMLInputElement;
  private category: HTMLSelectElement;
  private status: HTMLSelectElement;
  private query = '';
  private categoryValue = 'All';
  private filter: BuildingStatusFilter = 'all';
  private revision = -1;
  private timers: { row: Row; building: Building }[] = [];
  private groups;

  constructor(
    private root: HTMLElement,
    private model: GameModel,
    previous?: BuildingDirectory,
  ) {
    this.search = root.querySelector<HTMLInputElement>('#building-search')!;
    this.category = root.querySelector<HTMLSelectElement>('#building-category')!;
    this.status = root.querySelector<HTMLSelectElement>('#building-status')!;
    this.groups = Array.from(
      root.querySelectorAll<HTMLElement>('[data-building-group]'),
      (section) => ({
        section,
        rows: Array.from(
          section.querySelectorAll<HTMLButtonElement>('[data-building-list-id]'),
          (button): Row => ({
            button,
            status: button.querySelector<HTMLElement>('[data-building-list-status]')!,
            entry: button.parentElement!,
          }),
        ),
      }),
    );
    // A finished upgrade can change levels and row order while this dialog is open.
    if (previous) {
      this.search.value = previous.query;
      this.category.value = previous.categoryValue;
      this.status.value = previous.filter;
    }
    this.readFilters(false);
  }

  reset(query = '') {
    this.search.value = query;
    this.category.value = 'All';
    this.status.value = 'all';
    this.readFilters();
    if (!query) this.search.focus({ preventScroll: true });
  }

  readFilters(resetScroll = true) {
    const status = this.status.value as BuildingStatusFilter;
    if (this.filter !== status) this.revision = -1;
    if (
      this.revision !== -1 &&
      this.query === this.search.value &&
      this.categoryValue === this.category.value
    )
      return;
    this.query = this.search.value;
    this.categoryValue = this.category.value;
    this.filter = status;
    this.update(true);
    if (resetScroll) this.root.querySelector('.building-list-body')?.scrollTo(0, 0);
  }

  navigate(e: KeyboardEvent) {
    if (
      e.target !== this.search ||
      !['Enter', 'ArrowDown'].includes(e.key) ||
      e.isComposing ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey
    )
      return false;
    e.preventDefault();
    const matches = this.root.querySelectorAll<HTMLButtonElement>(
      '.building-list > li:not([hidden]) > button',
    );
    if (!e.repeat && matches.length) {
      if (e.key === 'Enter' && matches.length === 1) matches[0].click();
      else matches[0].focus();
    }
    return true;
  }

  update(refilter = false) {
    const m = this.model;
    if (this.revision !== m.revision || this.timers.length) {
      const read = buildingStatusReader(m, this.filter);
      const updateRow = (row: Row, b: Building) => {
        const view = read(b);
        const { button, status } = row;
        setText(status, view.label);
        if (button.dataset.buildingListState !== view.state) {
          button.dataset.buildingListState = view.state;
          row.group = buildingStatusGroup(view.state);
          if (this.filter !== 'all') refilter = true;
        }
        const label = `Locate ${BUILDINGS[b.kind].name}, level ${b.level}, ${buildingListTile(b)}, ${view.label}`;
        if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
        if (button.getAttribute('aria-description') !== view.detail)
          button.setAttribute('aria-description', view.detail);
      };
      // Between economy revisions only countdown labels change.
      if (this.revision === m.revision) {
        for (const { row, building } of this.timers) updateRow(row, building);
      } else {
        const byId = new Map(m.state.buildings.map((b) => [b.id, b]));
        this.timers = [];
        for (const group of this.groups)
          for (const row of group.rows) {
            const building = byId.get(Number(row.button.dataset.buildingListId));
            if (!building) continue;
            updateRow(row, building);
            if (building.upgradeEnd) this.timers.push({ row, building });
          }
        this.revision = m.revision;
      }
    }
    if (refilter) this.applyFilters();
  }

  private applyFilters() {
    let total = 0,
      shown = 0;
    for (const { section, rows } of this.groups) {
      let count = 0;
      const categoryMatches =
        this.categoryValue === 'All' || section.dataset.buildingGroup === this.categoryValue;
      for (const { button, entry, group } of rows) {
        total++;
        const hidden =
          !categoryMatches ||
          (this.filter !== 'all' && group !== this.filter) ||
          (!!this.query && !matchesBuildingSearch(entry.dataset.buildingListSearch!, this.query));
        if (entry.hidden !== hidden) {
          if (hidden && button === document.activeElement)
            this.status.focus({ preventScroll: true });
          entry.hidden = hidden;
        }
        if (!hidden) count++;
      }
      section.hidden = count === 0;
      shown += count;
      setText(section.querySelector('[data-building-group-count]'), n(count));
    }
    const reset = this.root.querySelector<HTMLButtonElement>(
      '[data-action="building-list-reset"]',
    )!;
    reset.disabled = !this.query && this.categoryValue === 'All' && this.filter === 'all';
    this.root.querySelector<HTMLElement>('.building-list-empty')!.hidden = shown > 0;
    setText(
      this.root.querySelector('[data-building-list-count]'),
      `Showing ${n(shown)} of ${n(total)} buildings`,
    );
  }
}

/** Every owned building has its own stable row, even if there are many at the same level. */
export function buildingList(model: GameModel) {
  const buildings = sortedVillageBuildings(model.state.buildings);
  const groups = BUILDING_LIST_CATEGORIES.map((category) => {
    const entries = buildings.filter((b) => BUILDINGS[b.kind].category === category);
    const rows = entries
      .map((b) => {
        const d = BUILDINGS[b.kind];
        const tile = buildingListTile(b);
        const art = ownedPortrait(b);
        return `<li data-building-list-search="${html(buildingListSearchText(b))}">${button(`select-building:${b.id}`, `<img class="building-list-art" src="${listPortrait(art)}" alt="" width="46" height="46" loading="lazy" decoding="async"><span class="building-list-copy"><b>${html(d.name)}</b><small>Level ${b.level} · ${tile}</small><span class="building-list-status" data-building-list-status></span></span>${icon('ChevronRight', 17)}`, 'building-list-item', `data-building-list-id="${b.id}" aria-label="Locate ${html(d.name)}, level ${b.level}, ${tile}"`)}</li>`;
      })
      .join('');
    return {
      category,
      count: entries.length,
      markup: `<section class="building-list-section" data-building-group="${category}" aria-labelledby="building-group-${category.toLowerCase()}"><h2 id="building-group-${category.toLowerCase()}">${category} <small data-building-group-count>${n(entries.length)}</small></h2><ul class="building-list">${rows}</ul></section>`,
    };
  });
  const options = Object.entries(BUILDING_STATUS_FILTERS)
    .map(([value, label]) => `<option value="${value}">${label}</option>`)
    .join('');
  return `<div class="building-list-controls">
      <label class="building-search-label" for="building-search">Find a building<input id="building-search" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" maxlength="64" placeholder="Name, level or tile"></label>
      <label class="building-category-label" for="building-category">Category<select id="building-category"><option value="All">All (${n(buildings.length)})</option>${groups.map((g) => `<option value="${g.category}">${g.category} (${n(g.count)})</option>`).join('')}</select></label>
      <label class="building-status-label" for="building-status">Status<select id="building-status">${options}</select></label>
      ${button('building-list-reset', 'Reset', 'game-btn stone building-list-reset', 'aria-label="Reset building filters" disabled')}
      <p class="building-list-count" role="status" data-building-list-count>Showing ${n(buildings.length)} of ${n(buildings.length)} buildings</p>
    </div><div class="modal-body building-list-body" aria-label="Owned buildings">${groups.map((g) => g.markup).join('')}<p class="building-list-empty" hidden>No matching buildings. Change the search or reset the filters.</p></div>`;
}
