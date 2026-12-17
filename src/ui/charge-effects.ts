import { availableTargets } from '../game/charge-effects';
import type { GameModel } from '../game/model';
import { SPARKY } from '../game/sparky-stones';
import { buildingButton } from './building-menu';
import { button, html, n } from './menu-controls';

const { texts, effectCost, assets } = SPARKY;
const price = `${n(effectCost)} <img src="/${assets.stone.path}" alt="${html(texts.name)}">`;

export function effectAction(m: GameModel, key: number, visible?: boolean) {
  if (m.editing) return '';
  const add = visible === undefined;
  const label = add ? texts.effect : visible ? texts.hide : texts.show;
  const short = add && (m.state.sparkyStones ?? 0) < effectCost;
  return buildingButton(
    add ? 'deco_vfx' : 'deco_vfx_toggle',
    `${add ? 'charge-review' : 'charge-toggle'}:${key}`,
    `${add ? `<span class="object-price">${price}</span>` : ''}<span>${html(label)}</span>`,
    'game-btn blue object-effect',
    `aria-label="${html(label)}${add ? ' · ' + effectCost + ' ' + html(texts.name) : ''}" ${short ? 'disabled title="' + html(texts.short) + '"' : ''}`,
  );
}

export function effectPicker(m: GameModel) {
  const choices = availableTargets(m).map(({ key, item, def }) =>
    button(
      'charge-review:' + key,
      `<img src="/${def.art.path}" alt=""><span>${html(def.name)}<small>${item.x + 1}, ${item.y + 1}</small></span>`,
      'game-btn blue',
    ),
  );
  return `<section class="placement-banner effect-picker" aria-label="${html(texts.effect)}">
    <div class="placement-copy"><b>${html(texts.effect)}</b><small>Choose a highlighted object</small></div>
    ${button('cancel', 'Cancel', 'game-btn stone placement-cancel')}
    <div class="effect-choices">${choices.join('')}</div></section>`;
}

export function effectReview(m: GameModel) {
  const target = m.chargeSelection;
  if (!target || target === 'pick') return `<div class="modal-body">${html(texts.empty)}</div>`;
  const { def } = target;
  const message = texts.confirm
    .replace('<item>', def.name)
    .replace('<cost>', n(effectCost))
    .replace('<resource>', texts.name);
  return `<div class="modal-body"><div>
      <p id="charge-details">${html(message)}</p>
      <strong><img src="/${def.art.path}" alt="">${n(m.state.sparkyStones ?? 0)} ${html(texts.name)}</strong>
    </div></div>`;
}

export function effectConfirm(m: GameModel) {
  const target = m.chargeSelection;
  if (!target || target === 'pick') return '';
  const short = (m.state.sparkyStones ?? 0) < effectCost;
  return button(
    'charge-confirm:' + target.key,
    price,
    'decision-yes',
    `aria-describedby="charge-details" aria-label="${html(texts.effect)} · ${effectCost} ${html(texts.name)}" ${short ? 'disabled' : ''}`,
  );
}
