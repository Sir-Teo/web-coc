import { labels } from '../../reference/hud/castle-repair-19.json';
import { buildPrice, unlockTownHall } from '../game/data';
import { STAR_BONUS_STARS } from '../game/leagues';
import type { GameModel } from '../game/model';
import { button, html, n } from './menu-controls';
import { bonusOverviewButton } from './star-bonus-overview';

const art = '/assets/hud-native/v19/castle-repair-';
export const bonusLocked = labels.STARBONUS_LOCKED_TEXT;
export const repairLink = () =>
  button('castle-repair', html(labels.REPAIR_CLAN_CASTLE_TITLE), 'game-btn green');

export function lockedStarBonus(m: GameModel) {
  const building = m.state.buildings.find((b) => b.kind === 'clancastle');
  return `<section class="star-bonus bonus-locked" data-bonus-state="locked">
    <header class="star-bonus-head" tabindex="-1"><h2>Star Bonus</h2>${bonusOverviewButton()}</header>
    <img src="${art}castle.png" alt="">
    <p>${html(bonusLocked)}</p>
    ${m.starBonus.stars ? `<p>${n(m.starBonus.stars)} previously earned stars saved</p>` : ''}
    ${building ? button(`select-building:${building.id}`, 'Locate Clan Castle', 'game-btn blue') : repairLink()}
  </section>`;
}

export function castleRepair(m: GameModel) {
  const level = unlockTownHall('clancastle');
  const price = buildPrice('clancastle', 0);
  const building = m.state.buildings.find((b) => b.kind === 'clancastle');
  const action = building
    ? button(`select-building:${building.id}`, 'Locate Clan Castle', 'game-btn blue')
    : m.townhallLevel < level
      ? button('progression', `Requires Town Hall ${level}`, 'game-btn blue')
      : button(
          'castle-place',
          n(price.cost),
          'castle-price',
          `aria-label="Place Clan Castle for ${n(price.cost)} Elixir"`,
        );
  return `<div class="modal-body castle-repair">
    <section>
      <img src="${art}clan.png" alt="">
      <h2>Unlock the Treasury</h2>
      <p>Earn ${STAR_BONUS_STARS} stars in Battle or Ladder to fill your daily Star Bonus.</p>
      <p>Collect the loot from your Clan Castle when you have room in your storages.</p>
    </section>
    <section>
      <img src="${art}castle.png" alt="">
      <p class="castle-bonus">${html(labels.REPAIR_CLAN_CASTLE_STARBONUS_INFO)}</p>
      ${action}
    </section>
  </div>`;
}
