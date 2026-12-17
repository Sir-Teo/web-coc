import rules from '../../reference/hud/building-cancellation-19.json' with { type: 'json' };
import { buildingJobDetail } from './builder-menu';
import { moduleUpgrade } from './crafted-defenses';
import { BUILDINGS, upgradeCost, upgradeSeconds, type Resource } from './data';
import type { Building, GameModel } from './model';
import { townHallWeaponUpgrade } from './native-defense-stats';
import { guardianUpgrade, guardianLevelFor, trainingGuardian } from './native-guardians';
import { gearUpQuote, isGearable, townHallMergeInputs } from './native-merges';
import { superchargeQuote } from './native-supercharge';

export interface UpgradePayment {
  resource: Resource;
  cost: number;
}

/** Identify a single job even if its building stays selected between two reviews. */
export function captureBuildingJob(b: Building) {
  return {
    building: b,
    name: BUILDINGS[b.kind].name,
    level: b.level,
    job: buildingJobDetail(b),
    start: b.upgradeStart,
    end: b.upgradeEnd!,
    payment: b.upgradePayment,
    improving: b.improving,
    constructing: !!b.constructing,
    module: b.moduleUpgrade?.module,
    crafted: b.moduleUpgrade?.kind,
  };
}
type BuildingJob = ReturnType<typeof captureBuildingJob>;

export function currentBuildingJob(model: GameModel, review: BuildingJob) {
  const { building: b, start, end } = review;
  return (
    !model.battle &&
    model.state.buildings.includes(b) &&
    b.level === review.level &&
    b.upgradePayment === review.payment &&
    b.improving === review.improving &&
    !!b.constructing === review.constructing &&
    b.moduleUpgrade?.module === review.module &&
    b.moduleUpgrade?.kind === review.crafted &&
    b.upgradeEnd !== undefined &&
    b.upgradeEnd > model.clock &&
    b.upgradeEnd <= end &&
    buildingJobDetail(b) === review.job &&
    // The apprentice and Builder Potions move both endpoints equally.
    (start === undefined
      ? b.upgradeStart === undefined && b.upgradeEnd === end
      : b.upgradeStart !== undefined && b.upgradeEnd - b.upgradeStart === end - start)
  );
}

function catalogPrice(b: Building) {
  switch (b.improving) {
    case 'gearup':
      return isGearable(b.kind) ? gearUpQuote(b.kind) : null;
    case 'weapon':
      return townHallWeaponUpgrade(b.level, b.weaponLevel);
    case 'guardian': {
      const kind = trainingGuardian(b)!;
      return guardianUpgrade(kind, guardianLevelFor(b, kind));
    }
    case 'module': {
      if (!b.moduleUpgrade) return null;
      const { kind, module } = b.moduleUpgrade;
      return moduleUpgrade(kind, module, b.craftedModules?.[kind]?.[module] ?? 1);
    }
    case 'supercharge':
      return superchargeQuote(b.kind, b.supercharge);
    default:
      return {
        resource: BUILDINGS[b.kind].resource,
        cost: upgradeCost(b.kind, b.level),
        seconds: upgradeSeconds(b.kind, b.level),
      };
  }
}

function refundablePayment(b: Building) {
  if (b.kind === 'wall' || b.constructing || b.upgradeStart === undefined || !b.upgradeEnd)
    return null;
  // A Town Hall merge consumes its input at the start. It cannot be undone by a refund.
  if (b.kind === 'townhall' && !b.improving && townHallMergeInputs(b.level + 1).length) return null;

  const quote = catalogPrice(b);
  if (!quote || quote.cost <= 0) return null;
  const paid = b.upgradePayment;
  // Older saves predate receipts. Only use the catalog if the saved duration matches.
  if (paid === undefined)
    return b.upgradeEnd - b.upgradeStart === quote.seconds * 1000 ? quote : null;
  // Keep old saves playable after price changes without refunding an unverified amount.
  return paid.resource === quote.resource &&
    Number.isSafeInteger(paid.cost) &&
    paid.cost > 0 &&
    paid.cost <= quote.cost
    ? paid
    : null;
}

const refundAmount = (cost: number) => Math.floor((cost * rules.refundPercent) / 100);

export function upgradeCancellation(model: GameModel, b: Building) {
  if (
    !b.upgradeEnd ||
    b.upgradeEnd <= model.clock ||
    model.battle ||
    !model.state.buildings.includes(b)
  )
    return null;
  const paid = refundablePayment(b);
  if (!paid) return null;
  return {
    ...captureBuildingJob(b),
    resource: paid.resource,
    cost: paid.cost,
    refund: refundAmount(paid.cost),
  };
}

export type UpgradeCancellation = NonNullable<ReturnType<typeof upgradeCancellation>>;

export function currentCancellation(model: GameModel, review: UpgradeCancellation) {
  if (!currentBuildingJob(model, review)) return false;
  const current = refundablePayment(review.building);
  return (
    current?.resource === review.resource &&
    current.cost === review.cost &&
    refundAmount(current.cost) === review.refund
  );
}
