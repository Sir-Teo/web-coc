import { expect, test } from 'vitest';
import { validateSave } from '../src/game/save';
import { GameModel } from '../src/game/model';
import { offlineSettingsView, settingsRows, settingsSaveStatus } from '../src/ui/settings-view';

const platform = { vibration: true, fullscreen: true, fullscreenActive: false };
test('all settings reflect actual saved values, OS motion and platform availability', () => {
  const m = new GameModel();
  const all = () => Object.values(settingsRows(m, platform)).flat();
  expect(all().map(r => r.key)).toEqual(['music','sound','hero-ability-auto','two-row-deployment','battle-fast-forward','screen-shake','hide-battle-decorations','haptics','motion','compact-village','battery','fullscreen']);
  expect(all().find(r => r.key === 'sound')).toMatchObject({on:true, volume:100});
  expect(all().find(r => r.key === 'music')).toMatchObject({on:false, volume:50});
  Object.assign(m.state.settings,{sound:false,music:true,effectsVolume:.31,musicVolume:.87,twoRowDeployment:true,batterySaver:true,manualHeroAbilities:true,haptics:false});
  m.systemReducedMotion = true;
  expect(all().map(r => r.on)).toEqual([true,false,false,true,true,true,true,false,true,false,true,false]);
  expect(all().find(r => r.key==='sound')?.volume).toBe(31);
  expect(all().find(r => r.key==='music')?.volume).toBe(87);
  expect(all().find(r=>r.key==='motion')?.description).toContain('Your device requests reduced motion');
  m.toggleReducedMotion();
  expect(all().find(r=>r.key==='motion')).toMatchObject({on:false,description:expect.stringContaining('you chose full motion')});
  expect(settingsRows(m,{vibration:false,fullscreen:false,fullscreenActive:false}).gameplay.map(r=>r.key)).toEqual(['hero-ability-auto','two-row-deployment','battle-fast-forward','screen-shake','hide-battle-decorations']);
  expect(settingsRows(m,{vibration:false,fullscreen:false,fullscreenActive:false}).display.map(r=>r.key)).toEqual(['motion','compact-village','battery']);
  expect(settingsRows(m,{...platform,fullscreenPending:true,fullscreenActive:true}).display.at(-1)).toMatchObject({on:true,pending:true});
});
test('save and offline status are independent and never promise unverified storage',()=>{
  expect(settingsSaveStatus(false)).toMatchObject({state:'failed',title:'Saving unavailable',detail:expect.stringContaining('Export')});
  expect(settingsSaveStatus(true)).toMatchObject({state:'saved',detail:expect.stringContaining('last save succeeded')});
  expect(settingsSaveStatus(undefined).state).toBe('checking');
  expect(offlineSettingsView('unsupported')).toMatchObject({title:'Offline unavailable',retry:false});
  expect(offlineSettingsView('preparing')).toMatchObject({title:'Preparing offline play…',retry:false});
  expect(offlineSettingsView('ready')).toMatchObject({title:'Ready offline',detail:expect.stringContaining('unvisited campaign villages need a connection'),retry:false});
  expect(offlineSettingsView('partial')).toMatchObject({title:'Offline art incomplete',retry:true});
});

test('two row deployment defaults to off and only accepts a saved boolean', () => {
  const m = new GameModel();
  expect(settingsRows(m, platform).gameplay.find(row => row.key === 'two-row-deployment')?.on).toBe(false);
  const save = JSON.parse(JSON.stringify(m.state));
  expect(validateSave(save)).toBe(true);
  for (const value of [false, true, 'off', 1, null]) {
    save.settings.twoRowDeployment = value;
    expect(validateSave(save)).toBe(typeof value === 'boolean');
  }
});

test('deployment size is an optional integer percentage bounded for touch screens', () => {
  const save = JSON.parse(JSON.stringify(new GameModel().state));
  for (const value of [59, 60, 80, 85, 100, 115, 135, 150, 151, 90.1, '92', null]) {
    save.settings.deploymentSize = value;
    expect(validateSave(save)).toBe(typeof value === 'number' && [60, 80, 85, 100, 115, 135, 150].includes(value));
  }
});

test('adjusting a slider advances autosave without requesting a new dialog', () => {
  const m = new GameModel();
  const { revision, structuralRevision } = m;
  const updates:boolean[] = [];
  m.onChange = (passive = false) => updates.push(passive);
  m.settingAdjusted();
  expect(m.structuralRevision).toBe(structuralRevision + 1);
  expect(m.revision).toBe(revision + 1);
  expect(updates).toEqual([true]);
});

test.each(['battleFastForward', 'screenShake', 'hideBattleDecorations'] as const)(
  '%s supports old saves and only accepts booleans',
  (key) => {
    const m = new GameModel();
    m.toggleDefaultOnSetting(key);
    const save = JSON.parse(JSON.stringify(m.state));
    expect(save.settings[key]).toBe(false);
    for (const value of [false, true, 'off', 1, null]) {
      save.settings[key] = value;
      expect(validateSave(save)).toBe(typeof value === 'boolean');
    }
    m.toggleDefaultOnSetting(key);
    expect(m.state.settings[key]).toBeUndefined();
    expect(validateSave(m.state)).toBe(true);
  },
);
test('compact village is optional, persists on load and rejects invalid values', () => {
  const model = new GameModel();
  expect(model.state.settings.compactVillage).toBeUndefined();
  model.state.settings.compactVillage = true;
  const saved = JSON.parse(JSON.stringify(model.state));
  expect(validateSave(saved)).toBe(true);
  const restored = new GameModel(saved);
  expect(settingsRows(restored, platform).display.find(row => row.key === 'compact-village')?.on).toBe(true);
  saved.settings.compactVillage = 'yes';
  expect(validateSave(saved)).toBe(false);
});
