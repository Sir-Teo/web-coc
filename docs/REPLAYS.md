# Recorded attacks

The latest five completed campaign or practice attacks can be watched again with **Watch replay**, from their result screen or the village's Battle log. The log keeps twenty result summaries.

Playback has pause/play, restart, a draggable timeline, ±10-second jumps, First deployment, and 1×/2×/4× speed. Space toggles pause. Camera dragging, zooming, and defense inspection remain available; deployment, spell casting, hero activation, and surrender are disabled. Completion leaves the battlefield visible, with Restart and Back to log available. Replay controls adapt to phone portrait and landscape widths.

**Next event** jumps to the next recorded deployment, spell or hero ability
and wraps to the first after the last. Closely spaced troop drops can share
a visual marker. You can still visit each distinct time, and a single jump
applies all inputs recorded at that time.

Compact screens keep every action visible with icons and short captions for
Play/Pause, Restart, First deployment, Export and Back to log. Accessible
names and tooltips retain their full labels; keyboard order, slider scrubbing and speed selection stay
the same. All targets remain at least 44×44 pixels. The responsive browser test
also bounds panel height at 190 pixels in narrow portrait and 100 pixels in
short landscape, leaving more of the recorded battlefield visible. Desktop controls
retain their text labels.

## Battle Log receipts and archived cargo

