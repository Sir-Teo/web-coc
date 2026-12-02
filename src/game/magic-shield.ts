import catalog from '../../reference/hud/magic-shield.json' with { type: 'json' };

export const MAGIC_SHIELD = catalog;
export const SHIELD_HOUR = 3_600_000;
export type ShieldOffer = typeof catalog.offers[number];
export type MagicShield = {
  until: number;
  cooldowns?: Record<string, number>;
};

export function shieldOffer(hours: number) {
  return catalog.offers.find(offer => offer.hours === hours);
}

export function validMagicShield(value: unknown): value is MagicShield {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { until, cooldowns } = value as MagicShield;
  const timestamp = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
  if (!timestamp(until)) return false;
  if (cooldowns === undefined) return true;
  if (!cooldowns || typeof cooldowns !== 'object' || Array.isArray(cooldowns)) return false;
  return Object.entries(cooldowns).every(([key, end]) =>
    catalog.offers.some(offer => String(offer.hours) === key) && timestamp(end));
}

/** The short timer on Home has room for the two leading units. */
export function shieldTime(milliseconds: number) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const units = [[86400, 'd'], [3600, 'h'], [60, 'm'], [1, 's']] as const;
  for (const [i, [length, symbol]] of units.entries()) {
    if (seconds < length) continue;
    const whole = Math.floor(seconds / length);
    const next = units[i + 1];
    const remainder = next && Math.floor((seconds % length) / next[0]);
    return whole + symbol + (remainder ? ' ' + remainder + next[1] : '');
  }
  return '0s';
}
