import type { ArmyPreset } from '../game/army';
import type { GameModel } from '../game/model';
import { SPELLS, TROOPS, type ResearchKind } from '../game/data';
import { HERO_SOURCE, type HeroKind } from '../game/native-hero-data';
import { SQUADS, SQUAD_KEYS } from '../game/squads';
import { isSiege } from '../game/special-troops';
import { SPELL_ORDER, TROOP_ORDER } from './army-roster';
import { icon } from './icons';
import army from '../../reference/hud/army-19.json';
import { capacityPresentation } from './hud-state';
import { button, setText } from './menu-controls';

export function armyGlyph(kind: keyof typeof army.assets) {
  return `<img class="army-glyph" src="/${army.assets[kind].path}" draggable="false" alt="">`;
}

function armyHousing(m: GameModel, kind: 'troops' | 'spells') {
  const amount =
    kind === 'troops' ? m.armySize + m.queuedSize : m.spellHousing + m.queuedSpellHousing;
  const limit = kind === 'troops' ? m.capacity : m.spellCapacity;
  return { amount, limit };
}

export function armyCapacityView(m: GameModel, kind: 'troops' | 'spells') {
  const { amount, limit } = armyHousing(m, kind);
  const meter = capacityPresentation(amount, limit);
  const spaces = (count: number) => `${count} ${count === 1 ? 'space' : 'spaces'}`;
  const description =
    meter.state === 'unavailable'
      ? kind === 'troops'
        ? 'No completed Army Camp'
        : 'No spell housing available'
      : meter.state === 'over-capacity'
        ? `${spaces(amount - limit)} over capacity. Prepared units are retained`
        : meter.state === 'full'
          ? 'Housing full'
          : `${spaces(limit - amount)} free`;
  return {
    amount,
    limit,
    meter,
    description,
    label: `Show ${kind}, ${amount} of ${limit} housing spaces`,
  };
}

export function armyCapacityButton(m: GameModel, kind: 'troops' | 'spells') {
  const { amount, limit, meter, description, label } = armyCapacityView(m, kind);
  const name = kind === 'troops' ? 'Troops' : 'Spells';
  return button(
    `army-jump:${kind}`,
    `${armyGlyph(kind)}<span>${name}<b>${amount}/${limit}</b></span>`,
    'army-category game-btn stone',
    `data-army-capacity="${kind}" aria-label="${label}" aria-description="${description}" title="${description}" data-capacity-state="${meter.state}" style="--capacity-used:${meter.percent}%"`,
  );
}

export function updateArmyCapacity(m: GameModel, buttons: HTMLElement[]) {
  for (const el of buttons) {
    const kind = el.dataset.armyCapacity as 'troops' | 'spells';
    const { amount, limit, meter, description, label } = armyCapacityView(m, kind);
    const count = el.querySelector('b');
    if (count) setText(count, `${amount}/${limit}`);
    if (el.dataset.capacityState !== meter.state) el.dataset.capacityState = meter.state;
    if (el.style.getPropertyValue('--capacity-used') !== `${meter.percent}%`)
      el.style.setProperty('--capacity-used', `${meter.percent}%`);
    for (const [key, value] of [
      ['aria-label', label],
      ['aria-description', description],
      ['title', description],
    ])
      if (el.getAttribute(key) !== value) el.setAttribute(key, value);
  }
}

export function lineupBar(fromScout: boolean) {
  return `<div class="army-overview-bar">
    ${
      fromScout
        ? `<button class="army-scout-return" data-action="back-to-scout" aria-label="Back to scout">${icon('ArrowLeft', 16)}Scout</button>`
        : ''
    }
    ${button('army-overview', `${icon('LayoutGrid', 20)}<b>Overview</b>`, 'army-overview-meta', 'aria-label="Army Overview" title="Army Overview"')}
    <div class="army-overview-chips" role="group" aria-label="Prepared army"></div>
  </div>`;
}

type Stack = {
  kind: string;
  action: string;
  label: string;
  family: 'troop' | 'spell' | 'siege' | 'hero';
  image: string;
  count: number;
  level: number;
};

export function lineupStacks(
  m: GameModel,
  composition: Pick<ArmyPreset, 'army' | 'spells'>,
  art: (kind: ResearchKind) => string,
) {
  const stacks: Stack[] = [];
  for (const k of TROOP_ORDER) {
    const count = composition.army[k];
    if (count)
      stacks.push({
        kind: k,
        action: 'lineup-troop:' + k,
        label: TROOPS[k].name,
        family: isSiege(k) ? 'siege' : 'troop',
        image: art(k),
        count,
        level: m.troopDisplayLevel(k) + m.armyLevel(k) - m.troopLevel(k),
      });
  }
  for (const k of SQUAD_KEYS) {
    const count = composition.army[k];
    if (count)
      stacks.push({
        kind: k,
        action: 'remove-squad:' + k,
        label: SQUADS[k].name,
        family: 'troop',
        image: '/' + SQUADS[k].icon,
        count,
        level: m.squadLevel(k),
      });
  }
  for (const k of SPELL_ORDER) {
    const count = composition.spells[k];
    if (count)
      stacks.push({
        kind: k,
        action: 'lineup-spell:' + k,
        label: SPELLS[k].name,
        family: 'spell',
        image: art(k),
        count,
        level: m.armySpellLevel(k),
      });
  }
  // Match the troop, spell and siege sections in the expanded overview.
  const order = { troop: 0, spell: 1, siege: 2, hero: 3 };
  return stacks.sort((a, b) => order[a.family] - order[b.family]);
}

