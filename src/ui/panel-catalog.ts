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
  bannerTitle?(): string | undefined;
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

// Painted panels include the title bar in their own background. Custom
// windows supply their own navigation or change frames with their content.
type WindowFrame = 'template' | 'profile' | 'guide' | 'painted' | 'decision' | 'custom';

function panel(
  frame: WindowFrame,
  section: string,
  title: Label,
  description: Label,
  badge: Badge,
) {
  return { frame, section, title, description, badge };
}

// Navigation and the renderer use these same keys. Only the visible panel
// and its Back destination need to resolve their dynamic labels.
export const PANELS = {
  'magic-items': panel(
    'painted',
    'Village · Inventory',
    'Magic items',
    'Use stored Magic items or sell them for gems.',
    { src: 'magic-items-native/power-potion.png' },
  ),
  trader: panel('template', 'Village · Market', 'Weekly Deals', (s) => s.deals(), {
    src: 'hud-native/v19/menu-trader.png',
  }),
  'trader-equipment': panel(
    'template',
    'Village · Market',
    'Epic Equipment',
    (s) => s.epicPrice(),
    {
      src: 'magic-items-native/hammer-of-heroes.png',
    },
  ),
  'super-boost': panel(
    'custom',
    'Army',
    superBoost.texts.PURCHASE_TITLE,
    'Choose a payment for the Super Troop boost.',
    { src: 'hud-native/v19/super-emblem.png' },
  ),
  'super-stop': panel(
    'decision',
    'Army',
    superBoost.texts.CANCEL_TITLE,
    'Review removal of prepared Super Troops.',
    { src: 'hud-native/v19/super-emblem.png' },
  ),
  shortfall: panel(
    'painted',
    'Village · Resources',
    (s) => s.shortfall(),
    'Confirm the gem cost for the missing resources.',
    'collect',
  ),
  treasure: panel(
    'painted',
    'Village · Resources',
    (s) => s.treasure(),
    'Buy resources for your village storages.',
    { src: 'treasure-native/gold-50.png' },
  ),
  'collector-boost': panel(
    'custom',
    'Village',
    collectorBoostTexts.title,
    'Review the production boost and Gem cost.',
    { src: 'hud-native/v19/collector-boost-single.png' },
  ),
  'work-potion': panel(
    'painted',
    'Village · Magic items',
    'Use potion?',
    'Check how this potion affects running upgrades.',
    { src: 'magic-items-native/research-potion.png' },
  ),
  'research-review': panel(
    'painted',
    'Army · Research',
    'Laboratory',
    'Review the next level, upgrade benefits and cost.',
    { src: 'hud-native/v19/queue-researcher.png' },
  ),
  'research-queue': panel(
    'custom',
    'Village · Research',
    'Research',
    'Track Laboratory work and review troop and spell upgrades.',
    { src: 'hud-native/v19/queue-researcher.png' },
  ),
  builders: panel(
    'custom',
    'Village · Builders',
    'Builders',
    'Track active work and choose your next upgrade.',
    { src: 'magic-items-native/hammer-of-building.png' },
  ),
  'build-filter': panel(
    'template',
    'Village · Build',
    'Filter buildings',
    'Choose which projects appear in Build.',
    'filter',
  ),
  'castle-repair': panel(
    'painted',
    'Village · Resources',
    castle.REPAIR_CLAN_CASTLE_TITLE,
    castle.REPAIR_CLAN_CASTLE_STARBONUS_INFO,
    'collect',
  ),
  'battle-info': panel(
    'custom',
    'Multiplayer',
    guideData.guides.battle.title,
    'Battle, Shield and Revenge.',
    'awards',
  ),
  'ranked-info': panel(
    'custom',
    'Multiplayer',
    guideData.guides.ranked.title,
    'Tournament phases and rewards.',
    'awards',
  ),
  'league-guide': panel(
    'template',
    'Multiplayer',
    'Ranked leagues',
    'League sizes and attack limits.',
    { src: modes.assets.unranked.path.slice('assets/'.length) },
  ),
  'bonus-info': panel(
    'painted',
    'Village · Resources',
    bonus.MULTIPLAYER_STAR_BONUS,
    bonus.BUTTON_STARBONUS_TOWNHALL_INFO,
    'collect',
  ),
  'bonus-tiers': panel(
    'painted',
    'Village · Resources',
    bonus.MULTIPLAYER_STAR_BONUS,
    bonus.TITLE_STARBONUS_TOWNHALL_INFO,
    'collect',
  ),
  treasury: panel(
    'painted',
    'Village · Resources',
    'Treasury',
    'Star Bonus loot, kept safe in your Clan Castle.',
    'collect',
  ),
  starter: panel('template', 'Progress · Rewards', STARTER_TITLE, STARTER_END_TEXT, {
    src: 'hud-native/v19/starter-emblem.png',
  }),
  blacksmith: panel(
    'custom',
    'Army · Equipment',
    'Hero Equipment',
    'Equip your heroes and upgrade their abilities.',
    { src: 'catalog-native/blacksmith/level-1.png' },
  ),
  heroes: panel(
    'custom',
    'Army · Heroes',
    'Hero Hall',
    'Upgrade heroes and choose your attack lineup.',
    {
      src: 'catalog-native/hero-hall/level-1.png',
    },
  ),
  journey: panel(
    'custom',
    'Progress · Heroes',
    'Hero’s Journey',
    'Earn rewards as your heroes gain levels.',
    { src: 'magic-items-native/book-of-heroes.png' },
  ),
  crafting: panel(
    'template',
    'Village · Defenses',
    'Crafting Station',
    'Choose a defense and upgrade its modules.',
    { src: 'catalog-native/crafting-station/level-1.png' },
  ),
  'helper-review': panel(
    'painted',
    'Village · Helper Hut',
    'Confirm',
    'Review this helper action before confirming.',
    { src: 'catalog-native/helper-hut/level-1.png' },
  ),
  helpers: panel(
    'template',
    'Village · Builders',
    'Helper Hut',
    'Assign Helpers to jobs around the village.',
    {
      src: 'catalog-native/helper-hut/level-1.png',
    },
  ),
  pets: panel(
    'custom',
    'Army · Companions',
    'Pet House',
    'Research pets and assign them to heroes.',
    {
      src: 'catalog-native/pet-house/level-1.png',
    },
  ),
  progression: panel(
    'template',
    'Progress · Town Hall',
    'Town Hall progression',
    'See what each Town Hall unlocks.',
    { src: 'catalog-native/town-hall/level-1.png' },
  ),
  research: panel(
    'custom',
    'Army · Research',
    'Laboratory',
    'Research permanent troop and spell upgrades.',
    {
      src: 'catalog-native/laboratory/level-1.png',
    },
  ),
  campaign: panel('custom', 'Battle · Campaign', 'Campaign', 'Choose a village or battle mode.', {
    src: 'hud-native/campaign.png',
  }),
  'campaign-scout': panel(
    'template',
    'Battle · Scout',
    'Scout village',
    'Study the layout before you attack.',
    { src: 'hud-native/campaign.png' },
  ),
  'practice-cargo': panel(
    'template',
    'Battle · Practice',
    'Practice siege cargo',
    'Local loadout for one practice battle. Your village army is kept.',
    { src: 'catalog-native/siege-workshop/level-1.png' },
  ),
  'change-name': panel(
    'painted',
    'Options',
    nameText.CHANGE_NAME_TITLE,
    'Change this village’s local player name.',
    { src: 'hud-native/settings.png' },
  ),
  'deployment-size': panel(
    'painted',
    'Options',
    settingsData.labels.SIZE,
    'Adjust the size and rows of your attack cards.',
    { src: 'hud-native/settings.png' },
  ),
  settings: panel(
    'painted',
    'Options',
    settingsData.labels.SCREEN_TITLE,
    'Audio, display and village backups.',
    {
      src: 'hud-native/settings.png',
    },
  ),
  'import-confirm': panel(
    'template',
    'Options · Village backup',
    'Replace this village?',
    'Check the backup before it replaces your village.',
    'layout',
  ),
  buildings: panel(
    'template',
    'Village · Buildings',
    'Buildings',
    'Select any building to locate it on the village map.',
    buildBadge,
  ),
  achievements: panel(
    'profile',
    'Progress · Achievements',
    profile.title,
    'View your army, track progress and collect rewards.',
    'awards',
  ),
  help: panel('guide', 'Village · Guide', 'How to play', 'Build, prepare an army and attack.', {
    src: 'magic-items-native/book-of-everything.png',
  }),
  'edit-collect': panel(
    'decision',
    'Village',
    collectTitle,
    'Place all buildings in inventory.',
    buildBadge,
  ),
  'edit-save': panel(
    'decision',
    'Village',
    layoutLabels.TID_POPUP_EDIT_MODE_SAVE_TITLE,
    'Save the selected layout.',
    buildBadge,
  ),
  'edit-discard': panel(
    'decision',
    'Village',
    discardTitle,
    'Choose Cancel to keep editing or Okay to restore the original layout.',
    buildBadge,
  ),
  'object-decision': panel(
    'decision',
    'Village',
    'Village object',
    'Confirm the action on the selected object.',
    buildBadge,
  ),
  'charge-effect': panel(
    'decision',
    'Village · Fancy Shop',
    SPARKY.texts.confirmTitle,
    SPARKY.texts.effectInfo,
    buildBadge,
  ),
  'stop-upgrade': panel(
    'decision',
    'Village · Buildings',
    cancellation.texts.title,
    'Choose Cancel to keep upgrading or Okay to stop and receive the refund.',
    buildBadge,
  ),
  speedup: panel(
    'painted',
    'Village',
    buildingTimer.texts.title,
    'Confirm the gem price to finish this job.',
    buildBadge,
  ),
  'building-upgrade': panel(
    'painted',
    'Village · Buildings',
    (s) => s.upgrade(),
    'Review the changes and confirm the price to start upgrading.',
    buildBadge,
  ),
  info: panel(
    'painted',
    'Village · Buildings',
    (s) => s.bannerTitle?.() ?? 'Building details',
    (s) => s.bannerTitle?.() ? 'Assigned defender and alert radius.' : 'Current stats and next-level upgrades.',
    buildBadge,
  ),
  layouts: panel(
    'painted',
    'Village · Layout editor',
    'Saved layouts',
    'Save, share or restore your village arrangements.',
    'layout',
  ),
  'practice-restart': panel(
    'decision',
    'Practice',
    'Play Again',
    'Restart with a fresh supplied army.',
    {
      src: 'hud-native/campaign.png',
    },
  ),
  surrender: panel(
    'decision',
    'Battle · Confirm',
    (state) => state.surrender(),
    'This review does not pause combat.',
    {
      src: 'hud-native/campaign.png',
    },
  ),
  guardians: panel(
    'custom',
    'Town Hall',
    guardianData.title,
    'Select a Guardian or review an upgrade.',
    buildBadge,
  ),
  'guardian-guide': panel(
    'custom',
    'Town Hall',
    guardianData.title,
    'How Guardians defend your village.',
    buildBadge,
  ),
  'roster-info': panel(
    'template',
    'Army',
    (s) => s.roster(),
    'Combat statistics and unlock requirements.',
    'army',
  ),
  'squad-info': panel('template', 'Army', 'Squads', 'Members, deployment and housing.', 'army'),
  'troop-info': panel(
    'template',
    'Army · Troops',
    (s) => s.troop(),
    'Troop stats, abilities and upgrade requirements.',
    'army',
  ),
  'spell-info': panel(
    'template',
    'Army · Spells',
    (s) => s.spell(),
    'Spell effects, targets and upgrade requirements.',
    { src: 'magic-items-native/research-potion.png' },
  ),
  'army-presets': panel(
    'custom',
    'Army · Recipes',
    savedRecipesTitle,
    'Save and equip army compositions.',
    'army',
  ),
  'restore-army': panel(
    'template',
    'Army · Last army',
    'Restore last army?',
    'Review the changes before replacing your current army.',
    'army',
  ),
  cookbook: panel(
    'custom',
    'Army · Recipes',
    ARMY_RECIPE_TEXTS.tab,
    'Browse recipes for your Town Hall and save your favorites.',
    { src: 'magic-items-native/book-of-fighting.png' },
  ),
  'recipe-confirm': panel(
    'template',
    'Army · Confirm',
    ARMY_RECIPE_TEXTS.useTitle,
    'Review the army and hero lineup before replacing your prepared army.',
    'army',
  ),
  'merge-details': panel(
    'template',
    'Village · Defenses',
    'Defense merge',
    'Check the requirements and locate eligible defenses.',
    buildBadge,
  ),
  'merge-confirm': panel(
    'template',
    'Village · Confirm',
    'Review defense merge',
    'Check the two defenses and the cost before starting.',
    buildBadge,
  ),
  'battle-log': panel(
    'painted',
    'Battle · Battle log',
    battleLog.labels.BATTLE_LOG_OFFENSE,
    'Review your recent attacks, rewards and recorded battles.',
    'log',
  ),
};

export type PanelId = keyof typeof PANELS;
