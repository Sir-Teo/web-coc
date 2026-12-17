import type { GameModel } from '../game/model';
import { HERO_SOURCE, heroUnlockTownHall, itemName, PET_DISPLAY } from '../game/native-hero-data';
import { siegeCargoCapacity } from '../game/siege-cargo';
import { armyGlyph } from './army-lineup';
import { heroPortrait, nativeItemImage } from './equipment-art';
import { button, html } from './menu-controls';
import { canOpenPracticeCargo } from './practice-cargo-view';
import { petRosterIcon } from './roster-art';

function group(kind: 'troop' | 'spell' | 'siege', name: string, hint: string) {
  const key = kind === 'siege' ? kind : `${kind}s`;
  const image =
    kind === 'siege' ? armyGlyph('title-siege') : armyGlyph(kind === 'spell' ? 'spells' : 'troops');
  const action = 'army-catalog:' + key;
  return `<section class="summary-group" data-area="${key}" aria-label="${name}">
    <header>
      ${button(action, `${image}<span>${name}</span><b class="summary-capacity"></b>`, 'summary-title')}
      ${button('clear-group:' + key, armyGlyph('clear'), 'summary-clear', `aria-label="Clear ${name}" disabled`)}
    </header>
    <div class="summary-lane">
      <div class="army-overview-chips" data-group="${kind}" role="group" aria-label="Prepared ${name}"></div>
      ${button(action, hint || 'Tap to edit', 'summary-empty', `aria-label="Edit ${name}"`)}
    </div>
  </section>`;
}

function heroes(m: GameModel) {
  const ready = m.heroSetups();
  const cards = m.heroLineup.map((kind) => {
    const hero = ready.find((h) => h.kind === kind);
    const name = HERO_SOURCE[kind];
    const level = hero?.level ?? m.heroProgress(kind)?.level;
    const items = hero?.items ?? [];
    const pet = hero?.pet;
    const detail = [
      kind === 'warden' ? m.wardenMode + ' mode' : '',
      hero ? '' : 'Upgrading',
      ...items.map((item) => `${itemName(item.slug)} level ${item.level}`),
      pet ? `${PET_DISPLAY[pet.kind]} level ${pet.level}` : '',
    ]
      .filter(Boolean)
      .join(', ');
    const title = html([name, `Level ${level}`, detail].filter(Boolean).join(', '));
    const icons = items.map((item) => nativeItemImage(item.slug));
    if (pet) icons.push(`<img src="${petRosterIcon(pet.kind)}" alt="">`);
    return button(
      'heroes:' + kind,
      `<span class="summary-portrait"><img src="${heroPortrait(kind, m.wardenMode)}" alt=""><b>${level}</b></span>
       <span class="summary-name">${html(name)}${hero ? '' : '<small>Upgrading</small>'}</span>
       ${icons.join('')}`,
      hero ? 'summary-hero' : 'summary-hero upgrading',
      `title="${title}" aria-label="Manage ${title}"`,
    );
  });
  const unlock = heroUnlockTownHall('king');
  const hint =
    m.townhallLevel < unlock
      ? `Available at Town Hall level ${unlock}`
      : m.heroHall
        ? 'Choose heroes'
        : 'Build the Hero Hall to unlock Heroes';
  return `<section class="summary-group" data-area="heroes" aria-label="Heroes">
    <header>${button('heroes', `${armyGlyph('title-heroes')}Heroes <b>${ready.length}/${m.heroSlotCount}</b>`, 'summary-title')}</header>
    <div class="summary-lane">${cards.join('') || button('heroes', hint, 'summary-empty')}</div>
  </section>`;
}

function castle(m: GameModel) {
  const capacity = m.clanCastle?.hp ? siegeCargoCapacity(m.clanCastle.level) : 0;
  const hint = !capacity
    ? 'Rebuild the Clan Castle to carry troops'
    : !canOpenPracticeCargo(m)
      ? 'Prepare a Siege Machine to carry troops'
      : button('army-cargo', 'Load practice cargo', 'summary-empty');
  return `<section class="summary-group" data-area="castle" aria-label="Clan Castle">
    <header><div class="summary-title">${armyGlyph('castle')}Clan Castle ${capacity ? `<b>${capacity} spaces</b>` : ''}</div></header>
    <div class="summary-lane">${hint}</div>
  </section>`;
}

export function armyOverview(m: GameModel, scouting: boolean) {
  const spells = m.spellCapacity ? '' : 'Build the Spell Factory to unlock Spells';
  const siege = m.siegeCapacity
    ? ''
    : m.townhallLevel < 12
      ? 'Siege Machines unlock at Town Hall level 12'
      : 'Build the Workshop to unlock Siege Machines';
  return {
    body: '<div class="drawer-body army-summary" id="preset-panel-training-army" role="tabpanel" aria-labelledby="preset-tab-training-army">',
    items: [
      heroes(m),
      group('troop', 'Troops', ''),
      group('spell', 'Spells', spells),
      group('siege', 'Siege Machines', siege),
      castle(m),
      `<div class="summary-actions">
        ${button('army-catalog', 'Edit Army', 'game-btn green')}
        ${button(scouting ? 'back-to-scout' : 'campaign', scouting ? 'Scout' : 'Attack!', 'summary-attack')}
      </div>`,
    ],
    foot: '',
  };
}
