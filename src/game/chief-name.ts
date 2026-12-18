import source from '../../reference/hud/chief-name-19.json' with { type: 'json' };
import type { GameModel, Save } from './model';

export const { rules: nameRules, labels: nameText } = source;
export const nameCooldown = nameRules.cooldownHours * 3600000;
export const defaultChief = 'Oakheart';
export const nameLength = 32; // Same local save limit as a named army preset.

export interface ChiefIdentity {
  name: string;
  changes: number;
  changedAt: number;
}

export function nameIssue(name: string, current?: string) {
  if (!name.trim()) return nameText.NAME_TOO_SHORT;
  if (
    name.length > nameLength ||
    name !== name.trim() ||
    name === current ||
    /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(name) ||
    !/[^\p{C}\p{Z}\p{M}]/u.test(name)
  )
    return nameText.INVALID_NAME;
}

export function validChief(identity: ChiefIdentity, lastTick: number) {
  return (
    !!identity &&
    typeof identity.name === 'string' &&
    !nameIssue(identity.name) &&
    Number.isInteger(identity.changes) &&
    identity.changes > 0 &&
    identity.changes <= nameRules.prices.length &&
    Number.isFinite(identity.changedAt) &&
    identity.changedAt >= 0 &&
    identity.changedAt <= lastTick
  );
}

export function nameOffer(m: GameModel) {
  if (m.state.openingStep === 11 && !m.state.firstName && !m.state.chief)
    return { price: 0, changes: 0, wait: 0, issue: '' };
  const chief = m.state.chief;
  const changes = chief?.changes ?? 0;
  const price: number | undefined = nameRules.prices[changes];
  const wait = chief
    ? Math.max(0, Math.ceil((chief.changedAt + nameCooldown - m.clock) / 1000))
    : 0;
  const issue =
    m.townhallLevel < nameRules.townHall
      ? nameText.NAME_CHANGE_TH_LEVEL_TOO_LOW.replace('<level>', String(nameRules.townHall))
      : price === undefined
        ? nameText.NAME_CHANGE_LIMIT_EXCEEDED
        : wait
          ? nameText.NAME_CHANGE_ON_COOLDOWN
          : m.state.gems < price
            ? nameText.POPUP_NOT_ENOUGH_DIAMONDS_TITLE
            : '';
  return { price, changes, wait, issue };
}

export interface NameReview {
  village: Save;
  current: string;
  changes: number;
  price: number;
}

export function reviewName(m: GameModel): NameReview | undefined {
  const { price, changes, issue } = nameOffer(m);
  if (issue || price === undefined || m.battle) return;
  return { village: m.state, current: m.chiefName, price, changes };
}

export function nameReviewCurrent(m: GameModel, review: NameReview) {
  const live = reviewName(m);
  return (
    !!live &&
    live.village === review.village &&
    live.changes === review.changes &&
    live.current === review.current &&
    live.price === review.price
  );
}

// Publish a single change only after the word, village, cooldown and price still match.
export function changeChiefName(m: GameModel, review: NameReview, name: string, word: string) {
  if (
    word !== nameText.CONFIRM_WORD ||
    nameIssue(name, m.chiefName) ||
    !nameReviewCurrent(m, review)
  )
    return false;
  m.state.gems -= review.price;
  if (m.state.openingStep === 11 && !m.state.firstName && !m.state.chief) m.state.firstName = name;
  else m.state.chief = { name, changes: review.changes + 1, changedAt: m.clock };
  m.changed();
  return true;
}
