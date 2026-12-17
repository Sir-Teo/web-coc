import { GEM_TEXTS } from '../game/gem-costs';
import type { GameModel } from '../game/model';
import type { Drawer } from './menu-path';

const manageArmy = '.army-label [data-action="army"]';
const steps: {
  id: 'intro' | 'collect' | 'build' | 'train' | 'attack';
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

export const stepCount = steps.length;

export function completedTutorial(m: GameModel) {
  return steps.every((step) => step.done(m));
}

/** Resolve the next action from the current village and any open drawer. */
export function villageCoach(m: GameModel, drawer: Drawer, tab: string) {
  if (m.state.tutorial || m.battle || m.editing) return;
  const index = steps.findIndex((step) => !step.done(m));
  if (index < 0) return;
  const step = steps[index];
  const needsArmy = step.id === 'attack' && !m.armyReady;
  const training = step.id === 'train' || needsArmy;
  const armyFull = m.armySize + m.queuedSize >= m.capacity;
  let target = needsArmy ? manageArmy : step.target;
  let reveal = '';
  let body = needsArmy
    ? 'Tap Edit Army to restore your last army or add troops, then try Payback again.'
    : step.body;
  if (drawer === 'shop' && step.id === 'build') {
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
    if (needsArmy && m.state.lastArmy) {
      target = '.drawer-sheet [data-action="retrain"]:not(:disabled)';
      body = 'Use Last army or add troops, then try Payback again.';
    } else if (armyFull) {
      target = '.drawer-sheet [data-action^="remove-troop:"]:not(:disabled)';
      body = 'Your camps are full. Remove a troop, then add one.';
    } else {
      target = '.drawer-sheet [data-action^="train:"]:not(:disabled)';
      body = 'Tap an unlocked troop portrait to add it. Preparation is free and instant.';
    }
  } else if (drawer && step.id !== 'intro') {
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
  return {
    number: index + 1,
    title: step.title,
    watch: step.id === 'intro',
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
    if (hit(0.5, 0.5) && hit(0.2, 0.5) && hit(0.8, 0.5) && hit(0.5, 0.2) && hit(0.5, 0.8))
      return el;
  }
}
