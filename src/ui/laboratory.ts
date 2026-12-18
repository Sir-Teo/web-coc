import { laboratoryFinishAt } from '../game/work-forecast';
import { isSquad, SQUAD_KEYS } from '../game/squads';
import { researchName } from '../game/laboratory';
import lab from '../../reference/hud/laboratory-19.json';
import { isSpellKind, TROOPS, type LabKind } from '../game/data';
import type { GameModel } from '../game/model';
import { superMinimum, superOriginal } from '../game/special-troops';
import { SPELL_ORDER, TROOP_ORDER, troopFamily } from './army-roster';
import { resource } from './icons';
import { button, html, n } from './menu-controls';
import { projectTime, remainingTime } from './project-time';
import { researchLimits, researchQuote, researchReview } from './research-queue';
import { benefitRows, researchBenefits } from './research-benefits';
import { rosterIcon, unitPortrait } from './roster-art';

type Quote = ReturnType<typeof researchQuote>;
const art = (key: keyof typeof lab.assets) => '/' + lab.assets[key].path;

function actions(kind: LabKind, q: Quote, review = false, countdown = '') {
  const name = html(researchName(kind));
  const price = review
    ? `<span class="research-action-label">Research</span> <span class="research-price">${resource(q.researchResource)} <span>${n(q.cost)}</span></span>`
    : `<span class="research-price"><img src="${art(q.researchResource === 'dark' ? 'dark_elixir' : 'elixir')}" alt=""><span>${n(q.cost)}</span></span>`;
  const label = q.active
    ? 'In progress'
    : q.max
      ? lab.labels.MAX_TROOP_LEVEL
      : q.unlockIssue
        ? 'Requires ' + html(q.unlockIssue.label)
        : q.gated
          ? 'Requires laboratory ' + q.requiredLab
          : price;
  const description = html(q.reason);
  const start = button(
    'research-start:' + kind,
    q.active
      ? `<span class="lab-countdown"><span data-lab-countdown>${countdown}</span><img src="${art('timer')}" alt=""></span>`
      : label,
    'game-btn lab-price ' + (q.disabled || q.short ? 'stone' : 'green'),
    `${q.disabled ? 'disabled' : ''} title="${description}" aria-description="${description}" aria-label="${q.priced ? `Research ${name}, ${n(q.cost)} ${q.currency}` : name + ', ' + label}"`,
  );
  if (!q.hammerCount) return start;
  const spell = isSpellKind(kind);
  const hammer = spell ? 'hammer-of-spells' : 'hammer-of-fighting';
  const instant = button(
    'hammer-research:' + kind,
    `<img src="/assets/magic-items-native/${hammer}.png" alt=""> ×${q.hammerCount}`,
    'game-btn blue lab-hammer',
    `aria-label="Upgrade ${name} instantly with the ${spell ? 'Hammer of Spells' : 'Hammer of Fighting'}"`,
  );
  return start + instant;
}

export function laboratoryReview(m: GameModel, kind: LabKind, finish: () => string) {
  const q = researchQuote(m, kind);
  const { rows } = researchBenefits(kind, q.level, q.nextLevel);
  return researchReview(
    m,
    kind,
    q,
    benefitRows(kind, rows),
    q.active ? finish() : actions(kind, q, true),
    unitPortrait(kind),
  );
}

function tile(m: GameModel, kind: LabKind, limits: ReturnType<typeof researchLimits>, countdown: string) {
  const name = html(researchName(kind));
  const family = isSquad(kind) ? 'squads' : isSpellKind(kind) ? 'spells' : troopFamily(kind);
  const identity = `class="training-card" data-research-kind="${kind}" data-research-family="${family}" data-research-name="${name}"`;
  const icon = `<img class="lab-unit" src="${rosterIcon(kind)}" loading="lazy" draggable="false" alt="">`;
  const heading = `<h3 tabindex="-1">${name.replace(' Spell', '')}</h3>`;
  if (!isSpellKind(kind) && !isSquad(kind)) {
    const base = superOriginal(kind);
    if (base) {
      const explanation = `Research ${html(TROOPS[base].name)} to upgrade this Super Troop. Boost requires level ${superMinimum(kind)} of the original troop.`;
      return `<article ${identity} data-research-state="derived" title="${explanation}">${heading}${icon}<p>Boost · L${superMinimum(kind)}<br>${html(TROOPS[base].name)}</p><span class="visually-hidden">${explanation}</span></article>`;
    }
  }
  const q = researchQuote(m, kind, limits);
  const level = q.active
    ? `RESEARCHING · L${q.level} → ${q.nextLevel}`
    : `LEVEL ${q.level} OF ${q.maximum}${q.max ? ' · MAX' : ' → ' + q.nextLevel}`;
  const { summary } = researchBenefits(kind, q.level, q.nextLevel);
  const duration = q.max ? '' : `${projectTime(m.researchSeconds(kind))} research · ${q.currency}`;
  const review = button(
    'research-review:' + kind,
    `${icon}<b>${q.level}</b>`,
    'lab-inspect',
    `aria-label="Review ${name}, level ${q.level}" aria-describedby="lab-description-${kind}" title="${html([name, duration, summary].filter(Boolean).join('\n'))}"`,
  );
  return `<article ${identity} data-research-state="${q.state}">
    ${heading}${review}
    <div id="lab-description-${kind}" class="visually-hidden">
      <span class="role-tag">${level}</span> ${duration}
      <span class="research-stats">${html(summary)}</span>
      <span data-research-reason>${html(q.reason)}</span>
    </div>
    ${actions(kind, q, false, countdown)}
  </article>`;
}

