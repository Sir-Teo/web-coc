# Canvas gesture cancellation

September 11, 2026. A canvas press can finish on a DOM control when a drawer or dialog moves under the held pointer. Phaser emits `pointerupoutside` for that release. The village previously handled only `pointerup`, leaving its saved press active until a later canvas release. Starting a DOM gesture could also leave that old press in place.

Outside presses and releases now clear the saved press, drag classification, and pinch distance. Native pointer cancellation, window blur, a hidden page and WebGL context loss clear the same state, stop pan momentum and end an edit drag at its last valid position. Returning to the game or restoring graphics requires a fresh press; an old release cannot become a tap. A canvas press begun while the WebGL context is lost is ignored too, so restoring graphics cannot start a held deployment that began on the unavailable canvas. Ordinary releases clear their saved press before checking whether a dialog blocks the map, and only a gesture that began on the canvas can become a village tap. Already committed building moves retain their last valid position.

`tests/browser/ui-input.spec.ts` presses the real canvas, moves a DOM button under the held pointer, and releases onto it. The test reproduced the retained press before the fix. It verifies cancellation and then opens the shop and switches categories. Repeated shop placement, camera and touch checks cover the neighboring input paths.

`tests/browser/hold-deploy.spec.ts` interrupts a held battlefield press with blur, a hidden page or real WebGL context loss and restoration. It checks unchanged troop reserves after returning and releasing, then a working fresh tap. The existing case also checks a normal held stream and release. Before cancellation was added, the three interruption cases spent troops from the old press.

The broader browser run first exposed an intermittent shop closure. This investigation found and fixed the reproducible stale-press bug; a single failed trace does not prove that every possible drawer interaction race has been eliminated.

A shop drag also ends when the window loses focus, the page is hidden or the HUD is
destroyed. Cancellation removes its temporary window listeners, releases the tracked ghost
and discards the pending placement. A later pointer release cannot buy the building.
`tests/browser/shop-drag-interruption.spec.ts` simulates those interruptions during a real
mouse drag, then releases on valid ground and checks unchanged buildings, gold and elixir,
cleared placement and ghost state, and a usable shop after returning. Before the fix, every
interruption left the drag active and the later release placed a Gold Mine.

Tapping Shop artwork picks the building up for a later map tap, as the Shop's hint promises.
Movement up to seven CSS pixels stays a tap in the Shop. The
sheet moves aside during the press and exposes the map beneath its old position; that
stationary release must still leave placement armed without buying anything. Only the
pointer that started a Shop drag may move its ghost, cancel it or finish it.
The initial pointer event also suppresses compatibility mouse events, which a touch tap
could otherwise send to the newly exposed canvas and turn into an immediate purchase.
`tests/browser/shop-pickup.spec.ts` covers mouse clicks, a small wobble, phone taps, a second
pointer's release and the subsequent deliberate purchase. All four cases failed before
the fix. A Chromium case uses native touch injection to verify that a deliberate touch
drag still makes exactly one purchase. Shop interruption tests share their clear-ground fixture and continue to cover
cancellation and listener cleanup.

## Mouse and touch ownership

Only the primary mouse button starts or ends a map action. Right and middle
clicks cannot spend troops, including when held. On hybrid devices a held
touch keeps its own deployment position when a mouse moves over the map.
A second finger still starts the normal pinch gesture.

## Map pan and pinch

The supplied `assets/csv/client_globals.csv` sets `PAN_THRESHOLD` to 16,
`PINCH_THRESHOLD` to 13, `USE_REAL_WORLD_THRESHOLDS` to false and
`CANCEL_GAME_INPUT_ON_PAN_AND_PINCH` to true. The
[control importer](../scripts/import-apk-battle-controls.py) checks both flags
and records the distances in [battle controls](../reference/hud/battle-controls-19.json).

The browser measures touch travel in CSS pixels, independently of rendering
density. A pan begins at 16 pixels from touch-down. A second finger immediately
cancels the pending tap or deployment. Zoom starts when the distance between
fingers changes by at least 13 pixels from the initial spread. After that,
small changes continue to zoom around the midpoint. Blur or rotation discards
the pair until a fresh gesture begins. Mouse movement, editor drags and
intentional troop painting retain their previous seven-pixel allowance.

CSS units, inclusive comparisons and how travel accumulates are web choices.
The APK settings alone do not specify the coordinate conversion or boundary
comparisons. [Pinch checks](../tests/browser/display-density.spec.ts) cover both
directions at 3× density. [Battle checks](../tests/browser/hold-deploy.spec.ts)
verify a pan cannot spend troops even after the finger moves back to its origin.

