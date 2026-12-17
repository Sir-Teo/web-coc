import source from '../../reference/hud/replay-hud-19.json' with { type: 'json' };
import loot from '../../reference/hud/battle-loot-19.json' with { type: 'json' };
import { GEM_TEXTS } from '../game/gem-costs';
import { nextBattleSpeed, type GameModel } from '../game/model';
import { button, html, n, setText } from './menu-controls';
import { equipmentDemo } from './equipment-demo';
import { icon } from './icons';
import { battleScore } from './battle-score';
import { battleClock, clock } from './battle-clock';
import { signedTrophies } from './battle-controls';
import { replayMarkers, type replayTransportView } from './replay-transport-view';

type View = NonNullable<ReturnType<typeof replayTransportView>>;
const { labels } = source;

function replayTimeText(v: View) {
  return `${v.seeking && !v.scrubbing ? `${clock(v.time)} → ` : ''}${clock(v.position)} / ${clock(v.duration)}`;
}
function replayRangeText(v: View) {
  return `${clock(v.position)} of ${clock(v.duration)}${v.seeking && !v.scrubbing ? `; reconstructing from ${clock(v.time)}` : ''}`;
}
function replayClockNote(v: View) {
  return v.art !== 'ready' ? 'Paused · art pending' : v.seeking ? 'Reconstructing' : '';
}
function replayLootDescription(row: View['loot'][number]) {
  const name = GEM_TEXTS[row.kind];
  return `${name}: ${n(row.remaining)} remaining, ${n(row.received)} recorded credit, ${n(row.lost)} lost to recorded storage limits`;
}
function replayLossText(v: View) {
  return `Lost: ${v.loot
    .filter((row) => row.lost)
    .map((row) => `${n(row.lost)} ${GEM_TEXTS[row.kind]}`)
    .join(' · ')}`;
}
function replayLadderText(v: View) {
  if (!v.ladder) return '';
  return v.ladder.recordedChange !== undefined
    ? `Recorded trophy change: ${signedTrophies(v.ladder.recordedChange)}`
    : `Score stake: ${signedTrophies(v.ladder.scoreStake)} · no home change`;
}
function replayButtonLabel(glyph: string, full: string, short: string) {
  return `${icon(glyph, 17)}<span class="replay-control-label">${full}</span><span class="replay-control-short" aria-hidden="true">${short}</span>`;
}
function replayFirstReason(v: View) {
  return v.firstDeployment === null
    ? 'No troop, hero or spell deployment was recorded.'
    : v.duration <= 0
      ? 'No seekable timeline.'
      : v.seeking
        ? 'Wait for the seek to finish.'
        : v.scrubbing
          ? 'Release the timeline first.'
          : `Jump to the first deployment at ${clock(v.firstDeployment)}.`;
}
function replayJumpReason(v: View, direction: -10 | 10) {
  return v.seeking
    ? 'Wait for the seek to finish.'
    : v.scrubbing
      ? 'Release the timeline first.'
      : !v.canSeek
        ? 'No seekable timeline.'
        : direction < 0 && !v.canBack
          ? 'At the start of the replay.'
          : direction > 0 && !v.canForward
            ? 'At the end of the replay.'
            : direction < 0
              ? 'Jump back 10 seconds.'
              : 'Jump forward 10 seconds.';
}
function replayPlayReason(v: View) {
  return v.complete
    ? 'Replay complete. Restart to watch again.'
    : v.scrubbing
      ? 'Release the timeline first.'
      : v.seeking
        ? `${v.playbackAction} after the seek completes.`
        : v.art !== 'ready'
          ? `${v.playbackAction} when replay art is ready.`
          : `${v.playbackAction} replay.`;
}
export function mountReplayHints(root: HTMLElement, model: GameModel) {
  const range = root.querySelector<HTMLInputElement>('#replay-progress');
  if (!range) return;
  // Let the slider own every drag, even directly over an event marker.
  const markers = replayMarkers(model);
  if (!markers.length) return;
  range.onpointermove = (event) => {
    if (event.pointerType !== 'mouse' || event.buttons) return;
    const width = range.clientWidth - 16;
    const x = event.offsetX - 8;
    const hit = markers.find((marker) => Math.abs((marker.pct * width) / 100 - x) <= 5);
    const title = hit ? `${hit.label} · ${clock(hit.time)}` : '';
    if (range.title !== title) range.title = title;
  };
}

