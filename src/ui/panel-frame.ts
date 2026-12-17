import { attackTab, attackTabs, attackTitle, type AttackNavigation } from './attack-menu';
import { armyNavigation } from './army-navigation';
import { stopUpgradeActions } from './building-cancellation';
import { chargeBolts } from './building-menu';
import type { UpgradeReview } from './upgrade-window';
import { button, closeButton, html } from './menu-controls';
import { PANELS, type PanelId, type PanelText } from './panel-catalog';
import { villageArt, villageIcon } from './village-controls';

// A dedicated panel keeps its own title and navigation geometry. The
// remaining full windows share the APK popup template and its action slots.
type WindowFrame = 'template' | 'profile' | 'guide' | 'painted' | 'custom';

function windowFrame(id: PanelId): WindowFrame {
  switch (id) {
    case 'achievements':
      return 'profile';
    case 'help':
      return 'guide';
    case 'magic-items':
    case 'shortfall':
    case 'treasure':
    case 'work-potion':
    case 'research-review':
    case 'castle-repair':
    case 'bonus-info':
    case 'bonus-tiers':
    case 'treasury':
    case 'change-name':
    case 'deployment-size':
    case 'settings':
    case 'speedup':
    case 'building-upgrade':
    case 'info':
    case 'layouts':
    case 'battle-log':
      return 'painted';
    case 'trader':
    case 'trader-equipment':
    case 'build-filter':
    case 'league-guide':
    case 'starter':
    case 'crafting':
    case 'helpers':
    case 'progression':
    case 'campaign-scout':
    case 'practice-cargo':
    case 'import-confirm':
    case 'buildings':
    case 'restore-army':
    case 'recipe-confirm':
    case 'merge-details':
    case 'merge-confirm':
    case 'troop-info':
    case 'spell-info':
    case 'squad-info':
    case 'roster-info':
      return 'template';
    default:
      return 'custom';
  }
}

interface FrameOptions {
  parent?: PanelId;
  attack?: AttackNavigation;
  tabs?: string;
  applying: boolean;
  upgrade?: UpgradeReview;
  decision?: { title?: string; confirm: string };
  /** Undefined when the laboratory has no filterable catalog. */
  filterOpen?: boolean;
}

export function panelFrame(id: PanelId, body: string, text: PanelText, options: FrameOptions) {
  const { title, badge, description, section } = PANELS[id];
  const resolve = (label: typeof title) => html(typeof label === 'string' ? label : label(text));
  // Interpret only the package's cyan charge annotation after escaping all dynamic text.
  const heading =
    id === 'building-upgrade'
      ? resolve(title).replace(
          /&lt;c00ffff&gt;([^&]+)&lt;\/c&gt;/,
          '<span class="charge-title">$1</span>',
        )
      : resolve(options.decision?.title ?? title);
  const { parent, applying, filterOpen } = options;
  const review = options.upgrade;
  const markers =
    id === 'building-upgrade' && review?.charge
      ? chargeBolts(review.kind, review.charge - 1, 'charge-progress')
      : '';
  const unitInfo = id === 'squad-info' || id === 'troop-info' || id === 'spell-info' || id === 'roster-info';
  const backLabel = parent && `Back to ${parent === 'campaign' && options.attack
    ? html(attackTitle[options.attack.page])
    : resolve(PANELS[parent].title)}`;
  const back = backLabel
    ? button(
        'panel-back',
        unitInfo
          ? ''
          : `<svg aria-hidden="true" viewBox="0 0 32 32">
        <path d="M2 16 16 2V10H29V22H16V30Z"/>
      </svg>`,
        'frame-button panel-back-btn',
        `aria-label="${backLabel}" title="${backLabel}"`,
      )
    : '';
  const filter =
    filterOpen === undefined
      ? ''
      : button(
          'research-filter',
          villageIcon('filter'),
          'frame-button research-filter-btn',
          `aria-label="Filter research" aria-expanded="${filterOpen}" title="Filter research"`,
        );
  const log =
    id === 'campaign' && options.attack?.page === 'trail'
      ? button('campaign-view:list',villageArt('hud-native/campaign.png'),'frame-button campaign-log','aria-label="Open campaign list" title="Campaign"')
      : id === 'campaign' && options.attack?.page !== 'battle'
      ? button(
          'campaign-log',
          villageIcon('log'),
          'frame-button campaign-log',
          'aria-label="Battle log" title="Battle log"',
        )
      : '';
  const close = closeButton(
    'dialog',
    id === 'surrender'
      ? ' aria-description="Keep fighting without ending the battle"'
      : id === 'import-confirm' && applying
        ? ' disabled aria-busy="true"'
        : '',
  );
  const footer =
    id === 'stop-upgrade'
      ? stopUpgradeActions()
      : id === 'super-stop' ||
          id === 'charge-effect' ||
          id === 'object-decision' ||
          id === 'edit-save' ||
          id === 'edit-discard' ||
          id === 'edit-collect'
        ? `<footer>${button('close', 'Cancel', 'decision-no')}${options.decision?.confirm ?? ''}</footer>`
        : '';
  const variant =
    id === 'campaign'
      ? ' campaign-modal'
      : id === 'surrender'
        ? ' small-modal'
        : id === 'blacksmith'
          ? ' blacksmith-modal'
          : '';
  if (id === 'battle-info' || id === 'ranked-info') {
    return `<div class="modal-backdrop">
      <section class="modal guide-window" data-panel="${id}" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-description">
        <div class="guide-sheet">
          <header>${back}<h1 id="modal-title">${heading}</h1>${close}</header>
          ${body}
        </div>
      </section>
    </div>`;
  }
  if (id === 'army-presets' || id === 'cookbook') {
    return `<div class="modal-backdrop">
      <section class="modal training-window" data-panel="${id}" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-description">
        <header class="modal-header">
          <div hidden><small class="window-location">${html(section)}</small>
            <h1 id="modal-title">${heading}</h1><p id="modal-description">${resolve(description)}</p></div>
          ${armyNavigation(id)}
        </header>${body}
      </section>
    </div>`;
  }
  if (id === 'campaign' && options.attack) {
    const { page } = options.attack;
    return `<div class="modal-backdrop">
      <section class="modal campaign-modal" data-panel="campaign" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-description">
        <header class="modal-header attack-header">
          <div hidden><h1 id="modal-title">${html(attackTitle[page])}</h1><p id="modal-description">${resolve(description)}</p></div>
          ${back}${attackTabs(options.attack)}${log}${close}
        </header>
        <div id="attack-content" role="tabpanel" aria-labelledby="attack-tab-${attackTab(page)}">${body}</div>
      </section>
    </div>`;
  }
  const emblem = unitInfo
    ? ''
    : `<span class="panel-badge">${typeof badge === 'string' ? villageIcon(badge) : villageArt(badge.src)}</span>`;
  return `<div class="modal-backdrop">
    <section class="modal${variant}" data-panel="${id}" data-frame="${windowFrame(id)}" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-description">
      <header class="modal-header">
        ${back}${emblem}
        <div class="panel-heading">
          ${unitInfo ? '' : `<small class="window-location">${html(section)}</small>`}
          <h1 id="modal-title">${heading}</h1>
          <p ${unitInfo ? 'hidden ' : ''}id="modal-description">${resolve(description)}</p>
        </div>
        ${options.tabs ?? ''}${markers}${filter}${log}${footer ? '' : close}
      </header>${body}${footer}
    </section>
  </div>`;
}