## DOM controls during queued rendering

The native-grid audit reproduced a separate lost-click race: a model update scheduled between a Save button’s pointer press and release replaced the button node, preventing its click. HUD structural rendering now waits until active action pointers release or cancel, and resumes on the next animation frame after click dispatch. Window blur also releases this guard. Live counters keep updating while a pointer is held.

An interruption also invalidates the click that Chromium can still emit when
the old touch lifts over a HUD action. A touch started on the surrender
confirmation cannot finish the battle after a blur or hidden-page event.
A fresh touch or keyboard activation can still confirm. The touch regressions
in `tests/browser/hold-deploy.spec.ts` inject real browser touch input and
simulate the lifecycle events separately, then verify replay playback.

Drawers and dialogs retain their DOM when their generated content is unchanged. Their scroll positions are restored only after content replacement, so an unrelated redraw cannot cancel a smooth Army category jump. Changed contents still rerender and preserve the existing focus behavior.

The added browser regression holds a real Save button, triggers a structural update, checks that its node remains connected, then releases and verifies the persisted army name in the model. It also triggers redraws during jumps to Spells and back to Troops. The old implementation failed the mounted-node assertion. Quick-army reload, narrow catalog scrolling, modal focus and replay interaction cases exercise the adjacent flows.

## Keyboard navigation

Press **B** or choose **Builders → Browse all buildings** to find a building
by name, level or tile. Combine a category with a status to narrow the list.
**Upgradable** and **Max level** show a producer's upgrade status even when
resources are waiting. **Collect** follows available storage as it changes.
**In progress** covers construction and upgrades. **Blocked** shows obstacles
such as full storage, missing resources, busy builders or a required Town Hall level.

In the search field, Down Arrow focuses the first match. Enter locates a
single result on the map or focuses the first result when several match.
Reset clears all filters and focuses search. Map cursor announcements use the
obstacles, decorations and banners shown on the current map, including the
scenery setting in practice battles.

Dialog Tab and Shift+Tab wrap through enabled, visible controls, including selects and
textareas. An empty campaign filter still leaves both campaign pickers reachable and
keeps focus inside the dialog. Hidden, disabled and negative-tabindex controls do not
become the trap's endpoints.

The HUD and camera share `src/ui/keyboard.ts` to recognize fields that own keyboard
input. Army dropdowns can use arrows and letter selection while the map cursor is on,
without moving that cursor or triggering map shortcuts. `tests/browser/modal-focus.spec.ts`
covers both cases alongside dialog opening, rerendering and focus restoration.

Troop and spell letter shortcuts accept either case, including Shift and Caps Lock.
Pressing a selected spell's shortcut again deselects it. Dialogs and editable fields retain
their keys. Held spell keys and H act once per press, so key repeat cannot flicker a selection,
cycle heroes or spend an ability after deployment. Camera and map-cursor movement keep their
normal repeats. `tests/browser/spell-shortcuts.spec.ts` exercises every spell binding, uppercase
letters, held keys, repeat toggles, hero abilities and the surrender dialog.

A saved Music preference can start from a printable key, Tab or Enter as well as a pointer
gesture. Modifier-only keys, Escape, browser chords and repeats leave that first activation
available. Both listeners are removed after activation, or cancelled on page exit or failed
boot. `tests/first-audio-gesture.test.ts` checks listener cleanup and key policy;
`tests/browser/audio-activation.spec.ts` verifies keyboard startup after reloading saved settings.

## Browser gestures on phones

October 1, 2026. Several browser gestures could take over during touch play. The canvas already set `touch-action: none`, but the HUD did not:

- **Pull-to-refresh and page bounce.** A downward swipe that started on a HUD panel could pull-to-refresh in Chrome on Android, reloading the page mid-raid, or rubber-band the page in iOS Safari. `html` and `body` now set `overscroll-behavior: none`.
- **Scouting banner pinch.** The banner still blocks battlefield input beneath it. A pinch beginning on the banner also leaves browser zoom alone, including during a viewport rotation after selecting a spell.
- **Double-tap zoom.** Two quick taps on a train or deploy button could zoom the page instead of registering two presses. Buttons now set `touch-action: manipulation`. Shop tiles keep `pan-x`, so a vertical drag still lifts a building out of the shop.
- **Long-press selection and callouts.** Holding a finger still to stream troops or move a building could raise iOS's selection loupe or a callout over nearby HUD text. `body` now disables text selection and the touch callout. Inputs, selects and textareas re-enable selection so the army search and army preset names can still be edited.
- **Context menu.** A long press fires `contextmenu`. Phaser's `disableContextMenu` now cancels it on the canvas. The game has no right-click action, so desktop play loses nothing.
- **Focus zoom.** iOS Safari zooms the page when a field with text smaller than 16px takes focus, and the page stays zoomed after the keyboard closes. With `(pointer: coarse)`, the army search and the Army and campaign pickers now use 16px text. Mouse-driven layouts keep 13px.

