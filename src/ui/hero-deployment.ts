import { assets } from '../../reference/hud/deployment-19.json';
import type { GameModel } from '../game/model';
import { itemName } from '../game/native-hero-data';
import { nativeItemImage } from './equipment-art';
import { repeatItem } from './hero-activation';
import { battleHeroHotkey, battleHeroViews, battleLegacyHeroView } from './battle-live-view';
import { heroBadges, patchDeploymentSelection } from './deployment-card';
import { button, html, setText } from './menu-controls';
import { heroRosterIcon } from './roster-art';

type View =
  ReturnType<typeof battleHeroViews>[number] | NonNullable<ReturnType<typeof battleLegacyHeroView>>;
type Mode = 'ground' | 'air';
const portrait = (view: View) =>
  view.intent === 'ability'
    ? '/' + assets[`ability-${view.kind}` as const].path
    : view.kind === 'warden'
      ? '/' + assets.warden.path
      : heroRosterIcon(view.kind);

/** Resolve H once for the whole roster. Fixed lessons can interleave these
 * cards with troops, so callers look them up by kind, never by index. */
export function heroDeck(model: GameModel) {
  const roster = battleHeroViews(model);
  const legacy = !roster.length && battleLegacyHeroView(model);
  const hotkey = battleHeroHotkey(model, roster);
  const views = legacy ? [legacy] : roster;
  return views.map((view) => {
    const hero = model.battleHero(view.kind);
    const mode: Mode | undefined =
      view.kind !== 'warden' ? undefined : hero?.wardenAir ? 'air' : 'ground';
    const health = Math.round(view.fraction * 100);
    const item = hero && repeatItem(hero, model.battle?.equipmentVersion);
    const gear = item && { ...item, remaining: hero?.repeat?.remaining ?? item.uses };
    const uses = gear
      ? ` · ${itemName(gear.slug)} level ${gear.level}, ${gear.remaining} of ${gear.uses} uses left`
      : '';
    return {
      view,
      gear,
      mode,
      health,
      pet: hero?.pet?.kind,
      canSwitch: !!mode && model.canSwitchBattleWarden && view.intent === 'deploy',
      action: legacy ? 'hero-select' : 'hero-select:' + view.kind,
      hotkey: legacy ? view.enabled : view.kind === hotkey,
      label: `${view.name}, ${view.accessibleLabel}`,
      description: `Level ${view.level} · ${mode ? mode + ' mode · ' : ''}${view.reason} · ${view.phoenix ? 'Phoenix revival' : 'Health'} ${health}%${uses}`,
      meter: `${view.name} ${view.phoenix ? 'Phoenix revival remaining' : 'health'}`,
    };
  });
}
type Card = ReturnType<typeof heroDeck>[number];

function switchLabel(mode: Mode) {
  return `Grand Warden in ${mode} mode. Switch to ${mode === 'air' ? 'ground' : 'air'} mode`;
}

