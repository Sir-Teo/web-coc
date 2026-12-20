import { labels } from '../../reference/hud/settings-19.json';
import type { GameModel } from '../game/model';
import type { OfflineStatus } from '../offline';
import { MUSIC_VOLUME } from '../game/music';

export type SettingAction = 'sound' | 'music' | 'motion' | 'compact-village' | 'battery' | 'hero-ability-auto' | 'two-row-deployment' | 'battle-fast-forward' | 'screen-shake' | 'hide-battle-decorations' | 'haptics' | 'fullscreen';
export interface SettingRow {
  key: SettingAction;
  title: string;
  description: string;
  on: boolean;
  volume?: number;
  pending?: boolean;
}
export interface SettingPlatform { vibration: boolean; fullscreen: boolean; fullscreenActive: boolean; fullscreenPending?: boolean }

export function settingsRows(model: GameModel, platform: SettingPlatform) {
  const s = model.state.settings;
  const percent = (value: number) => Math.round(value * 100);
  const audio: SettingRow[] = [
    { key: 'music', title: labels.MUSIC, description: 'Village and battle music.', on: s.music, volume: percent(s.musicVolume ?? MUSIC_VOLUME) },
    { key: 'sound', title: labels.SFX, description: 'Interface, village and battle sounds.', on: s.sound, volume: percent(s.effectsVolume ?? 1) },
  ];
  const gameplay: SettingRow[] = [
    { key: 'hero-ability-auto', title: labels.AUTO_USE_HERO_ABILITIES, description: 'Use an unspent Hero ability when the Hero takes lethal damage. Off means manual activation only.', on: !s.manualHeroAbilities },
    { key: 'two-row-deployment', title: labels['2_ROW_DEPLOYMENT_BAR'], description: labels['2_ROW_DEPLOYMENT_BAR_INFO'], on: !!s.twoRowDeployment },
    { key: 'battle-fast-forward', title: labels.BATTLE_FAST_FORWARD, description: `${labels.BATTLE_FAST_FORWARD_INFO} When hidden, attacks run at 1×.`, on: model.battleFastForward },
    { key: 'screen-shake', title: labels.SCREEN_SHAKE, description: labels.SCREEN_SHAKE_INFO + (model.reducedMotion ? ' Reduced motion currently prevents camera shake.' : ''), on: s.screenShake !== false },
    { key: 'hide-battle-decorations', title: labels.HIDE_DECO_IN_BATTLE, description: `${labels.HIDE_DECO_IN_BATTLE_INFO}. Applies to practice in your own village. Defender banners stay visible.`, on: s.hideBattleDecorations !== false },
    ...(platform.vibration ? [{ key: 'haptics' as const, title: labels.HAPTIC_FEEDBACK, description: 'Light feedback on deployments, destroyed buildings and stars.', on: s.haptics !== false }] : []),
  ];
  const display: SettingRow[] = [
    { key: 'motion', title: 'Reduced motion', description: `Reduce camera shake and decorative movement.${model.systemReducedMotion ? s.fullMotion && !s.reducedMotion ? ' Your device requests reduced motion; you chose full motion.' : ' Your device requests reduced motion.' : ''}`, on: model.reducedMotion },
    { key: 'compact-village', title: 'Compact village', description: 'Hide troop cards at home. Edit Army stays available, and battles show all troops.', on: !!s.compactVillage },
    { key: 'battery', title: 'Battery saver', description: 'Limits gameplay to 30 frames per second and up to 2× display resolution.', on: !!s.batterySaver },
    ...(platform.fullscreen ? [{ key: 'fullscreen' as const, title: 'Full screen', description: 'Hide browser bars while playing. Use this switch or your browser’s back gesture or Esc to leave. Resets on reload.', on: platform.fullscreenActive, pending: platform.fullscreenPending }] : []),
  ];
  return { audio, gameplay, display };
}

export function settingsSaveStatus(ok: boolean | undefined) {
  return ok === false
    ? { state: 'failed', title: 'Saving unavailable', detail: 'This browser could not save your progress. Export your village now to keep a copy.' }
    : ok === true
      ? { state: 'saved', title: 'Automatic saving', detail: 'The last save succeeded in this browser. Export a backup to keep progress or move to another device.' }
      : { state: 'checking', title: 'Automatic saving', detail: 'The game saves progress in this browser. Export a backup to keep progress or move to another device.' };
}

export function offlineSettingsView(status: OfflineStatus) {
  if (status === 'unsupported') return { state: status, title: 'Offline unavailable', detail: 'Offline play is not available in this browser session.', retry: false };
  if (status === 'failed') return { state: status, title: 'Offline setup failed', detail: 'Check your connection and retry to enable offline play.', retry: true };
  if (status === 'preparing') return { state: status, title: 'Preparing offline play…', detail: 'The game is storing the art loaded in this session.', retry: false };
  const scope = 'Your village and art you have already seen are saved; unvisited campaign villages need a connection.';
  if (status === 'ready') return { state: status, title: 'Ready offline', detail: scope, retry: false };
  return { state: status, title: 'Offline art incomplete', detail: `Some art could not be saved. ${scope}`, retry: true };
}
