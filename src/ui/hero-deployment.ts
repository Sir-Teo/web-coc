import { assets } from '../../reference/hud/deployment-19.json';
import type { GameModel } from '../game/model';
import { itemName } from '../game/native-hero-data';
import { nativeItemImage } from './equipment-art';
import { repeatItem } from './hero-activation';
import { battleHeroHotkey, battleHeroViews, battleLegacyHeroView } from './battle-live-view';
import { deploymentMeter, heroBadges, patchDeploymentMeter, patchDeploymentSelection } from './deployment-card';
import { button, html, n, setText } from './menu-controls';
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

export function heroDeploymentHint({ view, hotkey }: Card, keyboard: boolean) {
  const prefix = view.name + ' · ';
  if (view.state === 'ready') return prefix + 'Tap outside the red boundary to deploy';
  if (view.state === 'defeated') return prefix + 'Defeated · Returns next attack';
  if ('portal' in view) {
    if (view.state === 'recalled')
      return prefix + (view.portal?.hint ?? 'Tap outside the red boundary to redeploy');
    if (view.state === 'ability-ready' || view.state === 'ability-used') {
      if (view.portal) return prefix + view.portal.hint;
      if (view.axe) return prefix + view.axe.hint;
      if (view.barrier) {
        const protection = view.barrier.remaining;
        return prefix + 'Shield Brooch · ' + (protection ? n(Math.ceil(protection)) + ' remaining' : 'Burst');
      }
    }
    if (view.state === 'tome') return prefix + `Eternal Tome active · ${view.tome}s`;
    if (view.state === 'phoenix')
      return prefix + 'Phoenix revival · ' + (view.abilityUsed ? 'Ability used' : 'Ability available');
    if (view.state === 'vial') return prefix + 'Rage Vial active';
  }
  if (view.state === 'ability-used') return prefix + 'Ability used · Fighting';
  if (view.state !== 'ability-ready') return prefix + view.reason;
  if (!view.enabled) return prefix + 'Unavailable';
  if (!keyboard) return prefix + 'Tap the card to activate';
  return prefix + (hotkey ? 'Click the card or press H to activate' : 'Click the card to activate');
}

function switchLabel(mode: Mode) {
  return `Grand Warden in ${mode} mode. Switch to ${mode === 'air' ? 'ground' : 'air'} mode`;
}

export function heroCard(card: Card) {
  const { view, mode, pet, hotkey, action } = card;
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
    ${deploymentMeter(card.meter, view.fraction * 100, view.phoenix)}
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
  const { view, hotkey, mode } = card;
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
  patchDeploymentSelection(el, view.selected, view.enabled);
  el.classList.toggle('tome-active', !!view.tome);
  el.classList.toggle('vial-active', view.vialActive);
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
  const meter = el.querySelector<HTMLElement>('.hero-health')!;
  attr(meter, 'aria-label', card.meter);
  patchDeploymentMeter(meter, view.fraction * 100, view.phoenix);
  return true;
}
