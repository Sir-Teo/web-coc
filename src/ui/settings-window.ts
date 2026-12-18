import { labels } from '../../reference/hud/settings-19.json';
import { DEPLOYMENT_SIZE, type Save } from '../game/model';
import { sampleCard } from './deployment-card';
import type { replacedVillage } from '../game/save';
import type { OfflineStatus } from '../offline';
import { icon } from './icons';
import { button, html, n } from './menu-controls';
import {
  offlineSettingsView,
  type settingsRows,
  type settingsSaveStatus,
  type SettingRow,
} from './settings-view';

interface WindowState {
  nameControl: string;
  save: ReturnType<typeof settingsSaveStatus>;
  offline: OfflineStatus;
  replaced: ReturnType<typeof replacedVillage>;
  installHint: boolean;
}

function control({ key, title, description, on, pending, volume }: SettingRow) {
  const id = key === 'sound' ? 'effects-volume' : 'music-volume';
  const state = pending ? 'Wait…' : on ? labels.ON : labels.OFF;
  const slider =
    volume === undefined
      ? ''
      : `
    <output id="${id}-value" for="${id}">${volume}%</output>
    <input id="${id}" type="range" min="0" max="100" step="1" value="${volume}"
      style="--volume:${volume}%" aria-label="${html(title)} volume"
      aria-valuetext="${volume} percent${on ? '' : ', muted'}">`;
  return `<div class="setting-row${slider ? ' audio-setting' : ''}" data-setting="${key}">
    ${
      slider
        ? `<div class="setting-copy">
      <h3>${html(title)}</h3>
      <p id="setting-${key}-note" class="visually-hidden">${html(description)}</p>
      ${on ? '' : '<small>Muted</small>'}
    </div>`
        : `<details class="setting-copy">
      <summary aria-label="About ${html(title)}"><h3>${html(title)}</h3></summary>
      <p id="setting-${key}-note">${html(description)}</p>
    </details>`
    }
    <button class="toggle${on ? ' on' : ''}" data-action="${key}" data-setting-intent="${on}"
      role="switch" aria-checked="${on}" aria-label="${html(title)}"
      aria-describedby="setting-${key}-note"${pending ? ' aria-busy="true"' : ''}>
      <b aria-hidden="true">${state}</b>
    </button>${slider}
  </div>`;
}

function group(title: string, items: SettingRow[], extra = '') {
  return `<section class="settings-group"><h2>${title}</h2>${items.map(control).join('')}${extra}</section>`;
}

export function settingsWindow(
  rows: ReturnType<typeof settingsRows>,
  { nameControl, save, offline: status, replaced, installHint }: WindowState,
) {
  const offline = offlineSettingsView(status);
  const rollback = replaced
    ? `<div class="settings-rollback">
    <h4>Previous village available</h4>
    <p>Town Hall ${replaced.state.buildings.find((b) => b.kind === 'townhall')?.level ?? 1} · ${n(replaced.state.buildings.length)} buildings · ${html(new Date(replaced.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }))}</p>
    <p id="settings-rollback-note">Undo restores the previous village. Any changes made since the import will be replaced.</p>
    ${button('import-undo', `${icon('RotateCcw', 18)} Undo import`, 'game-btn stone', 'aria-describedby="settings-rollback-note"')}
  </div>`
    : '';
  const install = installHint
    ? `<div class="setting-row setting-tip"><div>
    <h3>Full screen on iPhone</h3>
    <p>Tap Share, then Add to Home Screen to play without browser bars. The installed game keeps its own save, so export your village below and import it there.</p>
  </div></div>`
    : '';
  return `<div class="modal-body settings-body">
    <section class="settings-audio"><h2>Audio</h2>${rows.audio.map(control).join('')}</section>
    ${group(
      labels.GROUP_ATTACK,
      rows.gameplay,
      `${nameControl}<div class="setting-row">
      <h3>${labels.SIZE}</h3>
      ${button('deployment-size', `<b>${labels.ADJUST}</b>`, 'toggle on', `aria-label="${labels.ADJUST} ${labels.SIZE}"`)}
    </div>`,
    )}
    ${group('Display', rows.display, install)}
    <section class="save-section settings-group">
      <h2>${icon('Save', 20)} Village backups</h2>
      <div class="settings-save-status" role="status" data-settings-save-state="${save.state}">
        <strong>${save.title}</strong><p>${save.detail}</p>
      </div>
      <div class="settings-backup-actions">
        <article>
          <h3>Complete backup</h3>
          <p>Village progress, settings and recent recordings (within the file size limit).</p>
          ${button('export', `${icon('Download', 18)} Export village`, 'game-btn blue', 'aria-description="Export village with recent battle recordings"')}
        </article>
        <article>
          <h3>Smaller backup</h3>
          <p>Keep village progress and raid summaries without replay files.</p>
          ${button('export-village', `${icon('Download', 18)} Export without recordings`, 'game-btn stone')}
        </article>
        <article>
          <h3>Restore a backup</h3>
          <p>Choose a JSON file, review its village and confirm before replacing this one.</p>
          ${button('import', `${icon('Upload', 18)} Import backup`, 'game-btn stone')}
        </article>
      </div>
      ${rollback}
    </section>
    <section class="settings-group settings-offline" data-settings-offline="${offline.state}">
      <h2>Offline play</h2>
      <div role="status"><strong>${offline.title}</strong><p>${offline.detail}</p></div>
      ${offline.retry ? button('offline-retry', `${icon('RotateCcw', 16)} Retry`, 'game-btn stone', 'aria-label="Retry offline storage"') : ''}
    </section>
    <p class="settings-note">Version 0.2 · Independent fan project · Clash of Clans assets and trademarks belong to Supercell</p>
  </div>`;
}

