import { campaignStage } from '../game/campaign-catalog';
import source from '../../reference/hud/battle-loot-19.json' with { type: 'json' };
import type { Battle, GameModel } from '../game/model';
import type { CampaignResource } from '../game/campaign-loot';
import { GEM_TEXTS } from '../game/gem-costs';
import { battleModeInfo, type battleScoutView } from './battle-scout-view';
import type { battleLiveView } from './battle-live-view';
import { signedTrophies } from './battle-controls';
import { capacityPresentation } from './hud-state';
import { html, n, setText } from './menu-controls';

type Scout = NonNullable<ReturnType<typeof battleScoutView>>;
type Live = NonNullable<ReturnType<typeof battleLiveView>>;
const { assets, labels, colors } = source;

function stakes(match: NonNullable<Battle['ladder']>, live: boolean) {
  return `<div class="ladder-stake">
    <img src="/${assets.trophy.path}" alt="Trophies">
    <b>${n(match.opponent)}</b>
    <span>Win <b>+${n(match.win)}</b></span>
    <span>${html(labels.defeat)} <b>−${n(match.loss)}</b></span>
  </div>${live ? '<small data-live-ladder></small>' : '<small class="practice-note">Win for a victory bonus.</small>'}`;
}

function lootRow(kind: CampaignResource, live: boolean) {
  return `<div class="loot-row ${kind}" aria-label="${html(GEM_TEXTS[kind])} remaining">
    <img src="/${assets[kind].path}" alt="">
    <b data-loot="${kind}" style="color:${colors[kind]}"></b>
    ${live ? `<b class="live-loot-keep" data-live-loot-keep="${kind}"></b>` : ''}
  </div>`;
}

function storage(kind: CampaignResource) {
  return `<div class="attack-storage" data-attack-storage="${kind}" role="meter" aria-label="${html(GEM_TEXTS[kind])} at home if ended now" aria-valuemin="0">
    <div class="attack-track" style="background-image:url('/${assets[`${kind}-empty`].path}')">
      <i style="background-image:url('/${assets[`${kind}-full`].path}')"></i>
    </div>
    <b></b><img src="/${assets[kind].path}" alt="">
  </div>`;
}

/** Only structural changes rebuild a row. Live amounts are patched from the
 * same settlement that the confirmation dialog and results use. */
export function battleReadout(b: Battle, scout: Scout | null, live: Live | null) {
  const view = scout ?? live;
  const { modeLabel, name, mode } = view ?? battleModeInfo(b);
  const kinds = view?.loot.map((row) => row.kind) ?? [];
  let content = '';
  if (b.ladder && !b.ladder.casual) content = stakes(b.ladder, !!live);
  else if (b.trial)
    content = `<small class="practice-note">TH13 · ${html(campaignStage(b.index, b.catalog).name)}<br>Army provided · No loot</small>`;
  else if (b.practice)
    content =
      '<small class="practice-note">Your village and army are safe.<br>No loot or trophies at stake.</small>';
  else if (kinds.length)
    content = `<div class="loot-bars">
    <div class="loot-head"><span>${html(labels.available)}</span>${live ? '<span>Keep now</span>' : ''}</div>
    ${kinds.map((k) => lootRow(k, !!live)).join('')}
  </div>
  <small class="loot-capacity-note" ${live ? 'data-live-overflow' : ''} hidden></small>
  ${b.ladder?.casual && !live ? '<small class="scout-mode-note">No trophy changes</small>' : ''}
  ${mode === 'provided' ? '<small class="scout-mode-note">Your army stays home</small>' : ''}`;
  return {
    enemy: `<div class="battle-enemy"><span class="eyebrow">${html(modeLabel)}</span><h2>${html(name)}</h2>${content}</div>`,
    wallet: kinds.length ? `<div class="attack-wallet">${kinds.map(storage).join('')}</div>` : '',
  };
}

function patchStorage(top: HTMLElement, m: GameModel, kind: CampaignResource, keep: number) {
  const meter = top.querySelector<HTMLElement>(`[data-attack-storage="${kind}"]`);
  if (!meter) return;
  // Loot has not been deposited yet. Never credit overflow or cap an already
  // overfilled home balance.
  const amount = m.state[kind] + keep;
  const view = capacityPresentation(amount, m.resourceCap(kind));
  const key = `${view.amount}/${view.limit}`;
  if (meter.dataset.balance === key) return;
  meter.dataset.balance = key;
  meter.dataset.state = view.state;
  const description = `${n(view.amount)} ${GEM_TEXTS[kind]} if ended now · ${view.limit ? `Capacity ${n(view.limit)}` : 'No storage'}`;
  meter.title = description;
  meter.setAttribute('aria-valuemax', String(view.limit));
  meter.setAttribute('aria-valuenow', String(view.meterValue));
  meter.setAttribute('aria-valuetext', description);
  meter.querySelector<HTMLElement>('i')!.style.clipPath = `inset(0 0 0 ${100 - view.percent}%)`;
  setText(meter.querySelector('b'), n(view.amount));
}

export function patchBattleReadout(top: HTMLElement, model: GameModel, view: Scout | Live) {
  if ('ladderDelta' in view && view.ladderDelta !== undefined)
    setText(
      top.querySelector('[data-live-ladder]'),
      `If ended now: ${signedTrophies(view.ladderDelta)} trophies`,
    );
  if (!view.loot.length) return;
  let limited = false;
  for (const row of view.loot) {
    const item = top.querySelector<HTMLElement>(`.loot-row.${row.kind}`);
    if (!item) continue;
    const name = GEM_TEXTS[row.kind];
    let description: string;
    if ('remaining' in row) {
      setText(item.querySelector('[data-loot]'), n(row.remaining));
      setText(item.querySelector('[data-live-loot-keep]'), n(row.keep));
      if (item.dataset.liveLootTaken !== String(row.taken))
        item.dataset.liveLootTaken = String(row.taken);
      if (item.dataset.liveLootLost !== String(row.lost))
        item.dataset.liveLootLost = String(row.lost);
      description = `${name}: ${n(row.remaining)} remaining, ${n(row.taken)} removed, ${n(row.keep)} can be kept if ended now${row.lost ? `, ${n(row.lost)} lost to storage limits` : ''}`;
      limited ||= (model.battle?.lootRoom?.[row.kind] ?? row.total) < row.total;
      patchStorage(top, model, row.kind, row.keep);
    } else {
      setText(item.querySelector('[data-loot]'), n(row.available));
      if (item.dataset.scoutLootFit !== String(row.maxFits))
        item.dataset.scoutLootFit = String(row.maxFits);
      description = `Maximum fitting loot: ${n(row.maxFits)} ${name} of ${n(row.available)} available`;
      limited ||= row.excess > 0;
      patchStorage(top, model, row.kind, 0);
    }
    if (item.title !== description) {
      item.title = description;
      item.setAttribute('aria-description', description);
    }
  }
  const warning = top.querySelector<HTMLElement>('.loot-capacity-note');
  if (warning) {
    const lost = 'lost' in view && view.lost;
    const hide = !limited && !lost;
    if (warning.hidden !== hide) warning.hidden = hide;
    setText(
      warning,
      lost
        ? 'Excess loot lost · keep shown'
        : 'lost' in view
          ? 'Storage limited · keep capped'
          : 'Storage limited · excess loot lost.',
    );
  }
}
