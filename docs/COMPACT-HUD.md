# Compact village controls

**Settings → Display → Compact village** hides roster cards at home. Edit Army
stays available and deployment still shows all cards. The saved preference
also puts Battle and Build beside Edit Army on narrow portrait screens.

The previous HUD positioned side tools using a percentage of screen height while independently anchoring Attack, Collect and Shop to the bottom. At 844×390, pressing the center of Zoom out actually hit Collect. Shorter portrait and landscape views also put activity buttons behind Attack or moved controls beyond the viewport. The old landscape breakpoint excluded phones narrower than 701 CSS pixels.

`src/ui/compact-hud.css`, imported after the base stylesheet, gives short views explicit control rows and space for the army tray. Camera, Settings and activity buttons have 44×44 CSS-pixel targets. Their hit areas are checked directly; DOM visibility alone did not catch the old obstruction.

- Up to 700 pixels high, side tools use compact grids and explicit clearance above the bottom actions. Edit mode has a single row of three camera controls.
- On narrow portrait views, Collect and Manage stack between Battle and Build. The stack accounts for asymmetric safe areas. The decorative village caption is omitted to leave that row clear. The camera/settings grid stays at the right edge and the activity grid at the left.
- Landscape views up to 600 pixels high and at least 4:3 place Battle, army, Collect and Build in one bottom row. Settings and the camera row sit above the right-hand actions. Explicit button sizes replace the previous blanket scale transforms in this layout.
- The landscape army tray hugs a short roster instead of stretching an empty panel across the map. Larger rosters keep horizontal scrolling. Its available region reserves 103 pixels after the left inset and 207 before the right inset for the adjacent controls and their gaps.
- Edge variables include browser safe-area insets. A touch regression reserves 44 pixels on each side and 21 at the bottom in a 568×320 view; this verifies the CSS spacing contract, not a physical notch/home-indicator device.

The new rules preserve the existing game actions, modal/drawer behavior, art, camera coordinates, economy, save format and combat rules. Above 1050 pixels wide and 600 pixels tall, the army tray reserves space for Battle on the left and both Collect and Build on the right. A long roster scrolls inside those bounds.

## Battle and Build