`tests/browser/touch-browser-gestures.spec.ts` runs a 3× touch context. It checks the overscroll, touch-action and selection styles. It also checks that a dispatched `contextmenu` on the canvas is cancelled, and that every field reaches 16px while typing in the search still works. A desktop case confirms that mouse layouts keep their 13px text. Without the fix, both touch cases fail. These checks verify the CSS and event contract in Chromium's mobile emulation. They do not replace testing on physical iOS and Android devices.

## Training by tapping portraits

Each available portrait is a focusable button. Tap it or press Enter to prepare one troop
or spell. Hold for 450 ms to begin repeating every 110 ms. The training or
brewing action stops when the camps, Workshop or spell storage are full.
The blue information button opens details independently, even on locked cards.

Swipe from a portrait to scroll the catalog. The browser cancels the pointer
when it takes over the pan. Losing focus, hiding the page and closing the HUD
also stop a held action. The portrait suppresses the iOS image menu and text
selection.

[Touch checks](../tests/browser/army-portrait-tap.spec.ts) exercise taps,
holds, locked units and swipes. The [layout checks](../tests/browser/training-card.spec.ts)
compare the badge and information button with the supplied training exports
and verify keyboard preparation.

## Screen kept on during raids and replays

October 2, 2026. Phones dim and lock the screen after their idle timeout, which can be as short as 30 seconds. Three kinds of play involve little touching: watching a replay, watching the first-run Goblin raid, and waiting on a raid's last troops. A locked phone hides the page, and a hidden page stores the raid settled at its current score.

`src/ui/screen-awake.ts` wraps the [Screen Wake Lock API](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API). The one-second economy timer in `src/main.ts` asks it to keep the screen on while a raid is live or a replay is playing. The Goblin raid plays as a replay. The lock is released in the village, on a finished raid's results, and while a replay is paused or complete. Browsers drop the lock when the page is hidden, so it is requested again when the page returns. If a lock arrives after the raid has ended, it is released immediately. A browser without the API, or one that refuses the request (battery saver, a permissions policy), keeps the device's usual timeout. The lock never enters saves, simulation or replays.

`tests/screen-awake.test.ts` covers holding and releasing, repeated requests, re-requesting after the page is hidden, late grants, refusals and a missing API. `tests/browser/screen-awake.spec.ts` replaces the browser's wake lock with a recorder, because headless browsers refuse real locks. It checks that the village requests nothing, a raid holds one lock across timer ticks, a finished raid releases it, and a replay holds it only while playing. The spec fails without the timer wiring. Whether a phone actually stays on still needs checking on physical devices.

## Pan momentum on touch screens

October 2, 2026. The camera used to stop the instant a finger lifted, even after a quick swipe. Phones scroll with momentum, so it felt abrupt.

`src/game/pan-fling.ts` measures the finger's speed over the last 100 ms of a one-finger pan. On release the camera keeps moving and slows exponentially, with a 325 ms time constant. A release at speed v travels about v × 325 ms. A finger that rested for 50 ms before lifting, a release slower than 0.25 CSS pixels per ms, and a tap produce no glide. Speed is capped at 4 pixels per ms. The decay is integrated exactly, so a glide covers the same distance at 30, 60 or 120 FPS.

`VillageScene` stops the glide in these cases:

- A finger touches the map. A pinch's second finger clears the pan's samples, so pinches end without momentum.
- Anything else moves the camera: the zoom buttons, recenter, or focusing a building.
- A dialog blocks the map.
- The canvas resizes.
- Reduced motion is on.

The glide runs on wall-clock time, like the finger it continues: on slow or throttled frames, Phaser substitutes and caps frame deltas. Mouse dragging has no momentum, so desktop panning is unchanged. The camera never enters saves, simulation or replays.

