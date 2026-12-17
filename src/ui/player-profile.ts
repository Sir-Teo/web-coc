import profile from '../../reference/hud/player-profile-19.json' with { type: 'json' };
import { TROOPS, SPELLS } from '../game/data';
import type { GameModel } from '../game/model';
import { goblinMap, NATIVE_CAMPAIGN } from '../game/native-campaign';
import {
  GUARDIAN_KINDS,
  GUARDIAN_NAMES,
  guardianLevelFor,
  guardianLevels,
  trainingGuardian,
} from '../game/native-guardians';
import {
  HERO_KINDS,
  HERO_SOURCE,
  PET_KINDS,
  PET_DISPLAY,
  heroMaxLevel,
  petMaxLevel,
} from '../game/native-hero-data';
import { isSiege, superOriginal } from '../game/special-troops';
import { maxSpellLevelFor, maxTroopLevelFor } from '../game/troop-progression';
import { achievementList, type AchievementReceipt } from './achievement-list';
import { achievementView } from './achievements-view';
import { SPELL_ORDER, TROOP_ORDER } from './army-roster';
import { leagueBadge, leagueName } from './league-badge';
import { button, html, n } from './menu-controls';
import { petRosterIcon, rosterIcon } from './roster-art';
import { chiefXpLine } from './village-controls';

const native = (id: keyof typeof profile.assets) => `/${profile.assets[id].path}`;

function overview(m: GameModel, best: number) {
  const { trophies, gems, stats, nativeCampaign } = m.state;
  const band = m.league.name;
  const stars = nativeCampaign?.stars.reduce((a, b) => a + b, 0) ?? 0;
  const totals = [
    ['Raids won', n(stats.wins ?? 0)],
    ['Raids completed', n(stats.raids)],
    ['Buildings destroyed', n(stats.destroyed)],
    ['Resources collected', n(stats.collected)],
    ['Campaign stars', `${n(stars)} / ${n(NATIVE_CAMPAIGN.length * 3)}`],
    [
      'Goblin map stars',
      `${n(m.goblinStars)} / ${n(NATIVE_CAMPAIGN.filter(goblinMap).length * 3)}`,
    ],
    ['Town Hall', `Level ${m.townhallLevel}`],
    ['Builders', n(m.builders)],
  ];
  return `<header class="chief-summary">
    <div class="chief-identity">
      <span class="chief-level" aria-label="Chief level ${m.chiefLevel}">${m.chiefLevel}</span>
      <div><h2 dir="auto">${html(m.chiefName)}</h2>${chiefXpLine(m)}</div>
      <span class="chief-gems"><img src="/assets/hud-native/v19/wallet-gems.png" alt="">${n(gems)} gems</span>
    </div>
    <div class="chief-league">
      ${leagueBadge(band)}
      <div class="chief-score"><span>${html(leagueName(band))}</span><strong><img src="${native('trophy')}" alt="">${n(trophies)}<span class="visually-hidden"> trophies</span></strong></div>
      <div class="chief-record">${html(profile.best)} <b>${n(best)}</b></div>
    </div>
    <div class="profile-stats" role="group" aria-label="Village statistics">${totals.map(([label, value]) => `<div class="profile-stat"><span>${label}</span><b>${value}</b></div>`).join('')}</div>
  </header>`;
}

function tile(
  name: string,
  image: string,
  level: number | undefined,
  max: number,
  action: string,
  hero = false,
) {
  const label = html(
    `${name} · ${level ? `Level ${level}${level >= max ? ' (max)' : ''}` : 'Locked'}`,
  );
  const capped = level && level >= max;
  const badge = hero ? (capped ? 'hero-max' : 'hero') : capped ? 'max' : 'level';
  const content = `<img loading="lazy" draggable="false" src="${image}" alt="">${level ? `<b data-badge="${badge}">${level}</b>` : ''}`;
  const attrs = `title="${label}" aria-label="${label}"`;
  const cls = `profile-unit${level ? '' : ' locked'}`;
  return button(action, content, cls, attrs);
}