The two corners use the same icon box, label size and button dimensions. The navigation follows [Supercell’s published interface guide](https://supercell.com/en/games/clashofclans/blog/news/weve-revamped-the-clash-of-clans-user-interface/). This comparison covers the grouping of actions. The Android package exited at startup on both test devices, so the screenshots and measurements come from Crown & Clan.

- **Battle** opens Campaign with the existing army, practice and ladder routes. Log opens the raid history with a return to Campaign. The campaign alert travels with Battle. Items replaces the duplicate map shortcut.
- **Build** opens All. The first group links to Upgrades, Research, Heroes, Gear, Pets and Layout. The building catalog remains in the same scroll strip. Closing a detail window restores focus to its launcher. The builder counter and Edit shortcut still work independently.
- On short screens the six links occupy three columns. At widths of 414 pixels or less they use two columns to leave room for the first price. The catalog keeps its existing resource shortcuts and Treasure tab.

`tests/browser/game-navigation.spec.ts` checks the routes and the first purchase across four touch sizes. `tests/browser/builder-menu.spec.ts` uses the builder counter for one upgrade and Build for the next one, then reloads to check the reservation and price.

### Returning from linked menus

`src/ui/menu-path.ts` keeps the panel names, their Back links and the path to the original launcher. Each linked panel records its parent before the HUD replaces the DOM. Army preparation, scouts and replays carry that path while the battle log is unmounted. Closing a directly opened Log still returns to the village. The path stays out of the saved game.

`src/ui/hud-focus.ts` identifies the original control by ID or by action and occurrence. This lets focus follow a button whose label changes after training. The empty log action, for example, becomes Practice once the army is ready. The drawer heading receives focus when a dialog opens Army.

For a missing facility, `FACILITIES` in `src/ui/hud.ts` maps the panel to its building key. Both the link label and destination use that key. Builder suggestions and facility links share the catalog lookup, which reads the category from the building definition. **Find** reveals the card without initiating placement. After closing the catalog the player can use Build again.

`tests/browser/game-navigation.spec.ts` exercises Battle → Log → Army → Quick armies and the return after training. `tests/browser/first-raid-coach.spec.ts` covers the return through a completed replay. Facility tests check that the relevant price is fully in the viewport before Playwright can scroll to it on activation.

## First village walkthrough

`src/ui/village-coach.ts` chooses the next unfinished step and checks the visible hit area of its target. The highlight follows drawer scrolling and rotation. When the next action is offscreen, **Show All** returns to the full Build catalog and **Show troops** resets the Army filters. Both bring the next eligible control into view and leave the actual purchase or training to the player.

`src/ui/village-coach.css` keeps the instructions above short drawers. During Army guidance at heights up to 760 CSS pixels the tutorial uses the header space until the drawer closes. Build keeps the wallet visible. The touch regression in `tests/browser/coach-iteration.spec.ts` taps the highlight by screen coordinates so automatic scrolling cannot conceal an unreachable button.

## Battle deployment controls

Live and scouting battle controls also use separate rows at widths up to 700 pixels. The
Surrender/Return and speed buttons sit above the complete deployment tray, including its
wrapped hint. The speed button has a 44-pixel target. Fixed offsets previously placed these
buttons on the hint at 320 and 390 pixels wide. `tests/browser/battle-deployment-layout.spec.ts`
checks troop and hero hints, both battle states, viewport bounds and actual hit areas across
eight portrait, landscape and breakpoint sizes. The adjacent speed and notification checks
cover changing speed and keeping battle toasts clear.

Deployment hints follow actual remaining stock: an exhausted troop says “All deployed”.
Spells retain their existing automatic switch to the next available spell, then return to
the troop hint when none remain. A hero-only army begins with a selection prompt. Once a
siege machine deploys, all siege cards become unavailable for that attack while preserving
the unused reserve counts. Their accessible labels include the reserve count and restriction, and the selected
machine's hint states the one-per-attack rule. Initial rendering and live count updates use
the same availability check. `tests/browser/deployment-availability.spec.ts` covers depletion,
card identity during live updates, hero selection and siege restrictions after both live and
full refreshes.

## Tall phones

The compact rules stop at 700 pixels high, so most phones in portrait (390×844 and taller) still used the narrow-width layout. An October 2026 audit at 390×844 found a 33×35 Settings button, 29×30 camera buttons, 19×24 resource "+" buttons, 33×35 dialog close buttons and 49×27 Settings switches.

With a coarse pointer and a view taller than 700 pixels, Settings and the three camera buttons are now 44×44. Some controls have no room for bigger art, so a transparent `::after` grows the area a finger can press instead. The insets include each button's own border, because `::after` is placed from the padding edge.

- Resource "+": 43×38, stopping short of the bar and of the next row, 39 pixels away.
- Dialog close buttons: 45×47. A drawer's close button does not reach left over its scrolling tabs.
- Settings switches: 53×45, within their own setting row.
- The building card's borderless ×: 44×48 of open card, up from 24×28 on landscape phones. The wall card keeps its own 44-pixel close button.
- The compact builder and help buttons expand vertically to make room for a 44-pixel touch. The [profile and trophy buttons](../reference/hud/README.md#village-profile) each reserve at least 44 pixels and open Achievements.

Mouse layouts are unchanged. `tests/browser/touch-targets.spec.ts` hit-tests points just outside each drawn control. It checks that neighbouring "+" buttons do not overlap, and taps beside the art with a real touch. Without the rules, both cases fail. The dense touch case above still passes with the larger areas. Unlocked army tiles stretch taller than their content (287 against 248 pixels at 390×844). On tall touch views, Add and Brew grow to 40 pixels into that room, ×5, Fill, Remove and All grow to 36, and Remove and All sit 8 pixels apart. Locked tiles keep their size: they are already the tallest, and their controls are disabled. The army strip therefore scrolls no further than before (338 pixels of content in a 306-pixel strip, before and after). Shorter touch screens have less room, so their rows grow only as far as the measured space allows. In landscape from 375 to 700 pixels high, the bulk and remove rows are 31 pixels; tiles there have 13 to 64 spare pixels. On a 375×667 portrait phone, which has 18 spare pixels, they are 33. Remove and All sit 8 pixels apart on both. 568×320, 360×640 and 320×568 have no room and keep 25–27 pixels. Strip scrolling is unchanged at every measured size. `tests/browser/army-touch.spec.ts` checks the sizes on every unlocked tile of a developed village, at tall, landscape and 375×667 sizes, and checks that no tile's content spills out of its box. It also trains a troop with a tap and confirms mouse layouts keep the compact tiles. The Shop's category tabs grow from 30 to 44 pixels. The sheet sizes to its content, so it gets 14 pixels taller and its building strip keeps its 191 pixels; the same spec checks both.

## Dialogs and safe areas

The page uses `viewport-fit=cover`, and the installed iOS app draws under a translucent status bar, so dialogs must avoid device insets as the HUD does. The dialog backdrop padded a fixed 12 pixels on phones, which is not enough. With iPhone insets emulated, a full-height dialog reached 47 pixels under the status bar and Dynamic Island in portrait. Its close button reached 27 pixels in. In landscape, the dialog reached 11 pixels under the notch.

`.modal-backdrop` now pads each side by `max(--backdrop-pad, env(safe-area-inset-*))`, with a base of 30, 12 or 10 pixels by breakpoint. Dialogs and the raid result cap their height at 100% of that padded box, instead of `100dvh` less the base padding. With no insets the size is the same.

`tests/browser/safe-area.spec.ts` sets real `env()` insets through Chromium's `Emulation.setSafeAreaInsetsOverride`: 59/34 pixels in portrait and 59/59/21 in landscape. It opens the campaign list, which fills a phone, checks that the dialog and its close button stay inside the safe area, and closes the dialog with a tap. A third case confirms the unchanged 12-pixel margin without insets. Before the fix, both inset cases failed. Physical notched devices have not been checked.

## Windows and the Shop on phones

A scripted audit opened every window and both drawers at 390×844 with a coarse pointer. It hit-tested points around each control's centre to measure the area a finger can actually press. The script is `output/scratch/touch-audit.mjs`, which is not committed.

It found two layout bugs and a set of small controls.

- **Laboratory:** at phone width the research cards overflowed the window and the second column was cut off. A card's button label does not wrap, and the grid's `1fr` columns grew to fit it. The columns are now `minmax(0, 1fr)` and the labels wrap ("Requires laboratory 1" takes two lines).
- **Settings:** the three backup buttons sat in one row that did not wrap, so "Import backup" was cut off at the right edge. The row now wraps.
- **Small controls in windows:** with a coarse pointer, every button, tab and text field or picker inside a window is now at least 44 pixels tall. Before:

  | Window         | Control          | Height before |
  | -------------- | ---------------- | ------------- |
  | Blacksmith     | hero tabs        | 30 px         |
  | Campaign       | Attack buttons   | 31–34 px      |
  | Campaign       | pickers          | 33 px         |
  | Laboratory     | Research buttons | 39 px         |
  | Hero's Journey | claim buttons    | 40 px         |
  | Quick armies   | name field       | 35 px         |

  Windows scroll, so the taller controls cost only a little scrolling.

- **Shop prices on tall screens:** the price buttons were 35 pixels tall. On touch screens at least 600 pixels high they are now 44, using room their tiles already had: 25 pixels below the button at 390×844, 27 at 375×667. The strip keeps its height and does not scroll.
- **Shop prices in short landscape:** at 844×390 (and 667×375, 740×360) the Shop's sheet leaves a tile 83 pixels. That is too little for art above a name, a count and a price, so every price was scrolled out of sight inside the strip. This was true before these changes. On screens up to 550 pixels high, a Shop tile now puts its art beside the text, as army tiles already do. Every price on every tab shows, and the strip no longer scrolls vertically.

Army tiles keep the sizes tuned above, because the strip has no spare height for 44-pixel rows.

`tests/browser/phone-windows.spec.ts` covers these fixes:

- at 390×844, the Laboratory's cards and the Settings backup buttons stay on screen;
- with a coarse pointer, window buttons, the Research and Attack buttons, the campaign pickers, the Quick army name field and the Shop's prices are at least 44 pixels tall;
- at 844×390 and 667×375, every price on the All, Decorations and Treasure tabs shows without scrolling the strip.

## Battle notifications

Phone notifications previously shared the countdown's vertical position; short landscape
messages also covered the scouting guide and deployment controls. `src/ui/battle-toast.ts`
measures the visible battle HUD and places each message in a clear box, keeping its original
width when space permits and using narrower wrapping where needed. Placement respects safe
insets, updates during resizing and HUD changes, and returns to the village's normal toast
layout on leaving battle. It keeps the countdown, Practice guide and Skip button visible.

`tests/browser/battle-toast-layout.spec.ts` checks scouting and live attacks at six viewport
sizes, one visible message through rotation and simulated safe insets, restoration at home,
the real Hog Rush Practice guide at four sizes, and replay notifications beside usable playback
controls after rotation. The existing village-control and Practice
banner layout regressions run alongside it in Chromium and WebKit.

## Verification

`tests/browser/hud-layout.spec.ts` checks 21 viewports for both starter and developed villages, including both sides of the 700/701-pixel width and 799/800-pixel aspect-ratio boundaries. Five points inside each main HUD control must hit that control. Each viewport also clicks the measured center of Zoom out and requires a zoom change. Representative small views open Settings and collect resources without changing zoom. Side tools must remain at least 44 pixels in each dimension; short starter trays must not acquire unused trailing width.

A 3× touch case rotates between phone sizes, reserves inset space, scrolls the army tray to Train, opens Army and Build, and uses the camera controls in Edit mode. A first-run case completes Collect, opens the highlighted Build menu and uses Skip at three compact sizes. Existing gameplay, army-roster, resource-flight and placement-preview cases run alongside these checks in Chromium and WebKit. The density integration configuration and WebKit CI selection include this file.

Run the focused checks with:

```sh
npx playwright test tests/browser/hud-layout.spec.ts
npx playwright test tests/browser/hud-layout.spec.ts --config=playwright.retina.config.ts --browser=webkit
```

Screenshots and the full release evidence are recorded in [QA.md](QA.md). These checks cover the main village HUD, named interactions and tested viewports. Full native UI parity, physical-device ergonomics and the other outstanding game systems remain part of the ongoing work.