const filters = `<div class="research-filters">
  <label for="research-search">Find research<input id="research-search" type="text" inputmode="search" autocomplete="off" maxlength="64" placeholder="Troop, squad or spell"></label>
  <label for="research-family">Category<select id="research-family"><option value="all">All</option><option value="elixir">Elixir troops</option><option value="dark">Dark troops</option><option value="siege">Siege machines</option><option value="super">Super troops</option><option value="spells">Spells</option><option value="squads">Squads</option></select></label>
  ${button('research-filter-reset', 'Reset', 'game-btn stone', 'aria-label="Reset research filters"')}
  <small role="status" data-research-count></small></div>`;

function status(m: GameModel, finish: string, labLevel: number, countdown: string) {
  const r = m.state.research;
  const image = r ? unitPortrait(r.kind) : art('guide');
  const heading = r
    ? `${html(researchName(r.kind))} · Level ${m.researchLevel(r.kind) + 1}`
    : html(lab.labels.LABORATORY_HINT);
  const timer = r
    ? `<strong><img src="${art('timer')}" alt=""><span data-research>${countdown}</span></strong>`
    : '';
  return `<div class="research-banner">
    <img class="lab-illustration" src="${image}" alt="">
    <div class="lab-message"><span>LABORATORY LEVEL ${labLevel}</span>
      <h2>${heading}</h2>${timer}
      ${!r ? '<p>Tap a portrait to review the upgrade or tap its price to research.</p>' : ''}
      ${m.laboratory?.upgradeEnd ? `<p class="facility-research-note">Upgrading to level ${labLevel + 1}. Research remains available at level ${labLevel}.</p>` : ''}
    </div>
    ${r ? `<div class="research-status">${finish}</div>` : ''}
  </div>`;
}

export function laboratoryCatalog(m: GameModel, filterOpen: boolean, finish: string, limits = researchLimits(m)) {
  const countdown = m.state.research ? remainingTime((laboratoryFinishAt(m) - m.clock) / 1000) : '';
  const wallet = (kind: 'elixir' | 'dark' | 'gems', title: string) =>
    `<span aria-label="${title}">${resource(kind)}<b data-resource="${kind}">${n(m.state[kind])}</b></span>`;
  const arrow = (side: 'next' | 'previous') =>
    button(
      'lab-page:' + side,
      '',
      'lab-arrow',
      `aria-label="Show ${side} upgrades" aria-controls="lab-units"`,
    );
  return `${filterOpen ? filters : ''}
  <div class="modal-body research-body">
    ${status(m, finish, limits.lab, countdown)}
    <div class="lab-shelf">
      ${arrow('previous')}
      <div class="research-grid" id="lab-units" role="group" aria-label="Research upgrades">
        ${[...TROOP_ORDER, ...SPELL_ORDER, ...(m.townhallLevel >= 8 ? SQUAD_KEYS : [])].map((kind) => tile(m, kind, limits, countdown)).join('')}
        <p class="research-empty" hidden>No matching research. Change your search or reset the filters.</p>
      </div>
      ${arrow('next')}
    </div>
  </div>
  <footer class="research-wallet">${wallet('elixir', 'Elixir')}${wallet('dark', 'Dark elixir')}${wallet('gems', 'Gems')}</footer>`;
}

// The shelf sizes each page to its visible columns plus the gap before the next page.
export function moveLabPage(root: HTMLElement, direction: 1 | -1) {
  const grid = root.querySelector<HTMLElement>('.research-grid');
  if (!grid) return;
  grid.scrollLeft += direction * (grid.clientWidth + parseFloat(getComputedStyle(grid).columnGap));
}

export function updateLabPages(root: HTMLElement) {
  const grid = root.querySelector<HTMLElement>('.research-grid');
  if (!grid) return;
  const { scrollLeft, scrollWidth, clientWidth } = grid;
  const prev = grid.previousElementSibling as HTMLButtonElement;
  const next = grid.nextElementSibling as HTMLButtonElement;
  const first = scrollLeft <= 1;
  const last = scrollLeft + clientWidth >= scrollWidth - 1;
  if (prev.disabled !== first) prev.disabled = first;
  if (next.disabled !== last) next.disabled = last;
}