function group(key: keyof typeof profile.labels, tiles: string[], detail = '') {
  return `<section class="profile-group" data-roster="${key}"><h3>${html(profile.labels[key])}${detail ? `<small>${html(detail)}</small>` : ''}</h3><div>${tiles.join('')}</div></section>`;
}

// Super variants borrow their base unit's research and are temporary boosts.
const permanent = TROOP_ORDER.filter((kind) => !superOriginal(kind));
function army(m: GameModel, portrait: string) {
  const pets = m.petProgress.levels;
  const hall = m.guardianHome;
  const selected = hall?.guardian ?? 'longshot';
  const defense =
    !hall
      ? m.townhallLevel >= 19 ? 'Build Guardian Shrine' : 'Town Hall 18'
      : trainingGuardian(hall) === selected
        ? 'Choose a defender'
        : `Defending · ${GUARDIAN_NAMES[selected]}`;
  const troops = (siege: boolean) =>
    permanent
      .filter((kind) => isSiege(kind) === siege)
      .map((kind) =>
        tile(
          TROOPS[kind].name,
          kind === 'trooplauncher' ? native(kind) : rosterIcon(kind)!,
          m.troopUnlocked(kind) ? m.troopLevel(kind) : undefined,
          maxTroopLevelFor(kind),
          `troop-info:${kind}`,
        ),
      );
  return `<section class="profile-army" tabindex="-1" aria-label="${html(profile.armyTitle)}">
    <div>
      <div class="profile-hall"><img src="${portrait}" alt="">${html(profile.hall.replace('<level>', String(m.townhallLevel)))}</div>
      ${group(
        'heroes',
        HERO_KINDS.map((kind) =>
          tile(
            HERO_SOURCE[kind],
            native(kind),
            m.heroProgress(kind)?.level,
            heroMaxLevel(kind),
            `roster-info:${kind}`,
            true,
          ),
        ),
      )}
      ${group(
        'pets',
        PET_KINDS.map((kind) =>
          tile(
            PET_DISPLAY[kind],
            petRosterIcon(kind),
            pets[kind],
            petMaxLevel(kind),
            `roster-info:${kind}`,
          ),
        ),
      )}
      ${group(
        'guardians',
        GUARDIAN_KINDS.map((kind) =>
          tile(
            GUARDIAN_NAMES[kind],
            native(kind),
            hall ? guardianLevelFor(hall, kind) : undefined,
            guardianLevels(kind),
            `roster-info:${kind}`,
          ),
        ),
        defense,
      )}
    </div>
    <div>
      ${group('troops', troops(false))}
      ${group(
        'spells',
        SPELL_ORDER.map((kind) =>
          tile(
            SPELLS[kind].name,
            rosterIcon(kind)!,
            m.spellUnlocked(kind) ? m.spellLevel(kind) : undefined,
            maxSpellLevelFor(kind),
            `spell-info:${kind}`,
          ),
        ),
      )}
      ${group('siege', troops(true))}
    </div>
  </section>`;
}

export function playerProfile(
  m: GameModel,
  portrait: string,
  rewards: string,
  receipt?: AchievementReceipt,
) {
  const view = achievementView(m);
  const best = view.rows.find((row) => row.def.id === 'victory_points')?.value ?? m.state.trophies;
  return `<div class="modal-body achievements-body">
    <div class="profile-overview">
      <nav class="achievement-jumps" aria-label="Profile sections">
        ${button('achievement-jump:army', html(profile.armyTitle), 'game-btn blue')}
        ${button('achievement-jump:bonus', 'Star Bonus', 'game-btn blue')}
        ${button('achievement-jump:awards', `Achievements · ${n(view.ready)} ready`, 'game-btn blue')}
      </nav>
      ${overview(m, best)}
      ${army(m, portrait)}
    </div>
    ${rewards}${achievementList(view, receipt)}
  </div>`;
}