function replayColumn(v: View, attacker: boolean) {
  const heading = attacker ? labels.LOOT_GAINED : labels.AVAILABLE_LOOT;
  return `<div class="replay-loot-rows"><small>${html(heading)}</small>
    ${v.loot
      .map(
        (
          row,
        ) => `<div data-replay-loot="${row.kind}" role="group" aria-label="${html(GEM_TEXTS[row.kind])} ${attacker ? 'gained' : 'remaining'}">
      <img src="/${loot.assets[row.kind].path}" alt="">
      <b ${attacker ? 'data-replay-received' : 'data-replay-remaining'}></b>
    </div>`,
      )
      .join('')}
      ${attacker ? '<small data-replay-loss hidden></small>' : ''}
  </div>`;
}

function replayHeader(model: GameModel, v: View) {
  const split = v.loot.length > 0;
  const rewards = split
    ? replayColumn(v, false)
    : v.ladder?.casual
      ? '<small>Regular battle · No trophy change</small>'
    : v.ladder
      ? `<small>Opponent ${n(v.ladder.opponent)} · +${n(v.ladder.win)} / −${n(v.ladder.loss)}</small><small data-replay-ladder></small>`
      : v.opening
        ? '<small class="practice-note">Watch your defenses fight back. No resources or troops are spent.</small>'
        : '';
  const safety = v.opening || v.origin === 'preview'
    ? ''
    : `<small class="replay-safe-note">${v.firstDeployment === null ? 'No deployments recorded.' : 'No home rewards or cost.'}</small>`;
  return `<div class="battle-replay-top" data-replay-origin="${v.origin}" data-replay-mode="${v.mode}">
    <div class="battle-enemy">
      <span class="eyebrow">${html(split ? labels.HUD_DEFENDER : v.originLabel)}</span>
      <h2>${html(v.name)}</h2>
      ${split ? `<small>${html(v.originLabel)}</small>` : `<small class="replay-mode-label">${html(v.modeLabel)}</small>`}
      ${rewards}${split ? '' : safety}
    </div>
    ${battleClock(model.battle!, `<small data-replay-clock-note>${replayClockNote(v)}</small>`, model.replay)}
    ${
      split
        ? `<div class="replay-attacker">
      <span class="eyebrow">${html(labels.HUD_ATTACKER)}</span>
      <b class="replay-mode-label">${html(v.modeLabel)}</b>
      ${safety}
      ${replayColumn(v, true)}
    </div>`
        : ''
    }
  </div>`;
}

function timeline(model: GameModel, v: View) {
  const events = replayMarkers(model)
    .map(
      (marker) =>
        `<i class="replay-marker ${marker.kind}" style="left:${marker.pct.toFixed(3)}%" title="${html(marker.label)} · ${clock(marker.time)}"></i>`,
    )
    .join('');
  return `<div class="replay-track-wrap">
    <input id="replay-progress" data-action="replay-position" type="range" aria-label="Replay position"
      aria-valuetext="${html(replayRangeText(v))}" aria-description="${v.canSeek ? 'Drag or use the keyboard to select a recorded position' : 'No elapsed timeline in this recording.'}"
      min="0" max="${v.duration || 1}" step="any" value="${v.position}" ${v.canSeek ? '' : 'disabled'}>
    <div class="replay-markers" aria-hidden="true">${events}</div>
  </div>`;
}

function shortcuts(preview: boolean) {
  const replayShortcut = (name: string, content: string, label: string) =>
    button(name, content, 'replay-link', `aria-label="${label}"`);
  return `<div class="replay-shortcuts">
    ${replayShortcut('replay-jump:-10', '−10s', 'Back 10 seconds')}
    ${replayShortcut('replay-jump:10', '+10s', 'Forward 10 seconds')}
    ${replayShortcut('replay-skip', replayButtonLabel('SkipBack', 'First deployment', 'First'), 'First deployment')}
    ${replayShortcut('replay-next-event', replayButtonLabel('SkipForward', 'Next event', 'Next'), 'Next event')}
    ${preview ? '' : replayShortcut('replay-export', replayButtonLabel('Download', 'Export replay', 'Export'), 'Export replay')}
    ${replayShortcut('replay-restart', replayButtonLabel('RotateCcw', 'Restart', 'Restart'), 'Restart')}
  </div>`;
}

