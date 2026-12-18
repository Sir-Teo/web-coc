import { buildingFinishAt, heroFinishAt } from '../game/work-forecast';
import { constructionTime } from '../game/building-timer';
import queue from '../../reference/builder-menu/queue-19.json';
import {
  BUILDER_MENU_TEXTS as texts,
  builderOptionKey,
  type BuilderJob,
  type BuilderOption,
  type builderMenu,
} from '../game/builder-menu';
import { BUILDINGS, buildPrice } from '../game/data';
import { GEM_TEXTS } from '../game/gem-costs';
import { formatTime, type GameModel } from '../game/model';
import { button, html, n } from './menu-controls';
import { queuePotion } from './work-potions';
import { projectTime } from './project-time';

export const queueArt = (key: keyof typeof queue.assets) =>
  `<img src="/${queue.assets[key].path}" alt="" draggable="false">`;

export const queueSection = (id: string, title: string, rows: string[], fallback: string) =>
  `<h3>${html(title)}</h3>${rows.length ? `<ul class="builder-list" data-builder-section="${id}">${rows.join('')}</ul>` : `<p class="builder-idle">${html(fallback)}</p>`}`;

// Passive ticks advance countdowns without changing prices. Helpers can also
// shorten a deadline between structural edits, so track the active jobs separately.
export function watchBuilderQueue(m: GameModel, { jobs }: ReturnType<typeof builderMenu>) {
  const state = m.state;
  const { buildings, gold, elixir, dark, gems } = state;
  const count = buildings.length;
  const revision = m.structuralRevision;
  const potions = m.magicItemCount('builder-potion');
  const boost = state.boosts?.builders?.end;
  const checks = jobs.map((job) => {
    const building = job.hero ? undefined : buildings.find((b) => b.id === job.id);
    const owner = job.hero ? m.heroProgress(job.hero) : building;
    let deadline = owner?.upgradeEnd;
    return () => {
      if (!owner?.upgradeEnd) return false;
      if (owner.upgradeEnd === deadline) return true;
      // Boosted ticks shorten the work deadline while the predicted
      // finish stays fixed. Only a changed estimate needs a new ordering.
      const finish = job.hero
        ? heroFinishAt(m, job.hero, owner.upgradeEnd)
        : building && buildingFinishAt(m, building);
      if (finish !== job.end) return false;
      deadline = owner.upgradeEnd;
      return true;
    };
  });
  return {
    jobs,
    current(model: GameModel) {
      return model.state === state && model.structuralRevision === revision &&
        state.buildings === buildings && buildings.length === count &&
        gold === state.gold && elixir === state.elixir && dark === state.dark &&
        gems === state.gems && potions === model.magicItemCount('builder-potion') &&
        boost === state.boosts?.builders?.end &&
        checks.every((current) => current());
    },
  };
}

export function workerCounter(m: GameModel) {
  const builders = m.builders;
  const busy = m.busy;
  const free = Math.max(0, builders - busy);
  const state = free === 0 ? 'busy' : free < builders ? 'working' : 'free';
  const available = m.state.research ? 0 : 1;
  return `<div class="worker-counter">
    ${
      m.laboratory || m.state.research
        ? button(
            'research-queue',
            queueArt('researcher') + `<b>${available}/1</b>`,
            'researcher-count',
            `data-researcher-state="${available ? 'free' : 'busy'}" aria-label="Researcher: ${available} of 1 free" title="Laboratory research" aria-haspopup="dialog"`,
          )
        : ''
    }
    ${button(
      'builders',
      queueArt('worker') + `<b>${free}/${builders}</b>`,
      'worker-count',
      `data-builder-state="${state}" aria-label="Builders: ${free} of ${builders} free" title="${free} of ${builders} builders free" aria-haspopup="dialog"`,
    )}
    ${
      m.countOf('builder') < m.maxCount('builder')
        ? button(
            'buy-builder',
            queueArt('plus'),
            'worker-plus',
            'aria-label="More builders" title="More builders"',
          )
        : ''
    }
  </div>`;
}

export function builderJobProgress(m: GameModel, job: BuilderJob) {
  const item = job.hero ? m.heroProgress(job.hero) : m.state.buildings.find((b) => b.id === job.id);
  if (!item?.upgradeEnd || item.upgradeStart === undefined) return null;
  const elapsed = m.clock - item.upgradeStart;
  return Math.round(
    Math.max(0, Math.min(100, (elapsed * 100) / Math.max(1, item.upgradeEnd - item.upgradeStart))),
  );
}

export function builderTime(m: GameModel, job: BuilderJob) {
  const seconds = Math.ceil((job.end - m.clock) / 1000);
  return job.hero ? formatTime(seconds) : constructionTime(seconds);
}

// The queue is already sorted by finish. Avoid a second inventory scan and
// a second simulation of every Apprentice shift for the potion summary.
function nextFinish(m: GameModel, jobs: BuilderJob[]) {
  if (!jobs.length || !m.boostLeft('builders')) return '';
  return `<span class="boosted-finish">${jobs.length > 1 ? 'Next job' : 'Finishes'} in <b data-next-builder-finish>${builderTime(m, jobs[0])}</b></span>`;
}

