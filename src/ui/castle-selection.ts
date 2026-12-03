import labels from '../../reference/hud/castle-selection.json';
import type { CastleRequest } from '../game/army';
import { castleCapacity, castleDonationLevel, castleRoom, castleSpace, castleReinforcements, type CastleStack } from '../game/castle-request';
import { isSpellKind, maxTroopLevel, SPELLS, TROOPS, type SpellKind, type TroopKind } from '../game/data';
import { isSiege, superLevelOffset } from '../game/special-troops';
import { SPELL_LEVELS } from '../game/troop-progression';
import { SPELL_ORDER, TROOP_ORDER } from './army-roster';
import { rosterIcon } from './roster-art';

const catalog = [...TROOP_ORDER.filter(kind => !isSiege(kind)), ...SPELL_ORDER, ...TROOP_ORDER.filter(isSiege)];

function capacityMeters(used: ReturnType<typeof castleSpace>, capacity: ReturnType<typeof castleCapacity>) {
  return (['troops', 'spells', 'siege'] as const).filter(section => capacity[section])
    .map(section => `<span class="castle-meter meter-${section}" aria-label="${used[section]} of ${capacity[section]} ${section} spaces">${used[section]}/${capacity[section]}</span>`).join('');
}

export function castleSelectionMarkup(request: CastleRequest, castleLevel: number) {
  const capacity = castleCapacity(castleLevel), used = castleSpace(request);
  const tile = (kind: TroopKind | SpellKind, count?: number) => {
    const level = castleDonationLevel(kind, castleLevel);
    if (!level) return '';
    const def = isSpellKind(kind) ? SPELLS[kind] : TROOPS[kind];
    const selected = count !== undefined;
    const maximum = isSpellKind(kind) ? SPELL_LEVELS[kind].length : maxTroopLevel(kind) + superLevelOffset(kind);
    const label = selected ? `Remove one ${def.name}, ${count} selected` : `Add one ${def.name}`;
    const disabled = !selected && !castleRoom(kind, used, capacity);
    return `<button class="castle-choice" data-action="castle-select-${selected ? 'remove' : 'add'}:${kind}" aria-label="${label}" ${disabled ? 'disabled' : ''}>
      <img src="${rosterIcon(kind)}" alt="" draggable="false"><strong>${selected ? count + 'x' : '+1'}</strong>
      ${selected ? `<b class="${level >= maximum ? 'unit-level-max' : ''}" title="Highest level this Castle can receive">${level}</b><i aria-hidden="true"></i>` : ''}</button>`;
  };
  const selected = [...request.troops, ...request.spells].map(([kind, count]) => tile(kind, count)).join('');
  return `<div class="modal-backdrop castle-selection-backdrop"><section class="castle-selection" role="dialog" aria-modal="true" aria-label="Choose reinforcements" tabindex="-1">
    <div class="castle-capacities">${capacityMeters(used, capacity)}</div><button class="castle-selection-close" data-action="close" aria-label="Close reinforcement selection"></button>
    <div class="castle-selected" aria-label="Requested reinforcements">${selected || `<span>${labels.choose}</span>`}</div>
    <div class="castle-catalog" aria-label="Reinforcements to request">${catalog.map(kind => tile(kind)).join('')}</div>
    <button class="castle-maximum" data-action="castle-select-max" aria-pressed="${!!request.maxLevelOnly}">${labels.maxLevelOnly}</button>
    <button class="castle-confirm" data-action="castle-select-confirm"><span>${labels.confirm}</span></button></section></div>`;
}


export function castlePurchaseMarkup(request: CastleRequest, level: number, stock: readonly CastleStack[], balance: number) {
  const { missing, price, used } = castleReinforcements(level, request, stock);
  const cards = missing.map(({ kind, count, level: receivedLevel }) => {
    const name = isSpellKind(kind) ? SPELLS[kind].name : TROOPS[kind].name;
    return `<span class="castle-choice purchase-choice" role="img" aria-label="${count} ${name}, level ${receivedLevel}">
      <img src="${rosterIcon(kind)}" alt=""><strong>${count}x</strong><b>${receivedLevel}</b></span>`;
  }).join('');
  return `<div class="modal-backdrop castle-selection-backdrop"><section class="castle-purchase" role="dialog" aria-modal="true" aria-labelledby="castle-purchase-title" tabindex="-1">
    <h2 id="castle-purchase-title">${labels.purchase}</h2>
    <div class="castle-capacities">${capacityMeters(used, castleCapacity(level))}</div>
    <button class="castle-purchase-edit" data-action="castle-buy-edit" aria-label="Edit reinforcements to add"></button>
    <button class="castle-purchase-roster" data-action="castle-buy-edit" aria-label="Choose reinforcements to add">${cards || labels.choosePurchase}</button>
    <span class="castle-purchase-balance">${labels.available}</span><b class="castle-purchase-amount">${balance}</b>
    <button class="castle-purchase-cancel" data-action="close">${labels.cancel}</button>
    <button class="castle-purchase-buy" data-action="castle-buy:${price}" aria-label="Buy reinforcements for ${price} Raid Medals" ${price ? '' : 'disabled'}>
      <span>${labels.buy}</span><b class="${price > balance ? 'short' : ''}">${price}</b></button></section></div>`;
}