export function replayHUD(model: GameModel, v: View) {
  const preview = v.origin === 'preview';
  const back = preview ? 'Back to details' : v.opening ? 'Back to village' : 'Back to log';
  const exit = button(
    'replay-exit',
    back,
    'replay-exit',
    v.opening || preview ? '' : 'aria-description="Return to the Battle Log without changing the village."',
  );
  const pause = button(
    'replay-pause',
    '',
    'replay-toggle',
    `aria-label="${v.playbackAction}" data-replay-intent="${v.playbackAction}"`,
  );
  const speed = button('replay-speed', `${v.speed}×`, 'replay-speed', 'aria-keyshortcuts="1 2 4"');
  const status = `<div class="replay-status"><strong aria-live="polite">${html(v.status)}</strong><span id="replay-time">${html(replayTimeText(v))}</span></div>`;
  const slug = model.replay?.preview?.equipmentSlug;
  if (slug) {
    return equipmentDemo(model, slug, { title: v.name, phase: v.phase, status, track: timeline(model, v), pause, speed });
  }
  const kind = v.opening ? 'goblin-raid-controls' : 'replay-transport';
  return `${replayHeader(model, v)}
    <section class="replay-controls ${kind}" data-replay-phase="${v.phase}" aria-label="${v.opening ? 'Goblin raid' : 'Replay playback'}">
      ${battleScore(model.battle!, '', 'replay')}
      ${status}
      ${v.opening ? '' : timeline(model, v) + shortcuts(preview)}
      <div class="replay-buttons">
        <span aria-hidden="true">${html(labels.REPLAY_SPEED)}</span>
        ${v.opening ? '' : pause}${speed}
      </div>
      ${exit}
    </section>`;
}

function attr(el: Element, name: string, value: string) {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

function patchHeader(root: HTMLElement, v: View) {
  const top = root.querySelector('.battle-replay-top');
  if (!top) return;
  setText(top.querySelector('[data-replay-clock-note]'), replayClockNote(v));
  for (const row of v.loot) {
    const description = replayLootDescription(row);
    top.querySelectorAll(`[data-replay-loot="${row.kind}"]`).forEach((el) => {
      if (el.getAttribute('title') === description) return;
      const amount = el.querySelector('b')!;
      setText(
        amount,
        n(amount.hasAttribute('data-replay-remaining') ? row.remaining : row.received),
      );
      attr(el, 'aria-description', description);
      attr(el, 'title', description);
    });
  }
  const loss = top.querySelector<HTMLElement>('[data-replay-loss]');
  if (loss) {
    if (loss.hidden === v.lost) loss.hidden = !v.lost;
    setText(loss, v.lost ? replayLossText(v) : '');
  }
  if (v.ladder) setText(top.querySelector('[data-replay-ladder]'), replayLadderText(v));
}

export function patchReplayHUD(root: HTMLElement, v: View, pressed: boolean, lastInput: number) {
  const transport = root.querySelector<HTMLElement>('.replay-controls');
  if (!transport) return;
  attr(transport, 'data-replay-phase', v.phase);
  attr(transport, 'data-replay-seeking', String(v.seeking));
  setText(transport.querySelector('.replay-status strong'), v.status);
  setText(transport.querySelector('#replay-time'), replayTimeText(v));
  patchHeader(root, v);
  const range = transport.querySelector<HTMLInputElement>('#replay-progress');
  if (range && !v.scrubbing && performance.now() - lastInput > 300) {
    if (range.value !== String(v.position)) range.value = String(v.position);
    attr(range, 'aria-valuetext', replayRangeText(v));
  }
  // Hold the displayed intent until release, even when the seek completes mid-press.
  if (pressed || v.scrubbing) return;
  const speed = transport.querySelector<HTMLButtonElement>('.replay-speed')!;
  const reason = `Change to ${nextBattleSpeed(v.speed)}×. Use 1, 2 or 4 to set speed.`;
  setText(speed, `${v.speed}×`);
  attr(speed, 'aria-label', `${labels.REPLAY_SPEED} ${v.speed}×`);
  attr(speed, 'aria-description', reason);
  attr(speed, 'title', reason);
  if (!range) return;
  if (range.disabled === v.canSeek) range.disabled = !v.canSeek;
  const control = (action: string, enabled: boolean, reason: string) => {
    const el = transport.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)!;
    if (el.disabled === enabled) el.disabled = !enabled;
    attr(el, 'title', reason);
    attr(el, 'aria-description', reason);
    return el;
  };
  const play = control('replay-pause', v.canPlay, replayPlayReason(v));
  attr(play, 'data-replay-intent', v.playbackAction);
  attr(play, 'aria-label', v.playbackAction);
  if (transport.classList.contains('replay-transport')) {
    control('replay-jump:-10', v.canBack, replayJumpReason(v, -10));
    control('replay-jump:10', v.canForward, replayJumpReason(v, 10));
    control('replay-skip', v.canFirst, replayFirstReason(v));
    control('replay-next-event', v.canNext, 'Jump to the next deployment, spell or ability.');
  }
  const again = v.phase === 'complete';
  const restart = control('replay-restart', v.canRestart, 'Restart at the current playback speed.');
  attr(restart, 'aria-label', again ? labels.REPLAY_PLAY_AGAIN : 'Restart');
  setText(
    transport.querySelector('.replay-buttons > span'),
    again ? labels.REPLAY_PLAY_AGAIN : labels.REPLAY_SPEED,
  );
  if (v.origin !== 'preview') control('replay-export', v.canExport, 'Export a portable replay file (512 KB limit).');
}
