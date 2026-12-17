import { nameText } from '../game/chief-name';
import { collectorBoostTexts } from '../game/collector-boost';
import guideData from '../../reference/hud/battle-guides-19.json' with { type: 'json' };
import modes from '../../reference/hud/battle-modes-19.json' with { type: 'json' };
import superBoost from '../../reference/hud/super-boost-19.json' with { type: 'json' };
import guardianData from '../../reference/hud/guardians-19.json' with { type: 'json' };
import profile from '../../reference/hud/player-profile-19.json' with { type: 'json' };
import settingsData from '../../reference/hud/settings-19.json' with { type: 'json' };
import battleLog from '../../reference/hud/battle-log-19.json' with { type: 'json' };
import { savedRecipesTitle } from './army-navigation';
import castleData from '../../reference/hud/castle-repair-19.json' with { type: 'json' };
import bonusData from '../../reference/hud/star-bonus-19.json' with { type: 'json' };
import { SPARKY } from '../game/sparky-stones';
import layoutData from '../../reference/hud/layouts-19.json' with { type: 'json' };
import editorData from '../../reference/hud/editor-views-19.json' with { type: 'json' };
import cancellation from '../../reference/hud/building-cancellation-19.json' with { type: 'json' };
import buildingTimer from '../../reference/hud/building-timer-19.json' with { type: 'json' };
import { ARMY_RECIPE_TEXTS } from '../game/army-recipes';
import { STARTER_END_TEXT, STARTER_TITLE } from '../game/starter-challenges';
import type { villageIcon } from './village-controls';

const { labels: castle } = castleData;
const { labels: bonus } = bonusData;
const { labels: layoutLabels } = layoutData;
const { discardTitle, collectTitle } = editorData;

export type PanelText = {
  roster(): string;
  troop(): string;
  spell(): string;
  shortfall(): string;
  upgrade(): string;
  treasure(): string;
  deals(): string;
  surrender(): string;
  epicPrice(): string;
};

type Label = string | ((state: PanelText) => string);
type Badge = Parameters<typeof villageIcon>[0] | { src: string };

const buildBadge = { src: 'hud-native/v19/build.png' };

function panel(section: string, title: Label, description: Label, badge: Badge) {
  return { section, title, description, badge };
}

