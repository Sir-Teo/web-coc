import wallet from '../../reference/hud/wallet-19.json';
import { GEM_TEXTS, type GemResource } from '../game/gem-costs';
import type { GameModel } from '../game/model';
import { capacityPresentation, fillScale } from './hud-state';
import { icon } from './icons';
import { html, n, setText } from './menu-controls';

const { assets, labels } = wallet;
const kinds = ['gold', 'elixir', 'dark'] as const;

export function walletAmountClass(formatted: string) {
  const length = formatted.length;
  return length > 10 ? 'long' : length >= 9 ? 'wide' : 'normal';
}

// Live amounts, meter accessibility and fill are all patched together on first
// paint and on ticks. A changing balance never needs to replace the home HUD.
function resourceBar(kind: GemResource | 'gems') {
  const amount = `<span class="resource-amount" data-resource="${kind}"></span>
   <img class="resource-icon" src="/${assets[kind].path}" alt="" draggable="false">`;
  if (kind === 'gems')
    return `<div class="resource-bar gems" data-state="balance">
   <div class="resource-topline">Gems</div>${amount}
   <button class="resource-plus gems-earn" data-action="achievements" aria-label="Earn gems from achievements" title="Earn gems from achievements">${icon('Trophy', 15)}</button></div>`;
  const name = html(GEM_TEXTS[kind]);
  return `<div class="resource-bar ${kind}" data-storage-meter="${kind}">
   <div class="resource-fill"></div><div class="resource-topline"></div>${amount}
   <button class="wallet-info" popovertarget="wallet-${kind}" aria-label="${name} details" aria-controls="wallet-${kind}"></button>
   <button class="resource-plus" data-action="resource-shop:${kind}" aria-label="Open Treasure for ${name}" title="Open Treasure for ${name}"></button>
 </div>`;
}

export function villageWallet(model: GameModel) {
  return `<div class="resources">${resourceBar('gold')}${resourceBar('elixir')}${model.townhallLevel >= 7 || model.state.dark > 0 ? resourceBar('dark') : ''}${resourceBar('gems')}</div>`;
}

export function storageMeter(bar: HTMLElement) {
  return {
    kind: bar.dataset.storageMeter as GemResource,
    lastAmount: NaN,
    lastCapacity: NaN,
    bar,
    fill: bar.querySelector<HTMLElement>('.resource-fill')!,
    topline: bar.querySelector<HTMLElement>('.resource-topline')!,
  };
}
export function patchStorageMeter(
  model: GameModel,
  meter: ReturnType<typeof storageMeter>,
  capacity: number,
) {
  const { kind, bar, fill, topline } = meter;
  const amount = model.state[kind];
  if (amount === meter.lastAmount && capacity === meter.lastCapacity) return;
  meter.lastAmount = amount;
  meter.lastCapacity = capacity;
  const view = capacityPresentation(amount, capacity);
  const next = fillScale(view.percent);
  if (fill.style.transform !== next) fill.style.transform = next;
  if (bar.dataset.state !== view.state) bar.dataset.state = view.state;
  const full = capacity > 0 && amount >= capacity;
  if (bar.classList.contains('full') !== full) bar.classList.toggle('full', full);
  const description = `${n(amount)} of ${n(capacity)} ${GEM_TEXTS[kind]}${view.state === 'over-capacity' ? ' (over capacity)' : view.state === 'unavailable' ? ' (no storage)' : ''}`;
  if (bar.title !== description) bar.title = description;
  setText(topline, `${GEM_TEXTS[kind]} · ${capacity ? `Max: ${n(capacity)}` : 'No storage'}`);
  if (capacity > 0) {
    if (fill.hasAttribute('aria-hidden')) fill.removeAttribute('aria-hidden');
    for (const [key, value] of Object.entries({
      role: 'progressbar',
      'aria-label': `${GEM_TEXTS[kind]} storage`,
      'aria-valuemin': '0',
      'aria-valuemax': String(capacity),
      'aria-valuenow': String(view.meterValue),
      'aria-valuetext': description,
    }))
      if (fill.getAttribute(key) !== value) fill.setAttribute(key, value);
  } else if (!fill.hasAttribute('aria-hidden')) {
    for (const key of [
      'role',
      'aria-label',
      'aria-valuemin',
      'aria-valuemax',
      'aria-valuenow',
      'aria-valuetext',
    ])
      fill.removeAttribute(key);
    fill.setAttribute('aria-hidden', 'true');
  }
}

