import type { GameModel } from '../game/model';
import { campaignStage } from '../game/campaign-catalog';
import { campaignAmount, campaignResourceKeys, hasRaidLoot } from '../game/campaign-loot';
import { ladderTrophies } from '../game/ladder';
import {
  replayTimelineMarkers,
  nextReplayEventTime,
  type ReplayTimelineMarker,
} from './rea-helpers';
import { battleModeInfo } from './battle-scout-view';

// The recording is immutable during playback. Rebuilding this index on every tick
// would re-sum every simulation step even when the timeline is off screen.
const timelines = new WeakMap<
  object,
  { events: ReplayTimelineMarker[]; markers: ReplayTimelineMarker[] }
>();
function replayTimeline(model: GameModel) {
  const recording = model.replayRecording();
  if (!recording || !model.replay || model.goblinRaid) return;
  let timeline = timelines.get(recording);
  if (!timeline) {
    const events = replayTimelineMarkers(recording.steps, recording.actions, model.replay.duration);
    // Keep dense troop drops legible on the track without losing navigation targets.
    let lastTroopPct = -Infinity;
    const markers = events.filter(({ kind, pct }) => {
      if (kind !== 'troop') return true;
      if (pct - lastTroopPct < 1.8) return false;
      lastTroopPct = pct;
      return true;
    });
    timeline = { events, markers };
    timelines.set(recording, timeline);
  }
  return timeline;
}
export function replayMarkers(model: GameModel) {
  return replayTimeline(model)?.markers ?? [];
}
export function nextReplayMarker(model: GameModel) {
  return model.replay
    ? nextReplayEventTime(replayTimeline(model)?.events ?? [], model.replay.time)
    : null;
}

export function replayOriginFor(model: GameModel) {
  if (model.replay?.preview) return 'preview';
  if (model.goblinRaid) return 'opening';
  return model.replay?.recordId === null ? 'shared' : 'local';
}

export type ReplayArtState = 'ready' | 'loading' | 'offline';

/** Read-only playback display. It never uses the viewer's resource balances to calculate the recording. */
export function replayTransportView(
  model: GameModel,
  art: ReplayArtState = 'ready',
  scrub?: number,
) {
  const r = model.replay,
    b = model.battle;
  if (!r || !b) return null;
  const opening = model.goblinRaid;
  const preview = r.preview;
  const origin = replayOriginFor(model);
  const modeInfo = battleModeInfo(b);
  const mode = !b.practice && !b.ladder && b.catalog !== 'goblin-v1' ? 'legacy' : modeInfo.mode;
  const modeLabel = opening
    ? 'VILLAGE DEFENSE'
    : mode === 'legacy'
      ? 'LEGACY VALLEY RAID'
      : modeInfo.modeLabel;
  const name = preview
    ? `${preview.title} · Level ${preview.level}`
    : b.practice && origin === 'shared'
      ? 'Shared village'
      : modeInfo.name;
  const scrubbing = scrub !== undefined;
  const position = Math.max(0, Math.min(r.duration, scrub ?? (r.seeking ? r.seekTarget : r.time)));
  const phase =
    art === 'offline'
      ? 'offline'
      : art === 'loading'
        ? 'loading'
        : scrubbing
          ? 'scrubbing'
          : r.seeking
            ? 'seeking'
            : r.complete
              ? 'complete'
              : r.paused
                ? 'paused'
                : 'playing';
  const playbackAction = model.replayPlaybackPaused ? 'Play' : 'Pause';
  const seekingText = model.replayPlaybackPaused ? 'Seeking…' : 'Seeking… then playing';
  const status =
    r.seeking && !scrubbing
      ? seekingText +
        (art === 'offline' ? ' · reconnect to continue' : art === 'loading' ? ' · loading replay' : '')
      : phase === 'offline'
        ? 'Reconnect to load the replay'
        : phase === 'loading'
          ? 'Loading replay…'
          : phase === 'scrubbing'
            ? 'Choose replay position'
            : opening
              ? phase === 'complete'
                ? 'The raid is over'
                : phase === 'paused'
                  ? 'Raid paused'
                  : 'Goblins attacking…'
              : phase === 'complete'
                ? 'Replay complete'
                : phase === 'paused'
                  ? 'Replay paused'
                  : 'Watching replay';
  const first = model.replayFirstDeploymentTime;
  const seekable = !opening && r.duration > 0;
  const jumps = seekable && !r.seeking && !scrubbing;
  const available = b.availableLoot ?? campaignStage(b.index, b.catalog);
  const loot =
    !hasRaidLoot(b)
      ? []
      : campaignResourceKeys(available).map((kind) => {
          const total = campaignAmount(available, kind);
          const taken = campaignAmount(b.lootTaken ?? b.loot, kind);
          const received = campaignAmount(b.finished && b.result ? b.result : b.loot, kind);
          return {
            kind,
            total,
            taken,
            remaining: Math.max(0, total - taken),
            received,
            lost:
              b.finished && b.result?.lostLoot
                ? campaignAmount(b.result.lostLoot, kind)
                : Math.max(0, taken - received),
          };
        });
  const record =
    r.recordId === null ? undefined : model.state.raidLog?.find((entry) => entry.id === r.recordId);
  const ladder = b.ladder
    ? {
        casual: b.ladder.casual,
        opponent: b.ladder.opponent,
        win: b.ladder.win,
        loss: b.ladder.loss,
        scoreStake: ladderTrophies(b.ladder, b.stars),
        recordedChange: r.complete ? record?.result.trophies : undefined,
      }
    : undefined;
  return {
    origin,
    originLabel: preview
      ? `${preview.family.toUpperCase()} PREVIEW`
      : opening
        ? 'GOBLIN RAID'
        : origin === 'shared'
          ? 'SHARED REPLAY'
          : 'ATTACK REPLAY',
    mode,
    modeLabel: preview
      ? preview.family === 'guardian'
        ? 'TOWN HALL 18'
        : 'DEMONSTRATION'
      : modeLabel,
    name,
    phase,
    status,
    art,
    opening,
    scrubbing,
    position,
    time: r.time,
    duration: r.duration,
    seeking: r.seeking,
    complete: r.complete,
    speed: r.speed,
    playbackAction,
    firstDeployment: first,
    loot,
    lost: loot.some((row) => row.lost > 0),
    ladder,
    canPlay: seekable && !r.complete && !scrubbing,
    canSeek: seekable,
    canBack: jumps && r.time > 1e-9,
    canForward: jumps && r.time < r.duration - 1e-9,
    canFirst: jumps && first !== null,
    canNext: jumps && replayMarkers(model).length > 0,
    canRestart: !opening && !scrubbing,
    canExport: !preview && !opening && !!model.replayRecording(),
  };
}