// Navigation and the renderer use these same keys. Only the visible panel
// and its Back destination need to resolve their dynamic labels.
export const PANELS = {
  'magic-items': panel(
    'Village · Inventory',
    'Magic items',
    'Use stored Magic items or sell them for gems.',
    { src: 'magic-items-native/power-potion.png' },
  ),
  trader: panel('Village · Market', 'Weekly Deals', (s) => s.deals(), {
    src: 'hud-native/shop.png',
  }),
  'trader-equipment': panel('Village · Market', 'Epic Equipment', (s) => s.epicPrice(), {
    src: 'magic-items-native/hammer-of-heroes.png',
  }),
  'super-boost': panel('Army', superBoost.texts.PURCHASE_TITLE, 'Choose a payment for the Super Troop boost.', { src: 'hud-native/v19/super-emblem.png' }),
  'super-stop': panel('Army', superBoost.texts.CANCEL_TITLE, 'Review removal of prepared Super Troops.', { src: 'hud-native/v19/super-emblem.png' }),
  shortfall: panel(
    'Village · Resources',
    (s) => s.shortfall(),
    'Confirm the gem cost for the missing resources.',
    'collect',
  ),
  treasure: panel(
    'Village · Resources',
    (s) => s.treasure(),
    'Buy resources for your village storages.',
    { src: 'treasure-native/gold-50.png' },
  ),
  'collector-boost': panel(
    'Village', collectorBoostTexts.title, 'Review the production boost and Gem cost.',
    { src: 'hud-native/v19/collector-boost-single.png' },
  ),
  'work-potion': panel(
    'Village · Magic items',
    'Use potion?',
    'Check how this potion affects running upgrades.',
    { src: 'magic-items-native/research-potion.png' },
  ),
  'research-review': panel(
    'Army · Research',
    'Laboratory',
    'Review the next level, upgrade benefits and cost.',
    { src: 'hud-native/v19/queue-researcher.png' },
  ),
  'research-queue': panel(
    'Village · Research',
    'Research',
    'Track Laboratory work and review troop and spell upgrades.',
    { src: 'hud-native/v19/queue-researcher.png' },
  ),
  builders: panel(
    'Village · Builders',
    'Builders',
    'Track active work and choose your next upgrade.',
    { src: 'magic-items-native/hammer-of-building.png' },
  ),
  'build-filter': panel(
    'Village · Build',
    'Filter buildings',
    'Choose which projects appear in Build.',
    'filter',
  ),
  'castle-repair': panel(
    'Village · Resources',
    castle.REPAIR_CLAN_CASTLE_TITLE,
    castle.REPAIR_CLAN_CASTLE_STARBONUS_INFO,
    'collect',
  ),
  'battle-info': panel('Multiplayer', guideData.guides.battle.title, 'Battle, Shield and Revenge.', 'awards'),
  'ranked-info': panel('Multiplayer', guideData.guides.ranked.title, 'Tournament phases and rewards.', 'awards'),
  'league-guide': panel('Multiplayer', 'Ranked leagues', 'League sizes and attack limits.', { src: modes.assets.unranked.path.slice('assets/'.length) }),
  'bonus-info': panel(
    'Village · Resources',
    bonus.MULTIPLAYER_STAR_BONUS,
    bonus.BUTTON_STARBONUS_TOWNHALL_INFO,
    'collect',
  ),
  'bonus-tiers': panel(
    'Village · Resources',
    bonus.MULTIPLAYER_STAR_BONUS,
    bonus.TITLE_STARBONUS_TOWNHALL_INFO,
    'collect',
  ),
  treasury: panel(
    'Village · Resources',
    'Treasury',
    'Star Bonus loot, kept safe in your Clan Castle.',
    'collect',
  ),
  starter: panel('Progress · Rewards', STARTER_TITLE, STARTER_END_TEXT, { src: 'hud-native/v19/starter-emblem.png' }),
  blacksmith: panel(
    'Army · Equipment',
    'Hero Equipment',
    'Equip your heroes and upgrade their abilities.',
    { src: 'catalog-native/blacksmith/level-1.png' },
  ),
  heroes: panel('Army · Heroes', 'Hero Hall', 'Upgrade heroes and choose your attack lineup.', {
    src: 'catalog-native/hero-hall/level-1.png',
  }),
  journey: panel(
    'Progress · Heroes',
    'Hero’s Journey',
    'Earn rewards as your heroes gain levels.',
    { src: 'magic-items-native/book-of-heroes.png' },
  ),
  crafting: panel(
    'Village · Defenses',
    'Crafting Station',
    'Choose a defense and upgrade its modules.',
    { src: 'catalog-native/crafting-station/level-1.png' },
  ),
  helpers: panel('Village · Builders', 'Helper Hut', 'Assign Helpers to jobs around the village.', {
    src: 'catalog-native/helper-hut/level-1.png',
  }),
  pets: panel('Army · Companions', 'Pet House', 'Research pets and assign them to heroes.', {
    src: 'catalog-native/pet-house/level-1.png',
  }),
  progression: panel(
    'Progress · Town Hall',
    'Town Hall progression',
    'See what each Town Hall unlocks.',
    { src: 'catalog-native/town-hall/level-1.png' },
  ),
  research: panel('Army · Research', 'Laboratory', 'Research permanent troop and spell upgrades.', {
    src: 'catalog-native/laboratory/level-1.png',
  }),
  campaign: panel('Battle · Campaign', 'Campaign', 'Choose a village or battle mode.', {
    src: 'hud-native/campaign.png',
  }),
  'campaign-scout': panel(
    'Battle · Scout',
    'Scout village',
    'Study the layout before you attack.',
    { src: 'hud-native/campaign.png' },
  ),
  'practice-cargo': panel(
    'Battle · Practice',
    'Practice siege cargo',
    'Local loadout for one practice battle. Your village army is kept.',
    { src: 'catalog-native/siege-workshop/level-1.png' },
  ),
  'change-name': panel('Options', nameText.CHANGE_NAME_TITLE, 'Change this village’s local player name.', { src: 'hud-native/settings.png' }),
  'deployment-size': panel('Options', settingsData.labels.SIZE, 'Adjust the size and rows of your attack cards.', { src: 'hud-native/settings.png' }),
  settings: panel('Options', settingsData.labels.SCREEN_TITLE, 'Audio, display and village backups.', {
    src: 'hud-native/settings.png',
  }),
  'import-confirm': panel(
    'Options · Village backup',
    'Replace this village?',
    'Check the backup before it replaces your village.',
    'layout',
  ),
  buildings: panel(
    'Village · Buildings',
    'Buildings',
    'Select any building to locate it on the village map.',
    buildBadge,
  ),
  achievements: panel(
    'Progress · Achievements',
    profile.title,
    'View your army, track progress and collect rewards.',
    'awards',
  ),
  help: panel('Village · Guide', 'How to play', 'Build, prepare an army and attack.', {
    src: 'magic-items-native/book-of-everything.png',
  }),
  'edit-collect': panel('Village', collectTitle, 'Place all buildings in inventory.', buildBadge),
  'edit-save': panel('Village', layoutLabels.TID_POPUP_EDIT_MODE_SAVE_TITLE, 'Save the selected layout.', buildBadge),
  'edit-discard': panel(
    'Village',
    discardTitle,
    'Choose Cancel to keep editing or Okay to restore the original layout.',
    buildBadge,
  ),
  'object-decision': panel(
    'Village',
    'Village object',
    'Confirm the action on the selected object.',
    buildBadge,
  ),
  'charge-effect': panel(
    'Village · Fancy Shop',
    SPARKY.texts.confirmTitle,
    SPARKY.texts.effectInfo,
    buildBadge,
  ),
  'stop-upgrade': panel(
    'Village · Buildings',
    cancellation.texts.title,
    'Choose Cancel to keep upgrading or Okay to stop and receive the refund.',
    buildBadge,
  ),
  speedup: panel(
    'Village · Buildings',
    buildingTimer.texts.title,
    'Confirm the gem price to complete the selected building job.',
    buildBadge,
  ),
  'building-upgrade': panel(
    'Village · Buildings',
    (s) => s.upgrade(),
    'Review the changes and confirm the price to start upgrading.',
    buildBadge,
  ),
  info: panel(
    'Village · Buildings',
    'Building details',
    'Current stats and next-level upgrades.',
    buildBadge,
  ),
  layouts: panel(
    'Village · Layout editor',
    'Saved layouts',
    'Save, share or restore your village arrangements.',
    'layout',
  ),
  'practice-restart': panel('Practice', 'Play Again', 'Restart with a fresh supplied army.', {
    src: 'hud-native/campaign.png',
  }),
  surrender: panel('Battle · Confirm', (state) => state.surrender(), 'This review does not pause combat.', {
    src: 'hud-native/campaign.png',
  }),
  guardians: panel('Town Hall', guardianData.title, 'Select a Guardian or review an upgrade.', buildBadge),
  'guardian-guide': panel('Town Hall', guardianData.title, 'How Guardians defend your village.', buildBadge),
  'roster-info': panel(
    'Army',
    (s) => s.roster(),
    'Combat statistics and unlock requirements.',
    'army',
  ),
  'squad-info': panel('Army', 'Squads', 'Members, deployment and housing.', 'army'),
  'troop-info': panel(
    'Army · Troops',
    (s) => s.troop(),
    'Troop stats, abilities and upgrade requirements.',
    'army',
  ),
  'spell-info': panel(
    'Army · Spells',
    (s) => s.spell(),
    'Spell effects, targets and upgrade requirements.',
    { src: 'magic-items-native/research-potion.png' },
  ),
  'army-presets': panel(
    'Army · Recipes',
    savedRecipesTitle,
    'Save and equip army compositions.',
    'army',
  ),
  'restore-army': panel(
    'Army · Last army',
    'Restore last army?',
    'Review the changes before replacing your current army.',
    'army',
  ),
  cookbook: panel(
    'Army · Recipes',
    ARMY_RECIPE_TEXTS.tab,
    'Browse recipes for your Town Hall and save your favorites.',
    { src: 'magic-items-native/book-of-fighting.png' },
  ),
  'recipe-confirm': panel(
    'Army · Confirm',
    'Confirm recipe changes',
    'Review the army and hero lineup before replacing your prepared army.',
    'army',
  ),
  'merge-details': panel(
    'Village · Defenses',
    'Defense merge',
    'Check the requirements and locate eligible defenses.',
    buildBadge,
  ),
  'merge-confirm': panel(
    'Village · Confirm',
    'Review defense merge',
    'Check the two defenses and the cost before starting.',
    buildBadge,
  ),
  'battle-log': panel(
    'Battle · Battle log',
    battleLog.labels.BATTLE_LOG,
    'Review your recent attacks, rewards and recorded battles.',
    'log',
  ),
};

export type PanelId = keyof typeof PANELS;
