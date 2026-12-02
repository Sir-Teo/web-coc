import { labels } from '../../reference/hud/producer-info.json';
import { producedResource } from '../game/data';
import { collectorProduction, type CollectorKind } from '../game/collector-production';
import { buildingMaxHp } from '../game/native-supercharge';

export const producerAmount = (n: number) => n.toLocaleString('en-US').replaceAll(',', '\u00a0');

export function productionStats(kind: CollectorKind, level: number, charge = 0) {
  return { ...collectorProduction(kind, level, charge), hp: buildingMaxHp({ kind, level, supercharge: charge }) };
}

type Stats = ReturnType<typeof productionStats>;

/** Both upgrade types compare the same simulation rows. Info displays only the current value. */
export function producerStats(kind: CollectorKind, before: Stats, next: Stats | undefined, max: Stats, showGains: boolean) {
  const resource = producedResource(kind);
  const suffix = resource === 'dark' ? 'dark_elixir' : resource;
  const fields = [
    [labels.hp, 'hp', 'info-hp'],
    [labels.rate, 'perHour', 'charge-review-rate-' + suffix],
    [labels.capacity, 'capacity', 'charge-review-capacity-' + suffix],
  ] as const;
  const tiles = fields.map(([template, key, icon]) => {
    const value = before[key];
    const after = showGains && next ? next[key] : value;
    const delta = after - value;
    const label = template.replace('<number>', '').replace(/\s+/g, ' ').trim();
    const display = producerAmount(value) + (delta ? ' + ' + producerAmount(delta) : '');
    return `<div class="ci-tile ci-meter-tile charge-stat${delta ? ' improved' : ''}"><dt><img src="/assets/hud-native/${icon}.webp" alt="">${label}</dt>
      <dd style="--value-characters:${display.length}">${producerAmount(value)}${delta ? ` <strong>+ ${producerAmount(delta)}</strong>` : ''}</dd>
      <i class="ci-meter" aria-hidden="true"><i style="width:${Math.min(100, 100 * after / max[key])}%"><i style="width:${100 * value / after}%"></i></i></i></div>`;
  }).join('');
  const rows = fields.map(([template, key]) => {
    const label = template.split(':')[0];
    const unit = key === 'perHour' ? ' / hour' : '';
    return `<tr><th scope="row">${label}</th><td>${producerAmount(before[key])}${unit}</td>${next ? `<td>${producerAmount(next[key])}${unit}</td>` : ''}</tr>`;
  }).join('');
  return { tiles, rows };
}