function details(kind: GemResource) {
  const popup = document.createElement('aside');
  popup.id = `wallet-${kind}`;
  popup.popover = 'auto';
  popup.className = 'wallet-details';
  popup.setAttribute('aria-label', `${GEM_TEXTS[kind]} details`);
  popup.innerHTML = `<img class="wallet-frame" src="/${assets.bubble.path}" alt="" draggable="false">
  <img class="wallet-tail" src="/${assets.tail.path}" alt="" draggable="false">
  <dl>
    <div><dt><img src="/${assets[kind].path}" alt="">${html(labels.TID_RESOURCE_MAX)}</dt><dd></dd></div>
    <div><dt><img src="/${assets.production.path}" alt="">${html(labels.TID_RESOURCE_PRODUCTION)}</dt><dd></dd></div>
    <div><dt><img src="/${assets.treasury.path}" alt="">${html(labels.TID_RESOURCE_IN_TREASURY)}</dt>
      <dd class="wallet-treasury"><img src="/${assets[`treasury-${kind}-fill`].path}" alt="" draggable="false"><b></b></dd></div>
  </dl>`;
  const [maximum, production, treasury] = Array.from(popup.querySelectorAll('dd'));
  const fill = treasury.querySelector('img')!;
  const balance = treasury.querySelector('b')!;
  return { kind, popup, maximum, production, fill, balance };
}

// Keep the native light-dismiss popovers outside the replaceable HUD markup.
// Only one can be visible, so closed meters never scan the producer roster.
export class ResourceDetails {
  private opened?: ReturnType<typeof details>;
  constructor(
    private root: HTMLElement,
    private model: GameModel,
    signal: AbortSignal,
  ) {
    for (const kind of kinds) {
      const view = details(kind);
      root.append(view.popup);
      view.popup.addEventListener(
        'beforetoggle',
        (e) => {
          if ((e as ToggleEvent).newState === 'open') {
            this.opened = view;
            this.position();
            this.update();
          } else if (this.opened === view) this.opened = undefined;
        },
        { signal },
      );
    }
    window.addEventListener('resize', () => this.position(), { signal });
  }
  position() {
    if (!this.opened) return;
    const { popup } = this.opened;
    const anchor = this.root.querySelector<HTMLElement>(`[popovertarget="${popup.id}"]`);
    if (!anchor?.getClientRects().length) {
      this.close();
      return;
    }
    const rect = anchor.getBoundingClientRect();
    popup.style.setProperty('--wallet-x', `${rect.left + rect.width / 2}px`);
    // Build moves these same controls to a bottom bar on landscape phones.
    const above = rect.bottom + 132 > window.innerHeight && rect.top >= 132;
    popup.classList.toggle('above', above);
    popup.style.setProperty('--wallet-y', `${above ? rect.top : rect.bottom}px`);
  }
  close() {
    if (!this.opened) return false;
    this.opened.popup.hidePopover();
    this.opened = undefined;
    return true;
  }
  update(limits?: Record<GemResource, number>) {
    if (!this.opened) return;
    const { kind, maximum, production, fill, balance } = this.opened;
    const model = this.model;
    setText(maximum, n(limits?.[kind] ?? model.resourceCap(kind)));
    setText(production, n(model.productionPerHour(kind)));
    const stored = model.treasury[kind],
      capacity = model.treasuryCapacity[kind];
    setText(balance, n(stored));
    const next = fillScale(capacityPresentation(stored, capacity).percent);
    if (fill.style.transform !== next) fill.style.transform = next;
  }
}