export function heroCard(card: Card) {
  const { view, mode, pet, hotkey, action, health } = card;
  // The equipment and the hero share one activation and one keyboard stop.
  const gear = card.gear
    ? `<span class="deployment-gear" data-charges="${card.gear.remaining}" aria-hidden="true">
        ${nativeItemImage(card.gear.slug)}<b>${card.gear.level}</b>
      </span>`
    : '';
  const content = `<span class="deployment-face" data-slot="hero">
    <span class="tray-identity">${html(view.short)}</span>
    <kbd class="troop-key" ${hotkey ? '' : 'hidden'}>H</kbd>
    <img src="${portrait(view)}" alt="" draggable="false">
    ${heroBadges(view.kind, view.level, pet)}
    ${mode ? '<span class="warden-stance" aria-hidden="true"></span>' : ''}
    <span class="hero-health" role="progressbar" aria-label="${html(card.meter)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${health}">
      <i style="width:${view.fraction * 100}%${view.phoenix ? ';background:#fff2bf' : ''}"></i>
    </span>
    <span class="troop-name">${html(view.label)}</span>
  </span>${gear}`;
  const classes = `troop-card hero-card${view.tome ? ' tome-active' : view.vialActive ? ' vial-active' : ''}${view.selected ? ' selected' : ''}`;
  const attrs = `data-deploy-hero="${view.kind}" data-hero-state="${view.state}" data-card-state="${view.state}" data-hero-intent="${view.intent}" aria-pressed="${view.selected}"
    aria-label="${html(card.label)}" aria-description="${html(card.description)}" ${hotkey ? 'aria-keyshortcuts="H"' : ''} ${view.enabled ? '' : 'disabled'}`;
  const face = button(action, content, classes, attrs);
  if (!mode) return face;
  // The stance control is a sibling so its touch never selects the hero.
  const swap = button(
    'battle-warden',
    '',
    'warden-swap',
    `aria-label="${switchLabel(mode)}" title="${switchLabel(mode)}" ${card.canSwitch ? '' : 'hidden'}`,
  );
  return `<div class="warden-slot" data-stance="${mode}">${face}${swap}</div>`;
}

function attr(el: Element, key: string, value: string) {
  if (el.getAttribute(key) !== value) el.setAttribute(key, value);
}

/** Return false to defer an intent change while a finger is down. */
export function patchHeroCard(el: HTMLButtonElement, card: Card, held: boolean) {
  const { view, hotkey, health, mode } = card;
  if (held && (el.dataset.heroIntent !== view.intent || el.dataset.heroState !== view.state))
    return false;
  if (el.dataset.heroState !== view.state) {
    el.querySelector('.hero-recall')?.remove();
    if (view.state === 'recalled' && el.dataset.heroIntent !== 'deploy') {
      const effect = document.createElement('span');
      effect.className = 'hero-recall';
      effect.setAttribute('aria-hidden', 'true');
      effect.innerHTML = '<i></i>'.repeat(7);
      el.querySelector('.deployment-face')!.append(effect);
    }
  }
  attr(el, 'data-hero-state', view.state);
  attr(el, 'data-card-state', view.state);
  attr(el, 'data-hero-intent', view.intent);
  patchDeploymentSelection(el, view.selected);
  el.classList.toggle('tome-active', !!view.tome);
  el.classList.toggle('vial-active', view.vialActive);
  if (el.disabled === view.enabled) el.disabled = !view.enabled;
  attr(el, 'aria-pressed', String(view.selected));
  attr(el, 'aria-label', card.label);
  attr(el, 'aria-description', card.description);
  if (card.gear)
    attr(el.querySelector('.deployment-gear')!, 'data-charges', String(card.gear.remaining));
  if (hotkey) attr(el, 'aria-keyshortcuts', 'H');
  else el.removeAttribute('aria-keyshortcuts');
  const badge = el.querySelector<HTMLElement>('.troop-key')!;
  if (badge.hidden === hotkey) badge.hidden = !hotkey;
  attr(el.querySelector('img')!, 'src', portrait(view));
  if (mode) {
    const slot = el.parentElement!;
    const swap = slot.querySelector<HTMLButtonElement>('.warden-swap')!;
    attr(slot, 'data-stance', mode);
    attr(swap, 'aria-label', switchLabel(mode));
    attr(swap, 'title', switchLabel(mode));
    if (swap.hidden === card.canSwitch) swap.hidden = !card.canSwitch;
  }
  setText(el.querySelector('.troop-name'), view.label);
  setText(el.querySelector('.slot-rank'), String(view.level));
  const meter = el.querySelector('.hero-health')!;
  attr(meter, 'aria-valuenow', String(health));
  attr(meter, 'aria-label', card.meter);
  const fill = meter.querySelector('i')!;
  const width = `${view.fraction * 100}%`;
  if (fill.style.width !== width) fill.style.width = width;
  if (!!fill.style.background !== view.phoenix)
    fill.style.background = view.phoenix ? '#fff2bf' : '';
  return true;
}
