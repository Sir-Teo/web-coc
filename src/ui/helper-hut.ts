import { BUILDINGS } from '../game/data';
import { craftedModules, craftedName } from '../game/crafted-defenses';
import {
  alchemistCap,
  alchemistOutput,
  helperWorkEnd,
  startHelperJob,
  type HelperState,
  type ConvertResource,
  type HelperKind,
  type HelperTarget,
} from '../game/helpers';
import { forecastWork } from '../game/work-forecast';
import type { GameModel } from '../game/model';
import { GUARDIAN_NAMES, guardianLevelFor, trainingGuardian } from '../game/native-guardians';

export const conversionResourceName = (r: ConvertResource) =>
  r === 'dark' ? 'Dark Elixir' : r === 'gold' ? 'Gold' : 'Elixir';

/** Present the actual transaction, separating generated, accepted and discarded output. */
export function conversionQuote(
  model: GameModel,
  from: ConvertResource,
  to: ConvertResource,
  amount: number | null,
) {
  const level = model.helper('alchemist')?.level;
  const cap = level ? alchemistCap(level, from) : 0;
  const balance = Math.max(0, Math.floor(model.state[from]));
  const max = Math.min(cap, balance);
  const take = from === to ? 0 : Math.max(0, Math.min(max, Math.floor(amount ?? max)));
  const out = level ? alchemistOutput(level, from, to, take) : 0;
  const room = Math.max(0, Math.floor(model.resourceCap(to) - model.state[to]));
  const kept = Math.min(out, room);
  return { balance, cap, max, take, out, room, kept, lost: out - kept };
}

/** Unique details for the model's target, including upgrades that don't change building level. */
export function helperTargetDetail(model: GameModel, target: HelperTarget): string {
  if ('research' in target) return `Research · Level ${target.level} → ${target.level + 1}`;
  if ('hero' in target) return `Hero upgrade · Level ${target.level} → ${target.level + 1}`;
  const building = model.state.buildings.find((b) => b.id === target.building);
  if (!building) return `Building #${target.building} · Level ${target.level}`;
  const location = `Tile ${building.x}, ${building.y}`;
  if (building.constructing) return `Construction · Level ${building.level} · ${location}`;
  if (building.improving === 'weapon')
    return `Weapon · Level ${building.weaponLevel ?? 1} → ${(building.weaponLevel ?? 1) + 1} · ${location}`;
  const training = trainingGuardian(building);
  if (training) {
    const level = guardianLevelFor(building, training);
    return `${GUARDIAN_NAMES[training]} · Level ${level} → ${level + 1} · ${location}`;
  }
  if (building.improving === 'supercharge')
    return `Supercharge ${building.supercharge ?? 0} → ${(building.supercharge ?? 0) + 1} · ${location}`;
  if (building.improving === 'gearup') return `Gear-up · Level ${building.level} · ${location}`;
  if (building.improving === 'module' && building.moduleUpgrade) {
    const { kind, module } = building.moduleUpgrade;
    const level = building.craftedModules?.[kind]?.[module] ?? 1;
    return `${craftedName(kind)} · ${craftedModules(kind)[module]?.name ?? 'Module'} · Level ${level} → ${level + 1} · ${location}`;
  }
  return `${BUILDINGS[building.kind].category === 'Defenses' ? 'Defense upgrade' : 'Building upgrade'} · Level ${target.level} → ${target.level + 1} · ${location}`;
}

/** Before assignment show the existing finish alongside the proposed helper
 * progress. After assignment include future repeats in the finish, but only
 * count today's work in the helper progress and session countdown. */
export function helperSessionPreview(
  model: GameModel,
  kind: HelperKind,
  job: { target: HelperTarget; end: number },
) {
  const helper = model.helper(kind)!;
  const boost = kind === 'builder' ? 'builders' : 'laboratory';
  const session: HelperState = { level: helper.level };
  if (helper.job) session.job = { ...helper.job, repeat: false };
  else startHelperJob(kind, session, job.target, model.clock);
  const stop = helperWorkEnd(kind, session)!;
  const preview = forecastWork(model, boost, job.end, session);
  const finish =
    helper.job && (!helper.job.repeat || preview.end <= stop)
      ? preview.end
      : forecastWork(model, boost, job.end, helper).end;
  return {
    remaining: Math.max(0, finish - model.clock) / 1000,
    elapsed: Math.max(0, Math.min(stop, preview.end) - model.clock) / 1000,
    saved: preview.saved,
    finishes: preview.end <= stop,
  };
}

/** Rebuilt with the modal. Live countdowns only need to look up a job by ID. */
export function helperHutRefs(root: HTMLElement) {
  return {
    prospector: root.querySelector<HTMLElement>('[data-prospector]'),
    gems: root.querySelector('[data-helper-gems]'),
    cards: Array.from(root.querySelectorAll<HTMLElement>('[data-helper]'), (card) => {
      const kind = card.dataset.helper as HelperKind;
      const jobs = new Map(
        Array.from(card.querySelectorAll<HTMLElement>('[data-helper-job]'), (el) => {
          const id = el.dataset.helperJob!;
          return [
            id,
            { time: el, saving: card.querySelector(`[data-helper-saving="${id}"]`) },
          ] as const;
        }),
      );
      return {
        kind,
        jobs,
        saved: card.querySelector('[data-helper-saved]'),
        buy: card.querySelector<HTMLButtonElement>(`[data-action="helper-buy:${kind}"]`),
        note: card.querySelector('[data-helper-purchase-note]'),
        timer: card.querySelector('[data-helper-timer]'),
        progress: card.querySelector('[data-helper-current-saving]'),
      };
    }),
  };
}
