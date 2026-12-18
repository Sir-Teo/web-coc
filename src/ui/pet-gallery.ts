import { buildingFinishAt } from '../game/work-forecast';
import data from '../../reference/hud/pet-house-19.json';
import { formatTime, type GameModel } from '../game/model';
import { HERO_KINDS, HERO_SOURCE, PET_DISPLAY, type PetKind } from '../game/native-hero-data';
import { resource } from './icons';
import { button, html, n } from './menu-controls';
import { potionControl } from './work-potions';
import { petAssignmentView, type petHouseView } from './pet-house';
import { heroRosterIcon, petRosterIcon } from './roster-art';

type PetView = ReturnType<typeof petHouseView>;
const art = data.assets;

function petBlock(view: PetView) {
  const { kind, assigned, level, state, quote, missing } = view;
  const name = html(PET_DISPLAY[kind]);
  const label =
    state === 'locked'
      ? `Pet House ${view.unlock}`
      : state === 'joining'
        ? 'Joining…'
        : state === 'working'
          ? 'Upgrading'
          : state === 'capped'
            ? `Pet House ${view.nextGate}`
            : state === 'maximum'
              ? 'Max level'
              : '';
  const price =
    label || !quote
      ? `<span class="pet-block-status">${label}</span>`
      : `<span class="pet-block-price">${n(quote.cost)}${resource(quote.resource)}</span>`;
  const hero = view.owned
    ? button(
        `pet-assignment:${kind}`,
        `<img src="${assigned ? heroRosterIcon(assigned) : '/' + art.hero.path}" alt="">`,
        'pet-block-hero',
        `aria-label="Choose a hero for ${name}${assigned ? ', assigned to ' + html(HERO_SOURCE[assigned]) : ''}"`,
      )
    : '';
  const face = button(
    `pet-jump:${kind}`,
    `<span class="pet-block-name">${name}</span>
      <img class="pet-block-icon" src="${petRosterIcon(kind)}" alt="">
      <img class="pet-block-info" src="/${art.info.path}" alt="">
      ${level ? `<span class="pet-block-level" aria-label="Level ${level}">${level}</span>` : ''}
      ${price}`,
    `pet-block${missing ? ' pet-short' : ''}`,
    `data-pet-tile="${kind}" data-state="${state}" aria-controls="pet-house-heading-${kind}"`,
  );
  return `<div class="pet-tile">${face}${hero}</div>`;
}

export function petGallery(m: GameModel, views: PetView[]) {
  const job = m.petProgress.research;
  const house = m.petHouse!;
  const title = data.labels;
  const upgrade = house.upgradeEnd
    ? `<small data-upgrade="${house.id}">${formatTime((buildingFinishAt(m, house) - m.clock) / 1000)}</small>`
    : '';
  const working = views.find((v) => v.upgrading);
  const actions = working
    ? `<div class="pet-job-controls">
         <small>${title.UPGRADE_FINISH_NOW}</small>
         ${button(
           'pet-job-finish',
           `<span data-pet-gems>${working.finishCost}</span>`,
           'pet-job-price',
           'aria-label="Review pet finish price" title="Finish Now"',
         )}
         ${potionControl(m, 'pets')}
       </div>`
    : '';
  const banner =
    job && working
      ? `<img src="${petRosterIcon(job.kind)}" alt="">
        <button class="pet-job-link" data-action="pet-job-jump" aria-label="View research"><small>${title.LABORATORY_UPGRADING}</small>${html(PET_DISPLAY[job.kind])}
        <small>${title.TROOP_UPGRADE_TIME}</small>
        <strong data-pet-job-left>${formatTime((working.finishAt - m.clock) / 1000)}</strong></button>
        ${actions}`
      : `<img src="/${art.paw.path}" alt=""><div>${house.upgradeEnd ? title.PET_SHOP_UPGRADING : title.PET_DESCRIPTION}${upgrade}</div>`;
  return `<section class="pet-gallery">
    <div class="pet-banner${job ? ' pet-working' : ''}">${banner}</div>
    <div class="pet-strip" role="group" aria-label="Pets">${views.map(petBlock).join('')}</div>
  </section>`;
}

// The six h1…h6 slots share a portrait plate and a smaller pet slot.
export function petAssignment(m: GameModel, view: PetView, deployment: string) {
  const { kind, assigned } = view;
  const pet = html(PET_DISPLAY[kind]);
  const choices = HERO_KINDS.filter((h) => m.heroProgress(h)).map((hero) => {
    const { selected, current, previous, replaced, canAssign } = petAssignmentView(m, kind, hero);
    const name = html(HERO_SOURCE[hero]);
    const desc = selected
      ? 'Already assigned to this hero.'
      : `${previous ? `Move from ${HERO_SOURCE[previous]}. ` : ''}${replaced ? `Replaces ${replaced}, which becomes unassigned.` : 'This hero has an empty pet slot.'}`;
    const badge = current ? petRosterIcon(current) : '/' + art.companion.path;
    return button(
      `pet-assign:${kind},${hero}`,
      `<span><img src="${heroRosterIcon(hero)}" alt=""><img src="${badge}" alt=""></span>
      <b>${name}</b><small>${selected ? 'Assigned' : replaced ? `Replace ${html(replaced)}` : 'Empty pet slot'}</small>`,
      'pet-choice',
      `aria-label="${selected ? 'Assigned' : 'Assign'} ${pet} to ${name}" aria-description="${html(desc)}" aria-pressed="${selected}" ${canAssign ? '' : 'disabled'}`,
    );
  });
  if (assigned)
    choices.push(
      button(
        `pet-assign:${kind},none`,
        `<img src="/${art.clear.path}" alt=""><b>Unassign</b>`,
        'pet-choice pet-clear',
        `aria-description="Remove ${pet} from ${html(HERO_SOURCE[assigned])}" ${m.battle ? 'disabled' : ''}`,
      ),
    );
  return `<section class="pet-assignment"><h3 tabindex="-1">Assign ${pet} to a hero</h3>
    <p>${assigned ? `Assigned to ${html(HERO_SOURCE[assigned])}. ` : ''}${html(deployment)}. Each hero can carry one pet.</p>
    ${choices.length ? `<div class="pet-choices">${choices.join('')}</div>` : '<p>No heroes recruited yet. Unlock a hero at the Hero Hall to assign pets.</p>'}
  </section>`;
}

// Reuse the detail controls so quick assignment cannot diverge from the full roster.
export function openPetAssignment(root: HTMLElement, kind: PetKind) {
  const card = root.querySelector<HTMLElement>(`[data-pet="${kind}"]`);
  const heading = card?.querySelector<HTMLElement>('.pet-assignment h3');
  if (!card || !heading) return;
  card.classList.add('pet-quick');
  root.querySelector('.pet-house-body')?.scrollTo(0, 0);
  heading.focus({ preventScroll: true });
}

export function focusPetTile(root: HTMLElement, kind: PetKind) {
  root.querySelector('.pet-quick')?.classList.remove('pet-quick');
  const tile = root.querySelector<HTMLElement>(`[data-pet-tile="${kind}"]`);
  tile?.scrollIntoView({ block: 'end', inline: 'center' });
  root.querySelector('.pet-house-body')?.scrollTo(0, 0);
  tile?.focus({ preventScroll: true });
}
