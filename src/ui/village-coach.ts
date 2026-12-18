import openingRaid from '../../reference/campaign/opening-raid-19.json' with { type: 'json' };
import { openingRoute } from '../game/opening-missions';
import { BUILDINGS } from '../game/data';
import { GEM_TEXTS } from '../game/gem-costs';
import type { GameModel } from '../game/model';
import type { Drawer } from './menu-path';

export const openingButtons = openingRaid.coach;
const manageArmy = '.army-label [data-action="army"]';
const steps: {
  id: 'cannon' | 'intro' | 'collect' | 'build' | 'train' | 'attack';
  title: string;
  body: string;
  target: string;
  done: (m: GameModel) => boolean;
}[] = [
  {
    id: 'intro',
    title: 'Goblins are raiding!',
    body: 'Watch a practice raid. Your village and army are safe.',
    target: '.coach-watch',
    done: (m) => !!m.state.goblinRaidSeen || m.state.stats.raids > 0,
  },
  {
    id: 'collect',
    title: 'Collect resources',
    body: 'Tap Collect, or a resource bubble above a collector.',
    target: '.collect-btn',
    done: (m) => m.state.stats.collected > 0,
  },
  {
    id: 'build',
    title: 'Place a building',
    body: 'Open Build, choose a building, then place it on clear ground.',
    target: '.shop-btn',
    done: (m) => (m.state.stats.built ?? 0) > 0,
  },
  {
    id: 'train',
    title: 'Prepare troops',
    body: 'Tap Edit Army, then tap a troop portrait. Preparation is free and instant.',
    target: manageArmy,
    done: (m) => (m.state.stats.trained ?? 0) > 0,
  },
  {
    id: 'attack',
    title: 'Attack a village',
    body: 'Tap Battle and earn a star in Payback, the first Goblin village.',
    target: '.attack-btn',
    done: (m) => m.goblinStars > 0 || m.state.stars.some((stars) => stars > 0),
  },
];

const guidedSteps: typeof steps = [
  {
    id: 'cannon',
    title: 'Build a Cannon',
    body: 'Place it on clear ground to protect your village.',
    target: '.coach-cannon',
    done: m => m.openingCannonReady || !!m.state.goblinRaidSeen,
  },
  { ...steps[0], body: `Defend your village to earn ${openingRaid.rewardCount} Wizards.`,
    done: m => !!m.state.goblinRaidSeen },
  { ...steps[4], title: 'Attack Payback', body: 'Your Wizards are ready. Tap Battle and earn a star in Payback.',
    done: m => !!m.state.nativeCampaign?.stars[openingRaid.attackIndex] },
  steps[1],
  steps[3],
];
const sequence = (m: GameModel) => m.state.openingMissions ? guidedSteps : steps;
export const stepCount = (m: GameModel) => m.state.openingStep ? openingRoute.length : steps.length;

export function completedTutorial(m: GameModel) {
  return !m.state.openingStep && sequence(m).every((step) => step.done(m));
}

