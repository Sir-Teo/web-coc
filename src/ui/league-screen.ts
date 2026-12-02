import catalog from '../../reference/leagues/ranked-ui.json';

export type LeagueView = 'ranking' | 'overview';
const { labels, minimumTH } = catalog;
const picture = (name: string, alt = '') =>
  `<img src="/assets/leagues/${name}.webp" alt="${alt}" draggable="false">`;
const number = (value: number) => value.toLocaleString('en-US').replaceAll(',', '\u00a0');
const unlockTitle = labels.unlockTitle.replace('<level>', String(minimumTH));

export function homeLeaderboard(level: number) {
  const locked = level < minimumTH;
  const state = locked ? 'locked' : 'unranked';
  return `<button class="home-leaderboard" data-action="leaderboards" data-rank="${state}"
    aria-label="${labels.ranking}, ${locked ? unlockTitle : labels.unranked}">${picture('home-' + state)}</button>`;
}

function ranking(level: number) {
  const locked = level < minimumTH;
  const message = locked ? labels.locked.replace('<level>', String(minimumTH)) : labels.signup;
  const emblems = catalog.families.map(family =>
    `<li>${picture(family.badge)}<strong>${family.name}</strong></li>`).join('');
  return `<header class="league-intro"><h2>${labels.intro}</h2><p>${message}</p><img class="league-guide" src="/assets/leagues/ranking-guide.webp" alt="" draggable="false"></header>
    <h3 class="league-status">${locked ? unlockTitle : labels.unranked}</h3>
    <div class="league-scroll league-progression" role="region" aria-label="League progression" tabindex="0">
      <ol>${emblems}</ol></div>`;
}

function overview(level: number) {
  const referenceLevel = Math.max(minimumTH, level);
  const cards = catalog.tiers.map(tier => {
    // The first reward row is TH7, including the preview shown before Ranked unlocks.
    const index = Math.min(referenceLevel - minimumTH, tier.rewards.length - 1);
    const [bonus, dark, star, starDark, shiny, glowy, starry] = tier.rewards[index];
    const reward = (value: number, art: string, name: string) =>
      `<span>${number(value)} ${picture(art, name)}</span>`;
    const ore = ([['shiny', shiny], ['glowy', glowy], ['starry', starry]] as const)
      .filter(([, amount]) => amount > 0)
      .map(([kind, amount]) => reward(amount, kind, labels[kind])).join('');
    const period = (tier.daily ? labels.daily : labels.tournament).replace('<amount>', String(tier.battles));
    const effects = tier.effects?.map(effect =>
      `<li>${effect.replace(/^• /, '').replace(/<cff([a-f0-9]{6})>([^<]*)<\/c>/gi, '<b style="color:#$1">$2</b>')}</li>`).join('');
    const modifier = effects ? `<details class="league-modifier" name="league-modifier"><summary tabindex="0" aria-label="${tier.name} battle modifier">
      ${picture('modifier-info')}${labels.modifier}</summary><div><strong>${tier.name}</strong><ul>${effects}</ul></div></details>` : '';
    return `<li class="league-card"><div class="league-card-badge">${picture(tier.badge)}${tier.number ? `<b aria-hidden="true">${tier.number}</b>` : ''}</div><h3>${tier.name}</h3>${modifier}
      <p class="league-battles">${period}</p>
      <div class="league-payout"><h4>${labels.bonus}</h4>${reward(bonus, 'gold-elixir', 'Gold and Elixir each')}${reward(dark, 'dark', 'Dark Elixir')}</div>
      <div class="league-payout star"><h4>${labels.star}</h4>${reward(star, 'gold-elixir', 'Gold and Elixir each')}${reward(starDark, 'dark', 'Dark Elixir')}
      ${ore ? `<div class="league-ores">${ore}</div>` : ''}</div></li>`;
  }).join('');
  return `<p class="league-th">Town Hall ${referenceLevel}</p>
    <div class="league-scroll league-cards" role="region" aria-label="${labels.overview}, Town Hall ${referenceLevel} rewards" tabindex="0">
      <ol>${cards}</ol></div>`;
}

export function leagueScreen(level: number, view: LeagueView) {
  const tabs = (['ranking', 'overview'] as const).map(tab =>
    `<button id="league-tab-${tab}" role="tab" aria-selected="${view === tab}" tabindex="${view === tab ? 0 : -1}"
       aria-controls="league-page" data-action="league-view:${tab}">${labels[tab]}</button>`).join('');
  return `<div class="modal-backdrop league-backdrop"><section class="league-window" role="dialog" aria-modal="true" aria-label="Leagues">
    <header class="league-head"><div role="tablist" aria-label="League views">${tabs}</div>
      <button class="league-close" data-action="close" aria-label="Close leagues"></button></header>
    <section id="league-page" class="league-page ${view}" role="tabpanel" aria-labelledby="league-tab-${view}">
      ${view === 'ranking' ? ranking(level) : overview(level)}</section></section></div>`;
}