type Settings = Save['settings'];
const { phone, tablet, normal } = DEPLOYMENT_SIZE;

// Use the short viewport edge so rotating a phone keeps its original range.
// Read the new bounds directly. WebKit may dispatch resize before it updates
// a previously created MediaQueryList.
const deploymentRange = () =>
  typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) >= 600
    ? tablet
    : phone;

function deploymentValue(settings: Settings) {
  const { min, max } = deploymentRange();
  const size = Math.max(min, Math.min(max, settings.deploymentSize ?? normal));
  return { min, max, size, fill: (100 * (size - min)) / (max - min) };
}

export function deploymentAttributes(s: Settings) {
  return `data-rows="${s.twoRowDeployment ? 2 : 1}" style="--deployment-scale:${deploymentValue(s).size / 100}"`;
}

function paintSize(input: HTMLInputElement, value: ReturnType<typeof deploymentValue>) {
  const { size, fill } = value;
  const body = input.closest('.size-body')!;
  body
    .querySelector<HTMLElement>('.size-preview')!
    .style.setProperty('--deployment-scale', String(size / 100));
  body.querySelector('output')!.value = `${size}%`;
  input.style.setProperty('--fill', `${fill}%`);
  input.setAttribute('aria-valuetext', `${size}%`);
}

export function resizeDeployment(root: HTMLElement, settings: Settings) {
  const slider = root.querySelector<HTMLInputElement>('#deployment-size');
  const tray = root.querySelector<HTMLElement>('#deployment-cards');
  if (!slider && !tray) return;
  const value = deploymentValue(settings);
  if (tray) tray.style.setProperty('--deployment-scale', String(value.size / 100));
  if (slider && slider.min !== String(value.min)) {
    slider.min = String(value.min);
    slider.max = String(value.max);
    slider.valueAsNumber = value.size;
    paintSize(slider, value);
  }
}

export function updateDeploymentSize(input: HTMLInputElement, settings: Settings, reset = false) {
  if (reset) input.valueAsNumber = normal;
  const size = input.valueAsNumber;
  const { min, max } = deploymentRange();
  if (!Number.isInteger(size) || size < min || size > max) return;
  if (size === normal) delete settings.deploymentSize;
  else settings.deploymentSize = size;
  paintSize(input, deploymentValue(settings));
}

export function deploymentSizeWindow(s: Settings) {
  const { size, min, max, fill } = deploymentValue(s);
  const on = !!s.twoRowDeployment;
  const cards = [
    'swordsman',
    'archer',
    'giant',
    'goblin',
    'wallbreaker',
    'balloon',
    'wizard',
    'healer',
    'dragon',
    'lightning',
    'heal',
    'rage',
  ] as const;
  return `<div class="modal-body size-body">
    <div class="size-preview" ${deploymentAttributes(s)}>
      <div class="size-samples" aria-hidden="true">
        ${cards.map(sampleCard).join('')}
      </div>
    </div>
    <div class="size-controls">
      <output for="deployment-size">${size}%</output>
      <input type="range" id="deployment-size" aria-label="${labels.SIZE}" min="${min}" max="${max}" step="1" value="${size}" aria-valuetext="${size}%" style="--fill:${fill}%">
      ${button('reset-deployment-size', '', 'size-reset', `aria-label="${labels.RESET} ${labels.SIZE}"`)}
    </div>
    <div class="size-rows">
      <h2>${labels['2_ROW_DEPLOYMENT_BAR']}</h2>
      <button class="size-state" role="switch" aria-checked="${on}" aria-label="${labels['2_ROW_DEPLOYMENT_BAR']}" data-setting-intent="${on}" data-action="two-row-deployment"><b>${on ? labels.ON : labels.OFF}</b></button>
    </div>
  </div>`;
}
