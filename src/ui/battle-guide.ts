import guide from '../../reference/hud/battle-guides-19.json' with { type: 'json' };
import controls from '../../reference/hud/battle-controls-19.json' with { type: 'json' };
import type { GameModel } from '../game/model';
import { button, html, n } from './menu-controls';
import { slot } from './map-layout';

const { guides, assets } = guide;
type Mode = keyof typeof guides;
export function validGuidePage(panel: string | null, page: number) {
  const count =
    panel === 'battle-info'
      ? guides.battle.pages.length
      : panel === 'ranked-info'
        ? guides.ranked.pages.length
        : 0;
  return Number.isInteger(page) && page >= 0 && page < count;
}

export function battleGuide(mode: Mode, index: number, m: GameModel) {
  const { pages, slots } = guides[mode];
  const page = pages[index];
  const tabs = pages
    .map(({ label }, i) => {
      const key = i === index ? 'selected' : 'deselected';
      const point =
        'tab_4' in slots && i === 3 ? slots.tab_4 : [slots.tab_1, slots.tab_2, slots.tab_3][i];
      const position = slot(assets.window.source.bounds, assets[key].source.bounds, point);
      return button(
        `guide-page:${i}`,
        html(label),
        'guide-page',
        `aria-pressed="${i === index}" aria-controls="guide-content" style="${position};background-image:url('/${assets[key].path}')"`,
      );
    })
    .join('');
  const imageKey = page.key as keyof typeof assets;
  const plate = (mode === 'ranked' ? assets.ranked : assets[imageKey]).source.bounds;
  const art = (layer: keyof typeof assets) => {
    const asset = assets[layer];
    return `<img alt="" src="/${asset.path}" style="${slot(plate, asset.source.bounds)}">`;
  };
  const lines = page.lines
    .map(
      (row) =>
        `<div class="guide-row" style="${slot(page.bounds, row.plate)}">
      <p style="${slot(row.plate, row.bounds)}">${html(row.text)}</p>
    </div>`,
    )
    .join('');
  const cost = controls.attackCost[String(m.townhallLevel) as keyof typeof controls.attackCost];
  const note =
    mode === 'ranked'
      ? `Online tournaments are unavailable in this village. ${button('league-guide', 'View leagues', 'guide-leagues')}`
      : `Mobile search costs ${n(cost)} gold at Town Hall ${m.townhallLevel}. Local search is free. Shields and Revenge require online play.`;
  return `<nav class="guide-tabs" aria-label="${html(guides[mode].title)}">${tabs}</nav>
    <div id="guide-content" class="modal-body guide-content" aria-live="polite">
      <article data-guide-page="${page.key}">
        <div class="guide-illustration" style="${slot(page.bounds, plate)}">${mode === 'ranked' ? art('ranked') : ''}${art(imageKey)}</div>
        ${lines}
      </article>
    </div>
    <div class="guide-note" id="modal-description">${note}</div>`;
}
