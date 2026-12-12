# Compact village controls

The October navigation update renamed Attack to Battle and Shop to Build.
The [view comparison](ORIGINAL-VIEW-COMPARISON.md) covers the current
destinations. The layouts below describe the default expanded army tray.
Turning on **Settings → Display → Compact village** hides that tray at home.
On narrow portrait screens, Battle and Build then sit on the same bottom
row as Manage Army, with Collect above Build. This preference is saved per
village and leaves battle deployment unchanged.

The previous HUD positioned side tools using a percentage of screen height while independently anchoring Attack, Collect and Shop to the bottom. At 844×390, pressing the center of Zoom out actually hit Collect. Shorter portrait and landscape views also put activity buttons behind Attack or moved controls beyond the viewport. The old landscape breakpoint excluded phones narrower than 701 CSS pixels.

`src/ui/compact-hud.css`, imported after the base stylesheet, gives short views explicit control rows and space for the army tray. Camera, Settings and activity buttons have 44×44 CSS-pixel targets. Their hit areas are checked directly; DOM visibility alone did not catch the old obstruction.

- Up to 700 pixels high, side tools use compact grids and explicit clearance above the bottom actions. Edit mode has a single row of three camera controls.
- On narrow, short portrait views, Collect sits between Attack and Shop. The camera/settings grid stays at the right edge and the activity grid at the left.
- Landscape views up to 600 pixels high and at least 4:3 use one bottom row: Attack, army, Collect and Shop. Settings and the camera row sit above the right-hand actions. Explicit button sizes replace the previous blanket scale transforms in this layout.
- The landscape army tray hugs a short roster instead of stretching an empty panel across the map. Larger rosters keep horizontal scrolling. Its available region reserves 114 pixels after the left inset and 196 before the right inset for the adjacent controls and their gaps.
- Edge variables include browser safe-area insets. A touch regression reserves 44 pixels on each side and 21 at the bottom in a 568×320 view; this verifies the CSS spacing contract, not a physical notch/home-indicator device.

The new rules preserve the existing game actions, modal/drawer behavior, art, camera coordinates, economy, save format and combat rules. The Town Hall level appears beside the player name at all sizes. The duplicate caption above the army tray was removed because it could cover buildings when panning.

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
- The builders and village-shield chips at the top, 26–28 pixels tall and 4 pixels apart, grow only up and down, to at least 44. So does the 20-pixel trophy pill. Its neighbour, the level shield, opens the same Achievements.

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

`tests/browser/hud-layout.spec.ts` checks 19 viewports for both starter and developed villages, including both sides of the 700/701-pixel width and 799/800-pixel aspect-ratio boundaries. Five points inside each main HUD control must hit that control. Each viewport also clicks the measured center of Zoom out and requires a zoom change. Representative small views open Settings and collect resources without changing zoom. Side tools must remain at least 44 pixels in each dimension; short starter trays must not acquire unused trailing width.

A 3× touch case rotates between phone sizes, reserves inset space, scrolls the army tray to Train, opens Army and Shop, and uses the camera controls in Edit mode. A first-run case completes Collect, opens the highlighted Shop and uses Skip at three compact sizes. Existing gameplay, army-roster, resource-flight and placement-preview cases run alongside these checks in Chromium and WebKit. The density integration configuration and WebKit CI selection include this file.

Run the focused checks with:

```sh
npx playwright test tests/browser/hud-layout.spec.ts
npx playwright test tests/browser/hud-layout.spec.ts --config=playwright.retina.config.ts --browser=webkit
```

Screenshots and the full release evidence are recorded in [QA.md](QA.md). These checks cover the main village HUD, named interactions and tested viewports. Full native UI parity, physical-device ergonomics and the other outstanding game systems remain part of the ongoing work.
