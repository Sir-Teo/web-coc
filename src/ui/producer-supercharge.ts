import { labels } from '../../reference/hud/producer-supercharge.json';
import { BUILDINGS, producedResource } from '../game/data';
import { collectorProduction, isCollector } from '../game/collector-production';
import { shieldTime } from '../game/magic-shield';
import type { Building, GameModel } from '../game/model';
import { buildingMaxHp, superchargeCount, superchargeQuote } from '../game/native-supercharge';

const amount = (n: number) => n.toLocaleString('en-US').replaceAll(',', '\u00a0');
const art = '/assets/hud-native/';

export function producerChargeReview(m: GameModel, b: Building, portrait: string, page: 'stats' | 'details', help: boolean) {
  const producer = b.kind;
  if (!isCollector(producer)) return '';
  const current = b.supercharge ?? 0, quote = superchargeQuote(b.kind, current);
  if (!quote) return '';
  const name = BUILDINGS[b.kind].name;
  if (help) return `<div class="modal-backdrop ci-backdrop"><section class="modal small-modal charge-help-dialog" role="dialog" aria-modal="true" aria-labelledby="charge-help-title">
    <header class="modal-header"><h2 id="charge-help-title">${labels.helpTitle}</h2><button class="ci-close" data-action="close" aria-label="Close help"></button></header>
    <div class="modal-body"><img src="${art}producer-charge-on.webp" alt=""><p>${labels.help1}</p><p>${labels.help2.replace('\\n', ' ')}</p><p>${labels.help3}</p></div>
  </section></div>`;
  const title = labels.title.replace('<object>', name).replace('<number>', String(quote.charge))
    .replace('<c00ffff>', '<span>').replace('</c>', '</span>');
  const max = superchargeCount(b.kind), resource = producedResource(b.kind)!;
  const kind = resource === 'dark' ? 'dark_elixir' : resource;
  const levels = [current, quote.charge, max].map(charge => ({
    ...collectorProduction(producer, b.level, charge),
    hp: buildingMaxHp({ ...b, supercharge: charge }),
  }));
  const stats = [
    ['Hitpoints', 'hp', 'info-hp'],
    ['Production Rate: per hour', 'perHour', 'charge-review-rate-' + kind],
    ['Capacity', 'capacity', 'charge-review-capacity-' + kind],
  ] as const;
  const tiles = stats.map(([label, key, icon]) => {
    const [before, after, maximum] = levels.map(level => level[key]);
    const delta = after - before;
    return `<div class="ci-tile ci-meter-tile charge-stat${delta ? ' improved' : ''}"><dt><img src="${art}${icon}.webp" alt="">${label}</dt>
      <dd>${amount(before)}${delta ? ` <strong>+ ${amount(delta)}</strong>` : ''}</dd>
      <i class="ci-meter" aria-hidden="true"><i style="width:${100 * after / maximum}%"><i style="width:${100 * before / after}%"></i></i></i></div>`;
  }).join('');
  const details = stats.map(([label, key]) => `<tr><th scope="row">${label}</th><td>${amount(levels[0][key])}</td><td>${amount(levels[1][key])}</td></tr>`).join('');
  const bolts = Array.from({ length: max }, (_, i) => `<img alt="" src="${art}producer-charge-${i < quote.charge ? 'on' : 'off'}.webp">`).join('');
  const busy = m.busy >= m.builders;
  return `<div class="modal-backdrop ci-backdrop"><section class="native-info-window charge-review" role="dialog" aria-modal="true" aria-labelledby="charge-title">
    <header class="ci-head"><h2 id="charge-title">${title}</h2><div aria-hidden="true" class="ci-progress"><i style="width:100%"></i></div>
      <div class="charge-review-bolts" aria-label="Charge ${quote.charge} of ${max}">${bolts}</div><button class="ci-close" data-action="close" aria-label="Close"></button></header>
    <div class="ci-preview"><div class="ci-field"><img src="${portrait}" alt="Level ${b.level} ${name}"></div></div>
    <div class="ci-well"><div class="ci-content">${page === 'stats' ? `<dl class="ci-tiles">${tiles}</dl>` :
      `<p>${BUILDINGS[b.kind].description}</p><table><thead><tr><th>Stat</th><th>Current</th><th>Charge ${quote.charge}</th></tr></thead><tbody>${details}</tbody></table>`}</div>
      <div class="ci-pages" role="group" aria-label="Information pages">
        <button data-action="charge-page:stats" aria-label="Supercharge stats" aria-pressed="${page === 'stats'}"><img src="${art}producer-charge-on.webp" alt=""></button>
        <button data-action="charge-page:details" aria-label="Supercharge details" aria-pressed="${page === 'details'}"><img src="${art}info-bars.webp" alt=""></button>
      </div></div>
    <button class="charge-review-hint" data-action="charge-help" aria-label="About Supercharges">${labels.hint}</button>
    <footer class="charge-review-footer">${busy ? '<small role="status">All builders are busy.</small>' : ''}
      <button class="charge-review-confirm" data-action="charge-commit:${b.id},${quote.charge}" aria-label="Confirm Supercharge for ${amount(quote.cost)} ${quote.resource}"${busy ? ' disabled' : ''}>
        <b>${labels.confirm}</b><span>${amount(quote.cost)} <img src="${art}shop-${quote.resource}.webp" alt=""></span></button>
      <div class="charge-review-time"><small>${labels.time}</small><b>${shieldTime(quote.seconds * 1000)}</b></div>
    </footer></section></div>`;
}
