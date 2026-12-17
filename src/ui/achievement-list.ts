import profile from '../../reference/achievements/ui-19.json';
import type { achievementView } from './achievements-view';
import { button, html, n } from './menu-controls';

type Awards = ReturnType<typeof achievementView>;
type Row = Awards['rows'][number];
export type AchievementReceipt = { id: string; tier: number; gems: number; xp: number };

function tierStars(row: Row) {
  const { claimed, def } = row;
  const label = `${claimed} of ${def.tiers.length} tiers claimed`;
  const stars = def.tiers.map((_, i) => `<i class="${i < claimed ? 'won' : ''}"></i>`).join('');
  return `<span class="achievement-stars" role="img" aria-label="${label}">${stars}</span>`;
}

function prize(row: Row) {
  const { next } = row;
  if (!next) return '';
  return `<div class="achievement-prize">
    <b>${html(profile.rewards)}</b>
    <div class="achievement-counters">
      <span>${n(next.xp)}<span class="visually-hidden"> XP</span></span>
      <span>${n(next.gems)}<span class="visually-hidden"> gems</span></span>
    </div>
  </div>`;
}

// The progress label and claim button share a slot in both profile variants.
function action(row: Row) {
  const { def, next, claimed, ready, shown, percent } = row;
  if (!next)
    return `<div class="achievement-complete"><span>${html(def.completed?.replace('<value>', n(row.value)) ?? 'All rewards claimed')}</span>
    <img class="claimed-check" src="/${profile.assets.check.path}" alt="All tiers claimed"></div>`;
  if (ready) {
    const label = `Claim ${def.title} tier ${claimed + 1}: ${n(next.gems)} gems and ${n(next.xp)} XP`;
    return button(
      `claim:${def.id},${claimed}`,
      html(profile.claim),
      'quest-claim',
      `aria-label="${html(label)}" aria-description="Ready to claim"`,
    );
  }
  if (profile.hideValues.includes(def.action))
    return '<span class="achievement-pending">In progress</span>';
  return `<div class="quest-progress" role="progressbar" aria-label="${html(def.title)} tier ${claimed + 1}"
    aria-valuemin="0" aria-valuemax="${next.count}" aria-valuenow="${shown}">
    <i style="transform:scaleX(${percent / 100})"></i>
    <span class="quest-count">${n(shown)} / ${n(next.count)}</span>
  </div>`;
}

function achievementRow(row: Row, receipt?: AchievementReceipt) {
  const { def, next, claimed, state, value } = row;
  const recorded = next && value > next.count ? ` · ${n(value)} recorded` : '';
  const description = next?.info ?? def.tiers.at(-1)!.info;
  return `<article class="achievement" data-achievement="${def.id}" data-achievement-state="${state}">
    ${tierStars(row)}
    <div class="achievement-copy">
      <h3 tabindex="-1">${html(def.title)}</h3>
      <p>${html(description)}${recorded}</p>
      ${next ? `<span class="visually-hidden">Tier ${claimed + 1} of ${def.tiers.length}</span>` : ''}
    </div>
    ${prize(row)}
    ${action(row)}
    ${receipt?.id === def.id ? `<p class="achievement-receipt" role="status">Tier ${receipt.tier} claimed · +${n(receipt.gems)} gems · +${n(receipt.xp)} XP</p>` : ''}
  </article>`;
}

export function achievementList(view: Awards, receipt?: AchievementReceipt) {
  return `<section class="achievement-section">
    <h2 class="achievement-heading" tabindex="-1">${html(profile.title)} <small>${n(view.ready)} ready</small></h2>
    <p class="achievement-summary">${n(view.claimed)} of ${n(view.total)} reward tiers claimed · ${n(view.complete)} of ${n(view.available)} achievements completed</p>
    <div class="quest-list">${view.rows.map((row) => achievementRow(row, receipt)).join('')}</div>
    <p class="achievement-note">${n(view.unavailable)} more achievements require online features such as clans, wars, Clan Games, Season Challenges, ranked leagues, defenses or an account.</p>
  </section>`;
}