function jobRow(m: GameModel, job: BuilderJob) {
  const building = job.hero ? undefined : m.state.buildings.find((b) => b.id === job.id);
  const label = building?.constructing ? `Construction · Level ${building.level}` : job.detail;
  const progress = builderJobProgress(m, job);
  const timer = job.hero ? `data-hero-timer="${job.hero}"` : `data-upgrade="${job.id}"`;
  const left = builderTime(m, job);
  const key = job.hero ? 'hero:' + job.hero : 'building:' + job.id;
  const action = job.hero ? 'hero-builder-job:' + job.hero : 'select-building:' + job.id;
  return `<li>${button(
    action,
    `<span class="builder-option-main"><b>${building?.improving === 'supercharge' ? queueArt('bolt') : ''}${html(job.name)}</b><small>${html(label)}</small></span>
    <span class="builder-option-facts"><em ${timer}>${left}</em>${
      progress === null
        ? ''
        : `<progress max="100" value="${progress}" data-builder-progress aria-label="${html(job.name)} ${html(label)} progress"></progress>`
    }</span>`,
    'builder-option working',
    `data-builder-job="${key}" aria-label="${html(job.name)}, ${html(label)}, ${left} left" aria-description="${job.hero ? 'Open this hero in the Hero Hall.' : 'Locate this active job in your village.'}"`,
  )}</li>`;
}

function optionRow(o: BuilderOption) {
  const currency = o.resource === 'gems' ? 'Gems' : GEM_TEXTS[o.resource];
  const name = html(BUILDINGS[o.kind].name);
  const level = o.charge
    ? 'Supercharge ' + o.charge
    : o.level
      ? `Level ${o.level} → ${o.level + 1}`
      : 'New construction';
  const missing = `Need ${n(o.missing)} ${currency}`;
  const state =
    o.state === 'storage'
      ? 'Storage too small'
      : o.state === 'builders'
        ? 'Waiting for a builder' + (o.missing ? ' · ' + missing : '')
        : o.state === 'resources'
          ? missing
          : 'Ready to start';
  const price = n(o.cost);
  const costIcon =
    o.resource === 'gems'
      ? '<img src="/assets/shop-native/v19/price-gems.png" alt="">'
      : queueArt(o.resource === 'dark' ? 'dark_elixir' : o.resource);
  const count = o.ids.length > 1 ? ` ×${o.ids.length}` : '';
  const duration = projectTime(o.seconds);
  const description = o.ids.length
    ? 'Locate the building in your village.'
    : 'Open this building in the Shop.';
  return `<li>${button(
    'builder-option:' + builderOptionKey(o),
    `<span class="builder-option-main"><b>${o.charge ? queueArt('bolt') : ''}${name}${count}</b>
      <small>${level} · ${duration}</small>
      ${o.state === 'ready' ? '' : `<small class="builder-option-status">${html(state)}</small>`}</span>
    <span class="builder-option-facts"><em class="${o.affordable ? '' : 'short'}">${costIcon}${price}</em></span>`,
    'builder-option',
    `data-builder-option data-builder-state="${o.state}" aria-label="${name}${count}: ${level}, ${price} ${currency}, ${duration}, ${html(state)}" aria-description="${description}" title="${price} ${currency} · ${html(state)}"`,
  )}</li>`;
}

export function builderQueue(m: GameModel, menu: ReturnType<typeof builderMenu>) {
  const builders = m.builders;
  const busy = m.busy;
  const free = Math.max(0, builders - busy);
  const count = m.countOf('builder'),
    limit = m.maxCount('builder');
  const { cost } = buildPrice('builder', count);
  const need = Math.max(0, cost - m.state.gems);
  const hutNote =
    count < limit
      ? `${cost ? n(cost) + ' Gems' : 'Free'} · ${count}/${limit} huts${need ? ' · Need ' + n(need) + ' more' : ''}`
      : `${count}/${limit} huts owned`;
  return `<div class="modal-body work-queue builder-menu">
    <div class="builder-overview" data-builder-availability="${free === 0 ? 'busy' : free === builders ? 'free' : 'working'}">
      <span><b>${free} / ${builders}</b> builders free</span>
      <small>${busy ? `${busy} ${busy === 1 ? 'job' : 'jobs'} in progress` : texts.idle}</small>
    </div>
    ${queuePotion(m, 'builders', !!menu.jobs.length, nextFinish(m, menu.jobs))}
    ${queueSection(
      'jobs',
      texts.inProgress,
      menu.jobs.map((j) => jobRow(m, j)),
      builders ? 'All builders are free.' : 'No builders are available.',
    )}
    ${queueSection('suggested', texts.suggested, menu.suggested.map(optionRow), menu.other.length ? 'No affordable building upgrades right now.' : 'No available building-level upgrades or construction.')}
    ${queueSection('other', texts.other, menu.other.map(optionRow), 'No other building-level options.')}
    <div class="builder-directory-entry">
      ${button('buildings', 'Browse all buildings', 'game-btn blue')}
      ${button('builder-hut', `<span>${count < limit ? 'More builders' : 'Builder huts'}<small>${hutNote}</small></span>`, 'game-btn green', `aria-label="Builder huts in the Shop" aria-description="${html(hutNote)}"`)}
    </div></div>`;
}