/** Resolve the next action from the current village and any open drawer. */
export function villageCoach(m: GameModel, drawer: Drawer, tab: string) {
  if (m.state.tutorial || m.battle || m.editing) return;
  const route = sequence(m);
  const number = m.state.openingStep;
  const mission = number ? openingRoute[number - 1] : undefined;
  const index = number ? number - 1 : route.findIndex((step) => !step.done(m));
  if (index < 0) return;
  const attackReady = mission?.attack !== undefined && m.armyReady;
  const recover = number === 3 && !attackReady && !m.barracksReady;
  const build = recover ? 'barracks' : mission && mission.building;
  if (number && (build || number === 11)) {
    const hall = build === 'townhall';
    const name = build ? BUILDINGS[build].name : '';
    let title = hall ? 'Upgrade Town Hall' : build ? `Build ${build === 'cannon' ? 'a ' : ''}${name}` : 'Name your village';
    let body = recover ? 'Build Barracks to train a new army for Payback.'
      : hall ? 'Review the upgrade to level 2.'
      : number === 1 ? openingRaid.coach.build
      : build ? 'Place it on clear ground.'
      : 'Choose a Chief name for your village.';
    if (mission && mission.amount && !recover)
      body += ` Earn ${mission.amount.toLocaleString('en-US')} ${mission.resource === 'gold' ? 'Gold' : 'Elixir'}.`;
    if (hall && m.state.openingCredit?.elixir)
      body = `${m.state.openingCredit.elixir} Elixir saved until storage has room. Earn ${mission?.amount} Gold on completion.`;
    let target = build === 'cannon' ? '.coach-cannon' : '.coach-mission';
    let action = build ? hall ? 'coach-upgrade' : `build:${build}` : 'coach-name';
    const job = build && !drawer
      ? m.state.buildings.find(b => b.kind === build && (b.constructing || (hall && b.upgradeEnd)))
      : undefined;
    let speedup: number | undefined;
    if (drawer) {
      target = '.drawer-sheet [data-action="close-drawer"]';
      action = '';
      body = 'Close the drawer to continue.';
    } else if (number === 1 && job?.constructing && job.upgradeEnd && job.upgradeEnd > m.clock) {
      title = 'Construction in progress';
      body = openingRaid.coach.speedup;
      speedup = m.finishCost(job);
      target = '.coach-speedup';
      action = `coach-speedup:${job.id}`;
    } else if (job) {
      target = action = '';
      body = `Construction in progress. Wait for the ${name} to finish.`;
    } else if (m.placement) {
      target = action = '';
      body = m.placement !== build ? 'Finish placement or cancel to continue.'
        : number === 1 ? openingRaid.coach.place : `Tap clear ground to place your ${name}.`;
    }
    return { number, title, body, target, action, build, speedup, reveal: '', watch: false };
  }
  const step = number === 9 ? guidedSteps[4] : number === 10 ? guidedSteps[2]
    : number ? guidedSteps[index] : route[index];
  const needsArmy = step.id === 'attack' && !(number ? attackReady : m.armyReady);
  const wizardSpace = step.id === 'intro' && m.state.openingMissions ? m.openingWizardSpace : 0;
  const needsRoom = wizardSpace > 0;
  const training = step.id === 'train' || needsArmy || needsRoom;
  const armyFull = training && !needsRoom && m.armySize + m.queuedSize >= m.capacity;
  let target = needsArmy ? manageArmy : step.target;
  let reveal = '';
  let body = needsArmy
    ? 'Tap Edit Army to restore your last army or add troops, then try Payback again.'
    : step.id === 'attack' && m.state.openingMissions && !m.state.army.wizard
      ? 'Tap Battle and earn a star in Payback.'
      : step.body;
  if (step.id === 'cannon' && !drawer) {
    if (m.countOf('cannon')) {
      target = '';
      body = 'Construction in progress. The defense starts when your Cannon is ready.';
    } else if (m.placement === 'cannon') {
      target = '';
      body = 'Tap clear ground to place your Cannon.';
    }
  } else if (needsRoom && (!drawer || drawer === 'army')) {
    target = drawer ? '.drawer-sheet [data-action^="remove-troop:"]:not(:disabled)' : manageArmy;
    body = `Remove troops to free ${wizardSpace} housing for the Wizard reward.`;
  } else if (drawer === 'shop' && step.id === 'build') {
    reveal = 'Show All';
    if (['Decorations', GEM_TEXTS.treasureTab].includes(tab)) {
      target = '.drawer-sheet [data-action="tab:All"]';
      body = 'Choose All, then pick a building to place.';
    } else {
      target = '.drawer-sheet [data-drag] .shop-buy:not(:disabled)';
      body = 'Tap an available building’s price, then place it on the map.';
    }
  } else if (drawer === 'army' && training) {
    reveal = 'Show troops';
    if (needsArmy && m.state.lastArmy && !(number === 3 && !m.state.lastArmy.swordsman)) {
      target = '.drawer-sheet [data-action="retrain"]:not(:disabled)';
      body = 'Use Last army or add troops, then try Payback again.';
    } else if (armyFull) {
      target = '.drawer-sheet [data-action^="remove-troop:"]:not(:disabled)';
      body = 'Your camps are full. Remove a troop, then add one.';
    } else {
      target = '.drawer-sheet [data-action^="train:"]:not(:disabled)';
      body = 'Tap an unlocked troop portrait to add it. Preparation is free and instant.';
    }
  } else if (drawer && (step.id !== 'intro' || needsRoom)) {
    target = '.drawer-sheet [data-action="close-drawer"]';
    body = `Close ${drawer === 'shop' ? 'Build' : 'Army'} to return to your village.`;
  } else if (step.id === 'build' && m.placement) {
    target = '';
    body = 'Tap a clear green tile to place the building. Cancel to choose again.';
  } else if (
    training &&
    (m.selected ||
      m.placement ||
      m.decorationPlacement ||
      m.selectedDecoration ||
      m.selectedObstacle)
  ) {
    target = '#context [data-action="cancel"]';
    body = 'Close the selection, then tap Edit Army.';
  } else if (training && armyFull && !needsArmy) {
    body = 'Tap Edit Army. Your camps are full. Remove a troop, then add one.';
  }
  if (number === 3 && needsArmy && !drawer && m.barracksReady)
    body = 'Tap Edit Army and train Barbarians to retry Payback.';
  if (number === 10) body = body.replaceAll('Payback', 'Goblin Forest').replace('Your Wizards are ready. ', '');
  if (number === 9 && !drawer && !armyFull && !m.selected)
    body = `Tap Edit Army to train ${openingRoute[8].train! - (m.state.stats.trained ?? 0)} more troops.`;
  return {
    number: index + 1,
    title: number === 10 ? 'Attack Goblin Forest' : step.title,
    action: target === '.coach-cannon' ? 'build:cannon' : '',
    attack: number === 3 && attackReady && !drawer && target === step.target
      ? openingRaid.attackIndex : undefined,
    build: target === '.coach-cannon' ? 'cannon' as const : undefined,
    watch: step.id === 'intro' && !needsRoom,
    target,
    reveal,
    body,
  };
}

/** A visible sliver of a scrolling tile is not a usable tutorial target. */
export function visibleCoachTarget(root: HTMLElement, selector: string) {
  if (!selector) return;
  for (const el of Array.from(root.querySelectorAll<HTMLElement>(selector))) {
    if (el.matches(':disabled') || el.closest('[inert]')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    // Sample inside the rounded border so fractional CSS pixels and shadows
    // cannot turn an tappable portrait into a false negative.
    const hit = (x: number, y: number) =>
      el.contains(document.elementFromPoint(r.x + x * r.width, r.y + y * r.height));
    // On compact touch cards the info button covers the upper right half of the portrait.
    const rightY = el.classList.contains('training-face') ? 0.75 : 0.5;
    if (hit(0.5, 0.5) && hit(0.2, 0.5) && hit(0.8, rightY) && hit(0.5, 0.2) && hit(0.5, 0.8))
      return el;
  }
}
