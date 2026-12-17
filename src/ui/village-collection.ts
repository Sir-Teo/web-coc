import controls from '../../reference/hud/collection-19.json' with { type: 'json' };
import { collectionQuote } from '../game/collection';
import { producedResource } from '../game/data';
import { GEM_TEXTS } from '../game/gem-costs';
import type { Building, GameModel } from '../game/model';
import { buildingButton } from './building-menu';
import { html, n, setText } from './menu-controls';
import { villageIcon } from './village-controls';

type Quote = ReturnType<typeof collectionQuote>;

function collectPresentation(view: Quote) {
  const summary = (['gold', 'elixir', 'dark'] as const)
    .filter((kind) => view.amounts[kind] > 0)
    .map((kind) => `${n(view.amounts[kind])} ${GEM_TEXTS[kind]}`)
    .join(', ');
  const description =
    view.state === 'ready'
      ? `${summary} ready to collect${view.blocked ? '; some resources cannot fit in storage' : ''}`
      : view.state === 'blocked'
        ? 'Resources are waiting, but storage is full or missing'
        : 'No resources ready to collect yet';
  return { state: view.state, description };
}

// Web-only shortcut. The APK's Loot Cart is a different action.
export function collectShortcut(m: GameModel) {
  const collection = collectPresentation(collectionQuote(m));
  return `<button class="collect-btn" data-action="collect" data-collect-state="${collection.state}" aria-label="Collect all resources" aria-description="${html(collection.description)}" title="${html(collection.description)}">${villageIcon('collect')}<span class="collect-label">${html(controls.label)}</span></button>`;
}

function contextCollectionView(b: Building, quote: Quote) {
  const kind = producedResource(b.kind)!;
  const stored = quote.stored[kind];
  const amount = quote.amounts[kind];
  const state =
    b.upgradeEnd || b.constructing ? 'paused' : !stored ? 'waiting' : !amount ? 'blocked' : 'ready';
  const label =
    state === 'paused'
      ? 'Paused'
      : state === 'waiting'
        ? 'Producing'
        : state === 'blocked'
          ? 'Storage full'
          : `${n(amount)} ready`;
  const description =
    state === 'paused'
      ? 'Resources are kept until the building is ready.'
      : state === 'waiting'
        ? 'Nothing to collect yet.'
        : state === 'blocked'
          ? `Storage cannot hold the ${n(stored)} stored ${GEM_TEXTS[kind]}.`
          : `Collect ${n(amount)} ${GEM_TEXTS[kind]} ${controls.collectAll ? 'from all ready producers' : 'from this building'}${amount < stored ? `; ${n(stored - amount)} will remain stored` : ''}.`;
  return { kind, state, label, description };
}

export function contextCollectButton(m: GameModel, b: Building) {
  const { kind, state, label, description } = contextCollectionView(b, collectionQuote(m, b));
  return buildingButton(
    kind === 'dark' ? 'collect_dark_elixir' : `collect_${kind}`,
    `collect-building:${b.id}`,
    `<span>${html(controls.label)}</span><small data-context-collect-label>${html(label)}</small>`,
    'game-btn context-collect',
    `data-context-collect="${b.id}" data-collect-state="${state}" aria-label="${html(controls.label)}" aria-description="${html(description)}" title="${html(description)}"`,
  );
}

function patchButton(button: HTMLElement, view: { state: string; description: string }) {
  if (button.dataset.collectState !== view.state) button.dataset.collectState = view.state;
  for (const key of ['aria-description', 'title'])
    if (button.getAttribute(key) !== view.description) button.setAttribute(key, view.description);
}

export function patchCollection(
  m: GameModel,
  shortcut: HTMLElement | null,
  context: HTMLElement | null,
) {
  // The village quote already contains each resource's totals and wallet limits.
  const quote = shortcut ? collectionQuote(m) : undefined;
  if (shortcut && quote) patchButton(shortcut, collectPresentation(quote));
  if (!context) return;
  const id = Number(context.dataset.contextCollect);
  const b = m.state.buildings.find((building) => building.id === id);
  if (!b) return;
  const view = contextCollectionView(
    b,
    quote && controls.collectAll ? quote : collectionQuote(m, b),
  );
  patchButton(context, view);
  setText(context.querySelector('[data-context-collect-label]'), view.label);
}