`tests/pan-fling.test.ts` covers the glide distance and stop, frame-rate independence, slow and resting releases, the end-of-drag window, the speed cap and direction. `tests/browser/pan-fling.spec.ts` dispatches `TouchEvent`s inside the page, because scripted input from outside the page arrives one slow software-rendered frame apart. It checks that a quick swipe glides and settles, and that a resting finger, a tap, a pinch and the zoom buttons each stop the glide. A reduced-motion case checks there is no momentum. Removing the stop on a new press makes it fail. The spec constructs `Touch` objects and runs these cases in Chromium only.

## Vibration

October 2, 2026. Android browsers can vibrate, and a light tap is the usual confirmation that a troop landed. `src/ui/haptics.ts` vibrates for 8 ms on a deploy and 25 ms when a building is destroyed. A raid's result gives a short double pulse, but only when it earned a star. Each kind is throttled, so a held troop stream ticks at most every 90 ms. The haptics follow the existing sound cues: `AudioManager.play` reports every cue to a `feedback` hook before checking whether sound is on, so vibration works with sound off. `main.ts` keeps replays still, including the first-run Goblin raid, which plays as a replay.

Settings has a Haptic Feedback switch, stored as `settings.haptics` (absent means on). It appears only where `navigator.vibrate` exists; iOS Safari has no Vibration API. Haptics never vibrate before the page's first tap, because browsers ignore and warn about vibration before then. Phaser's feature detection reassigns `navigator.vibrate` at boot, so a test stub must be writable.

`tests/haptics.test.ts` covers the patterns, throttling, the off, unsupported and not-yet-tapped cases, and the saved setting. `tests/browser/haptics.spec.ts` replaces `navigator.vibrate` with a recorder. It checks that a real tap-to-deploy pulses once and that the switch turns pulses off. It also checks that replays stay still, that only a starred result celebrates, and that browsers without the API get no switch. Without the `main.ts` wiring, both pulse cases fail. How the pulses feel on physical phones has not been checked.

## Sharing files from a phone

Settings → Export village, and a replay's Export, used to download a JSON file. On a phone that file lands in a Files or Downloads folder, far from where players send things. `src/ui/share-file.ts` takes the file text and, on a touch screen whose browser reports that it can share the file, opens the system share sheet: Messages, AirDrop or cloud storage, for example. Closing the sheet exports nothing, so the village export shows no "exported" toast and no download follows. A mouse still downloads, as does any browser that will not share the file type. Chrome on Android shares no JSON, so it downloads as before. The share call happens within the tap's user activation.

`tests/browser/share-file.spec.ts` replaces `navigator.share` and `navigator.canShare`. On a phone it checks that the village backup and a replay are handed to the sheet with their file names and type, that the village file restores through `parseSaveFile`, and that nothing downloads. It also covers closing the sheet, a browser that will not share JSON, and a desktop mouse. When the share sheet is never chosen, the two sharing cases fail. Existing download, import and recovery specs still pass.

## Select before deploying

Campaign and ladder scouting require a deliberate card or keyboard selection
before a map tap, hold, drag or keyboard cursor can deploy a troop. The tray
starts with a selection prompt. Scouting a defense still opens its range.
Selecting a spell or Hero allows that action directly. Starting another attack
clears the troop selection again. Practice keeps its existing guided and
local setup behavior. Selections remain outside recorded battle state.

The phone regression checks that tapping open grass leaves the first troop
in reserve until the player selects its card.
[Supercell's troop selection rule](https://supercell.com/en/games/clashofclans/blog/news/upcoming-quality-of-life-improvements/)
documents the opening selection requirement.

### Touching the deployment boundary

The APK's [battle controls](../reference/hud/battle-controls-19.json) supply
the red-area warning. Holding a troop or squad on restricted ground displays
that warning, marks the point and plays the invalid-placement sound once.
Sliding onto legal ground starts the stream without another press. Releasing
the finger ends it. A rejected tap, inspection, pan or hold breaks the rapid
tap sequence. A defense tap can still show its range.

For a rapid second tap, the model validates the center first. It tries three
spread positions and uses the center when a position is blocked. Only an
invalid player command should produce an error. The four-troop pattern uses
exact offsets so a point on the legal map edge stays on that edge. A change
of guided Practice objective ends the burst. Replays retain the final legal
positions of individual deployments.

The timing, spread and warning frequency are web choices. The
[touch checks](../tests/browser/campaign-deployment-boundary.spec.ts)
exercise both sides of a fractional edge and the transition from a blocked
hold to legal ground.
