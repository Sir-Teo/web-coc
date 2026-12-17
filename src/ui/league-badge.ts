import profile from '../../reference/hud/player-profile-19.json' with { type: 'json' };
import { html } from './menu-controls';

type Band = { label: string; asset: string; number?: string; x?: number; y?: number };
const bands: Readonly<Record<string, Band>> = profile.leagues;

// Save files and match results retain the table keys (e.g. Diamond3).
export const leagueName = (key: string) => bands[key]?.label ?? key;

export function leagueBadge(key: string) {
  const band = bands[key];
  if (!band) return '';
  const shield = profile.assets[band.asset as keyof typeof profile.assets];
  const rank = band.number
    ? `<b style="left:${band.x}%;top:${band.y}%">${html(band.number)}</b>`
    : '';
  return `<span class="chief-badge" aria-hidden="true"><img src="/${shield.path}" alt="">${rank}</span>`;
}