/** Keep this row independent of search, unlocks and catalog order changes.
 * The same stack may be updated repeatedly while the catalog has a held touch. */
export function updateLineup(
  drawer: HTMLElement,
  m: GameModel,
  art: (kind: ResearchKind) => string,
  portrait: (kind: HeroKind, mode: 'ground' | 'air') => string,
) {
  const rows = drawer.querySelectorAll<HTMLElement>('.army-overview-chips');
  if (!rows.length) return;
  const stacks = lineupStacks(m, m.state, art);
  const grouped = !!rows[0].dataset.group;
  if (!grouped)
    for (const hero of m.heroSetups()) {
      stacks.push({
        kind: hero.kind,
        action: 'lineup-hero:' + hero.kind,
        label: HERO_SOURCE[hero.kind],
        family: 'hero',
        image: portrait(hero.kind, m.wardenMode),
        count: 1,
        level: hero.level,
      });
    }
  rows.forEach((row) => {
    const group = row.dataset.group;
    const entries = group ? stacks.filter((s) => s.family === group) : stacks;
    if (group) {
      const section = row.closest('section')!;
      const clear = section.querySelector<HTMLButtonElement>('.summary-clear')!;
      if (clear.disabled !== !entries.length) clear.disabled = !entries.length;
      const { amount, limit } =
        group === 'siege'
          ? { amount: m.siegeCount, limit: m.siegeCapacity }
          : armyHousing(m, group === 'spell' ? 'spells' : 'troops');
      setText(section.querySelector('.summary-capacity'), `${amount}/${limit}`);
    }
    updateRow(row, entries, drawer);
  });
}

function updateChip(chip: HTMLButtonElement, stack: Stack) {
  const { label, family, image, count, level } = stack;
  // Hero mode can change the portrait while the stack and level stay the same.
  if (family === 'hero') {
    const portrait = chip.querySelector('img')!;
    if (portrait.getAttribute('src') !== image) portrait.src = image;
  }
  const title =
    family === 'hero'
      ? `Manage ${label}, level ${level}`
      : `Remove one ${label}, level ${level}, ${count} ready`;
  if (chip.title === title) return;
  chip.title = title;
  chip.setAttribute('aria-label', title);
  setText(chip.querySelector('b'), family === 'hero' ? '' : '×' + count);
  setText(chip.querySelector('small'), String(level));
  chip.classList.toggle('large-stack', count >= 100);
}

function updateRow(row: HTMLElement, stacks: Stack[], drawer: HTMLElement) {
  if (!stacks.length) {
    if (
      !row.querySelector('.army-overview-empty') &&
      (row.childElementCount || !row.dataset.group)
    ) {
      if (row.contains(document.activeElement))
        (
          row.closest('section')?.querySelector<HTMLElement>('.summary-title') ??
          drawer.querySelector<HTMLElement>('#army-search')
        )?.focus({ preventScroll: true });
      row.innerHTML = row.dataset.group
        ? ''
        : '<span class="army-overview-empty">Add units below</span>';
    }
    return;
  }
  // Held Add/Remove normally changes only a count. Reconcile nodes only on roster edits.
  const children = row.children;
  if (
    children.length === stacks.length &&
    stacks.every((stack, i) => (children[i] as HTMLElement).dataset.action === stack.action)
  ) {
    for (let i = 0; i < stacks.length; i++) updateChip(children[i] as HTMLButtonElement, stacks[i]);
    return;
  }
  row.querySelector('.army-overview-empty')?.remove();
  const mounted = Array.from(row.querySelectorAll<HTMLButtonElement>('.army-chip'));
  const buttons = new Map(mounted.map((b) => [b.dataset.action, b]));
  const focused = mounted.findIndex((b) => b === document.activeElement);
  const visibleActions = new Set(stacks.map((s) => s.action));
  for (const b of mounted) if (!visibleActions.has(b.dataset.action!)) b.remove();
  let added: HTMLButtonElement | undefined;
  stacks.forEach((stack, index) => {
    const { action, family, image } = stack;
    let chip = buttons.get(action);
    if (!chip) {
      chip = document.createElement('button');
      chip.className = 'army-chip ' + family;
      chip.dataset.action = action;
      const contents = '<img alt="" draggable="false"><b></b><small></small>';
      chip.innerHTML =
        family === 'hero'
          ? contents
          : `<span class="army-chip-art">${contents}<span class="army-chip-minus" aria-hidden="true"></span></span>`;
      if (family !== 'hero') chip.querySelector('img')!.src = image;
      if (mounted.length) added = chip;
    }
    if (children[index] !== chip) row.insertBefore(chip, children[index] ?? null);
    updateChip(chip, stack);
  });
  if (focused >= 0 && !mounted[focused].isConnected)
    (row.children[Math.min(focused, stacks.length - 1)] as HTMLElement).focus({
      preventScroll: true,
    });
  if (added) added.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
}
