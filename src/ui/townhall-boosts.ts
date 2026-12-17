import { TOWN_HALL_BOOST_MULTIPLIER, townHallBoosts } from '../game/leagues';
import { formatTime } from '../game/model';
import { assets, labels } from '../../reference/hud/townhall-boosts-19.json';
import { button, html } from './menu-controls';
import { projectTime } from './project-time';

const kinds = Object.keys(labels) as (keyof typeof labels)[];

export function hallBoostTiles(tier: number, active?: { end: number; now: number }) {
  const hours = townHallBoosts(tier);
  if (!hours?.stars || (active && active.end <= active.now)) return '';
  const duration = active
    ? `<b data-boost-end="${active.end}">${formatTime((active.end - active.now) / 1000)}</b>`
    : projectTime(hours.stars * 3600);
  const tiles = kinds
    .filter((kind) => hours[kind])
    .map((kind) =>
      button(
        `hall-boost-info:${kind}`,
        `<img src="/${assets[kind].path}" alt=""><span>${html(labels[kind].name)}</span>`,
        'hall-boost-tile',
        `aria-expanded="false" aria-controls="hall-boost-explanation"`,
      ),
    );
  return `<section class="hall-boosts" data-hall-boosts="${active ? 'active' : 'preview'}">
    <h3>${active ? 'Active boosts' : 'Upgrade boosts'} <span>${duration}</span></h3>
    <div class="hall-boost-row">${tiles.join('')}</div>
    <p id="hall-boost-explanation" role="status" hidden></p>
  </section>`;
}

export function toggleHallBoost(root: HTMLElement, key: string) {
  const kind = kinds.find((k) => k === key);
  const note = root.querySelector<HTMLElement>('#hall-boost-explanation');
  if (!kind || !note) return;
  const target = root.querySelector<HTMLButtonElement>(`[data-action="hall-boost-info:${kind}"]`);
  if (!target) return;
  const open = target.getAttribute('aria-expanded') !== 'true';
  root.querySelectorAll('.hall-boost-tile').forEach((tile) => {
    tile.setAttribute('aria-expanded', String(open && tile === target));
  });
  note.hidden = !open;
  note.textContent = open
    ? labels[kind].info.replace('<starbonus>', String(TOWN_HALL_BOOST_MULTIPLIER))
    : '';
  if (open) note.scrollIntoView({ block: 'nearest' });
}