The [Battle Log audit](history/UI-PAGE-ITERATIONS.md#42--battle-log) distinguishes the
current native campaign, fan-made raids, provided-army lessons, Ladder,
local practice and legacy valley records. Actual historic score, elapsed
time, credited/lost loot, trophy changes, net army use and hero abilities
remain visible after a recording is no longer available. The 20-result
limit and five-recording retention rule are unchanged. Watch and Export
operate on the exact compatible record; older, discarded, limited and
no-longer-retained recordings have an explanation instead. Open shared
replay is always reachable above the scrolling history.

New local siege-cargo practice records include the optional
`RaidRecord.practiceCargo` setup independently of replay data. Its Castle
level and ordered troop counts/levels are captured at entry, including a
checkpoint settlement and a battle that cannot retain its recording.
The optional field is validated against the pinned siege-cargo rules and,
when a replay exists, must agree with that replay's setup. Older records
with cargo data in the recording display it and retain it when the
recording is subsequently pruned or omitted from a backup; records with
neither source do not invent historical cargo. Backups without replays preserve
the new field. No combat/replay version change is needed.

Review cargo reopens the local editor with the historical troop counts,
using the current village's research, Castle capacity and prepared siege
for the next practice. Missing or locked requirements remain visible;
the review changes no home stock, and Start practice rechecks the gate
without spending the home army. Back and Escape return to the
originating history record. Campaign and lesson retries share the current
campaign gate, Ladder uses a current opponent offer, and an empty army
can be prepared before practice. Stable record-specific actions preserve
scroll and focus after Scout, Army and replay returns. Historic legacy
valley summaries never retry against a coincidentally numbered current
native stage. These are local interface and routing choices; exact native
history-screen presentation remains unverified.

## Replay transport and recorded context

The [Replay transport audit](history/UI-PAGE-ITERATIONS.md#43--replay-transport)
uses the recorded mode, opponent, score, battle phase clock and resource
snapshot. Remaining and recorded-credit loot are distinct; recorded
storage losses are identified without using the viewing village's
wallet. Local Ladder playback can show the recorded trophy change
at completion, including the original trophy floor. Shared playback
shows the score stake, not an invented viewing-village balance.

The transport distinguishes playing, paused, complete, selecting a
position, reconstructing, waiting for art and offline art recovery.
During a pending seek the selected timeline target and the actual
reconstruction position are both visible. The requested play/pause
state still controls arrival. Keyboard and pointer scrubbing cancel
queued playback and pause before committing the new position; blur,
visibility loss and rotation discard an interrupted drag. The slider
and controls remain mounted within the same playback session.
A stale pressed Play/Pause label cannot reverse its newer intent,
and an old transport action cannot affect a replacement recording.

The backward/forward jumps stop at their actual boundaries. First
deployment is based on the first recorded troop, hero or spell action;
it is unavailable if no deployment was recorded. A zero-duration
recording has no seekable timeline. Restart recreates the recording and
keeps the chosen 1×, 2× or 4× speed. Open shared files and local
recordings use the same portable Export action. The introductory
Goblin raid retains the simpler speed and Return to village controls
rather than a separate hidden pause/seek workflow. No combat version
or replay file schema change is required. Presentation and wording
are local choices, not a matched original-client transport capture.

## Reproduction and isolation

`src/game/replay.ts` defines a versioned initial snapshot containing the actual enemy layout, defense levels and upgrade state, original army/spells, troop and spell research levels, King level/Town Hall, and starting unit identifier. A compact event stream records successful troop deployments, spell casts, hero deployment, manual hero activation, and battle termination, in order at simulation-step boundaries. Failed inputs and selection/camera movements are not recorded. The actual simulation deltas are preserved, including scouting time. Automatic hero activation, traps, mortar impacts, and combat outcomes are reproduced by the normal simulation.

Troop and spell research levels are frozen at attack entry. Research that finishes at home during an attack applies to the next attack. While watching a replay, home research advances from the home level, never from the recorded troop or spell level. This closes a timing dependency that would otherwise change damage midway through a recording.

Playback runs a separate GameModel and exposes only its battlefield to the scene. It never spends home troops or spells, pays loot, changes trophies/stars/statistics, or appends a result to the home log. Home collectors and upgrade timers continue their normal wall-clock behavior while watching. Restart creates a fresh simulation from the stored snapshot, so later layout changes, upgrades, or empty army camps cannot alter an old replay.

## Persistence and limits

New recordings stay inline in the synchronous local backup until IndexedDB
confirms their separate payloads. An immediate reload or an interrupted database
write can therefore recover the recording as well as its result summary. Once
confirmed, the backup drops its inline payloads and routine village saves remain
small. Completion of an older transaction leaves a newer backup intact. If a
fresh recording exceeds local-storage quota, the smaller village backup still
saves while IndexedDB stores the payload. The existing village and replay file
formats are unchanged.

`tests/save.test.ts` covers the pre-commit backup, cleanup, concurrent writes,
database failure and quota fallback. The desktop and phone recording workflows
in `tests/browser/replay.spec.ts` exercise immediate reload and playback from
the recovered log.

Barracks, Laboratory and Spell Factory health is captured in each battle snapshot, so the new home-village values do not reinterpret old recordings. A replay regression checks exact playback of the former Barracks health after the viewing village has adopted the new table.

Recordings travel with normal IndexedDB/localStorage saves and JSON export/import. Import validation bounds step/action counts, timestamps, coordinates, types, research, hero values, and initial building data. Existing saves and result records without a replay remain valid. Only the latest five result entries retain recording payloads; all twenty retain their summaries.

`REPLAY_VERSION` in [`replay.ts`](../src/game/replay.ts) is the current recording version; version 34
is the oldest that plays. Increase it whenever a change to combat rules or campaign multipliers
affects playback. An older recording plays with the rules of its own version, and one from before
version 34 stays in the save as a result summary. The [version history](history/REPLAY-VERSIONS.md)
lists what each one changed. There is no hosted replay sharing, defense replay or recording of online
opponents.

Each new recording is bounded to 60,000 steps (50 minutes at the normal fixed 20 Hz), 2,000 inputs, 700 carried troops and 100 carried spells, sufficient for the supported village catalog. Normal playback and seeking process at most 100 recorded steps per update and yield after an 8ms work budget (checked between simulation steps). Playback carries up to 250 ms forward between updates, or enough for the next step if it is longer. Pausing and changing speed preserve partial steps. This keeps very small imported deltas from exhausting the full recording in a single frame. Untimed campaign scouting records no idle frames. Unsupported debug step durations or oversized recordings disable recording without interrupting the attack and the result log explains why. Earlier combat versions keep their 6,000-step (230-second) limit. A developer-tool forced victory deliberately discards its recording, since direct hitpoint edits are not player inputs.

## Seeking and portable files

The timeline accepts pointer dragging and keyboard Home/End. Changes snap to a recorded simulation boundary. Jump ±10 seconds for a quick review, or use First deployment to skip scouting. Scrubbing pauses playback. Button-based jumps preserve whether playback was running or paused; seeking backwards from a completed replay leaves it paused for inspection.

Seeking reconstructs an isolated simulation from the initial snapshot in chunks of at most 100 simulation steps per update. Reconstruction emits no sound or combat effects. The cloud transition plays when entering or restarting a replay and stays off during timeline jumps. The timeline stays usable during reconstruction. Releasing another scrub supersedes pending work and leaves playback paused. Exiting cancels pending work. The battlefield switches to the reconstructed state only when it is ready; camera position and zoom stay put. Scene sprites and transient combat effects are reset, so buildings and troops that were destroyed later can reappear correctly. The slider stays mounted throughout a pointer drag even if another HUD update occurs.

The player keeps up to 36 in-memory battle snapshots at roughly ten-second intervals. Each snapshot remembers which walls the Jump spell opened on the previous tick so that rewinding preserves troop routes. Rewinding within the cached portion retains later snapshots, so a forward seek can resume from the closest one at or before its target. Restarting or opening another recording clears the cache. The recording file and action order are unchanged.

**Export replay** in the log or playback controls creates a `.crown-replay.json` file. **Open shared replay** in the log accepts that file, including when the local log is empty. All playback controls provide at least 44×44 CSS-pixel targets on supported portrait and landscape screens. Shared replays are temporary: they never become a village result record and close on page reload. Keep the downloaded file to watch it again or send it using your own preferred channel.

`src/game/replay-file.ts` owns the separate `crown-clan-replay` file envelope, version 1. Exports whitelist combat fields, clear collector inventories, and exclude village balances, presets, log history, and unknown imported fields. The replay includes raid-capped loot capacity needed to reproduce the result, without exporting wallet balances or total storage capacity. Files are capped at 512 KB and checked against the replay validator and current combat version. Village backups, malformed files, and incompatible versions are rejected without changing the active village or playback. A shared recording cannot interrupt a live attack. No file is uploaded to a service.

## Verification

Eight simulation/save tests cover exact campaign and practice combat reproduction; all seven troop types and three spells; manual and automatic hero activation; traps and mortar fire; research finishing during a raid; scouting timeout and automatic termination; pause/speed/restart; JSON round trips; retention/version handling; and malformed data rejection. Equality checks include unit positions and health, building damage, targets, paths, active spells, traps, shells, loot, and destruction. The home save is compared before and after playback.

Two browser tests create attacks through real pointer deployment, surrender, reload the save, and play them from the log on desktop and phone. They verify pause, speed, completion, restart, exit, control bounds, unchanged army/rewards/history, and absence of page errors. Screenshots are in `output/playtest/replay-desktop.png` and `output/playtest/replay-phone.png`.

Production Chromium and WebKit additionally passed recorded campaign playback at 844×390, including pause, speed, restart, exit, and unchanged resources/army. Landscape Battle log navigation is now reachable through a two-column village tool rail. Reports and screenshots are under `output/playtest/replay-production-*`.

Six additional model tests cover seek equivalence at earlier/later/final positions, silent reconstruction, superseding requests, cancellation, playing/paused state, First deployment, standalone replay round trips, export filtering, invalid files, version/size limits, and active-attack guards. Three additional browser scenarios exercise keyboard and pointer scrubbing, live HUD updates during dragging, revived sprites, camera preservation, file downloads/uploads, repeated imports, error feedback, and persistence isolation. Screenshots: `output/playtest/replay-seek-*` and `output/playtest/replay-imported.png`.

The September 11 audit added regression coverage for nearly full storages, exact replay results, viewing-village capacity independence, research completion while watching older levels, tiny imported time steps, roster limits, saveable oversized debug raids, and older recording retention. Invalid new recordings are omitted before saving their result; older combat versions retain their original validation limits and remain readable as summaries.

A September 12 browser regression found that live HUD updates could overwrite a pointer-dragged slider when it lacked keyboard focus. `updateLive` now preserves the value throughout pointer scrubbing, independently of focus. The browser test deliberately blurs the held slider, triggers a model update, verifies its exact unquantized input value, and completes the drag. Keyboard seeking and post-release reconstruction remain unchanged.
