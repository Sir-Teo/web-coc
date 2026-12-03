# Screen-by-screen gameplay and UI comparison

Use this alongside the [implementation order](CORE-GAMEPLAY-FIDELITY-PLAN.md). Every row names a player state and a comparison to perform. The backticked route names match the current HUD. Native export names identify candidates to inspect. Several generations of a screen can coexist in one client bundle, and the runtime chooses among them. Verify which one is visible on the target device before adopting its dimensions. [Web routes](../src/ui/hud.ts) · [Pinned screen geometry](../reference/hud/screen-layouts.jsonl)

## Town Hall field controls and Chief’s Journey

| Player state | What works in the playable build | Comparison still needed |
| --- | --- | --- |
| Select a completed Town Hall 2 on Home | The field name and level sit above the roof. Info, Upgrade, Magic Items, Change Scenery and Chief’s Journey form a single row. The price turns red at 2,400 gold. | Capture 18.400.21 at the same zoom, language, resolution and aspect ratio to measure text baselines, roof-label clearance and pressed frames. |
| Review the next Town Hall | Read the next-level portrait, changed hitpoints and storage, duration, newly available buildings and price. Back from a gold shortfall returns to the review. The Hero Hall prerequisite links to the required building on a 568 × 320 screen. An upgrade above storage capacity quotes the limit and leads to Gold Storage. | Record the unlock strip and successive frame times for a low-storage village, a busy village and the Town Hall 17 merge. |
| View Magic Items or a running Hall job | Magic Items opens the five-column inventory. Closing it restores the selected Hall. A running Hall job offers Finish and eligible Books. | Measure the field buttons and their pressed frames during a running Hall job. Compare the Guardian controls with same-level original footage. |
| Change Home scenery | Classic is available from the start. Jungle unlocks at Town Hall 14 and Magic at 15. Preview temporarily changes terrain and music. Select persists the eligible choice. An outgoing attack uses its own field and music, and Return Home restores the village. | Match the card layout, preview entry and exit, field camera behavior and animated scenery layers. Capture the randomizer and paid inventory on an account that owns them. |
| Open Chief’s Journey | The active Town Hall opens at the start of its horizontal card group. The lower strip has 18 level buttons. Header arrows step one tier. Scrolling the cards updates the heading and selected marker. Future cards carry a lock. | Record level-to-level swipes and release velocities, card taps, the “New” state and the exact order of all later-tier cards. |

At 1200 × 675, the approximate horizontal button centers in the published Town Hall 2 capture are 383, 492, 600, 709 and 817 pixels. The shipped rectangles measure 100 × 120 with centers at 383, 491.5, 600, 708.5 and 817. They end at y = 614. The comparison uses two different villages and a matched viewport. The published Home frame dates from April 2023, and the Town Hall 9 Journey crop dates from July 2024. The current game uses the English 18.400.21 assets and unlock tables. [Home reference](https://progameguides.com/clash-of-clans/how-to-change-scenery-in-clash-of-clans/) · [Journey reference](https://www.vulta.blog/clash-of-clans-troops-th9/) · [Scenery source data](../reference/scenery/home-choices.json) · [Journey source data](../reference/hud/chiefs-journey.json)

### Selecting the Hall on the village field

A level 3 upgrade in the May 2022 recording gives both a camera scale and a ground anchor. The green arrows stay fixed against the neighboring buildings while the shingles, doorway and fence posts give independent points on the Hall. A second recording shows an idle level 8 Hall at a much closer zoom. The web captures request the same camera for both builds. The median below measures the displacement between matching image features on the Hall and its fence, in pixels of the original game area. The villages have different surrounding buildings. [Level 3 recording at 4.35 seconds](https://archive.org/details/clash-of-clans-7-upgrading-to-town-hall-4) · [Level 8 recording at 16.7 seconds](https://archive.org/details/clash-of-clans-22-i-reached-town-hall-8) · [Capture coordinates](../reference/hud/town-hall-field.json)

| Original state | Previous median displacement | Updated median displacement | Visible gameplay change |
| --- | ---: | ---: | --- |
| Level 3 upgrading, 1142 × 644 | 23.63 px across 88 matches | 0.94 px across 93 matches | The fence sits on the footprint. The green progress bar and two-unit countdown sit below the Hall’s name and level. |
| Level 8 selected, 1280 × 720 | 47.77 px across 200 matches | 2.35 px across 256 matches | The Home camera can reach the observed close-up. The roof accepts a tap at this magnification. |

The upper-right arrow in the level 3 recording spans roughly 27 × 20 pixels. The web draws the four directions at field depth so nearby buildings can cover them. The recording also shows the selected wood moving between about half and full brightness. Reduced motion uses a steady intermediate shade. Pickup and placement use the Hall’s two original sound files at the volume and pitch listed in the client. [Original effects](../reference/village-sounds/sounds.json)

The April 2023 level 2 photograph shows the two-line label and no movement arrows. The visible arrows are based on the working Hall and higher-level recordings. The exact native condition for showing them, the selection animation timing at full frame rate, and the maximum possible zoom still need a same-version recording. Large-screen and compact layouts also need matching captures from the same village. [Level 2 photograph](https://progameguides.com/clash-of-clans/how-to-change-scenery-in-clash-of-clans/)

![Original, previous and updated field crops for the working level 3 and selected level 8 Town Halls](screenshots/town-hall-field-selection.webp)

### Town Hall 17 weapon upgrades

Select the Town Hall and tap Upgrade Weapon. In the earlier build this first tap spent the full price and assigned a builder. In the revised build it opens a review. The player sees the next Inferno Artillery portrait, damage increase, duration and price. Closing restores the field selection. The next tap on the green gold button starts the job. [Production walkthrough](screenshots/town-hall-weapon-review.mp4)

![The same Town Hall 17 after the first field tap before and after the change, with the published level-5 Info screen and the playable Hammer and cancellation reviews](screenshots/town-hall-weapon-review.webp)

| Weapon level | Damage per second | Gold | Time |
| --- | --- | --- | --- |
| 1 → 2 | 40 → 45 | 10,000,000 | 6 days |
| 2 → 3 | 45 → 50 | 12,000,000 | 7 days |
| 3 → 4 | 50 → 55 | 14,000,000 | 8 days |
| 4 → 5 | 55 → 60 | 18,000,000 | 10 days |

The four next-level portraits come from the client’s Town Hall 17 weapon exports. The English description and damage label come from the same bundle. A published November 2024 level-5 Info screen shows the 60 damage endpoint and a live attack demonstration. The exact arrangement of the gold review, its opening sound and the interval between tap and confirmation still require a recording of that review on 18.400.21. [Pinned portraits and text](../reference/hud/town-hall-weapon.json) · [Weapon statistics](../reference/official-wiki/defenses/town-hall-inferno-artillery.json) · [Original level-5 Info screen](https://bases-coc.com/wp-content/uploads/2024/11/Inferno-Artillery-Max-Level.webp)

| Player action | Playable result | Next original comparison |
| --- | --- | --- |
| Try to pay while short of gold | A payable shortfall quotes the missing gold. Back returns to the same weapon review and confirmation button. If the price exceeds storage capacity, the review links to Gold Storage. A busy village waits for a builder. | Repeat with the same wallet and number of occupied builders. Measure the warning, focus and return timing. |
| Spend a Hammer of Building | A separate blue Upgrade Weapon button opens a one-item review. Cancel keeps the Hammer. Confirm with an idle builder completes one weapon level instantly. The Town Hall stays at level 17. | Capture a Hall that offers both ordinary and weapon upgrades to compare button order, labels and pressed frames. |
| Return during an upgrade | Cancel, Finish Now and an eligible Book remain available after loading the village. The review names the Inferno Artillery. Confirming cancellation refunds half the paid price, within available storage. Completing the last tier removes Upgrade Weapon. | Match the field row during the job and immediately after cancellation or completion. Compare the appearance and attack demonstration of a level-5 Hall. |

[Original Town Hall field controls](https://clashofclans.fandom.com/wiki/Town_Hall) · [Supercell’s cancellation rule](https://sc-clashofclans.zendesk.com/hc/en-us/articles/49529088608539-Canceling-an-Upgrade)

### Town Hall 18 Guardian selection

Tap Guardians on a completed Town Hall 18. The window shows Longshot, Smasher and Logger together in landscape. Each card has an Info button, a level and separate controls for upgrading and choosing the defender. The April 2026 capture shows Smasher beside Logger, both at level 1 with an 18,000,000-elixir price. Logger’s silver-blue card reads “On Guard!” and Smasher’s dark card offers “Select”. The comparison below reproduces that village state. [April 2026 in-game capture](https://www.sportsdunia.com/gaming/clash-of-clans-update-april-2026) · [Guardian launch notes](https://supercell.com/en/games/clashofclans/blog/release-notes/town-hall-18-crash-lands-update/) · [Logger release notes](https://supercell.com/en/games/clashofclans/blog/release-notes/the-sound-of-clash-update/)

![Original Smasher and Logger cards beside the playable cards at the same width, followed by the Town Hall and upgrade flow](screenshots/town-hall-guardians.webp)

| Player action | Playable result | Next original comparison |
| --- | --- | --- |
| Open the selector and choose a Guardian | The field button opens the meteor banner, elixir wallet and three cards. The three models play their native entrances, then repeat their standing poses. Choosing another defender preserves playback and changes the banner and active card. Back returns to the selected Hall with the chosen Guardian on its stone roof platform. | Record all three selections and the return to Home on the same device. Check the field button’s position, model angle, lighting, banner change and roof socket against consecutive original frames. |
| Tap the Guardian on the Home roof | Tap the visible body to show a 3.5-tile ground circle. It follows a pinch. The bare stone below the feet opens the Hall commands. Starting the active Guardian’s upgrade removes it from the Home roof. | Measure the original marker’s diameter against tiles, line profile, opacity, animation, lifetime and dismissal on each Guardian. Resolve whether Home draws the patrol or the search radius. |
| Open the blue help button | A ribbon, three illustrated tips and Continue appear in the order stored in the original timeline. The entrance uses its 60 Hz positions and opacity. Its closing clip lasts five frames. Reduced motion opens directly on the readable frame. | Compare side by side at the same display scale and check the tap sound, font size and backdrop. |
| Inspect and upgrade an off-duty Guardian | Logger’s Info shows eight stats in the order in the April capture. All three sheets show the individual Guardian’s level, damage, health and movement speed. The green Upgrade button opens its own price and time review. The first level costs 18,000,000 elixir and takes seven days. An affordable gem shortfall returns to that same card. | Capture the complete Info and upgrade sheets for each Guardian, the shortfall message, transition duration and sound. Compare the card proportions at both tablet and phone aspect ratios. |
| Leave two builders working | Two Guardians can have separate jobs while the third stays on guard. Each running job has a timer, Cancel and Finish Now. An eligible Book finishes only the chosen job. Cancel refunds half the paid amount up to free storage. The levels, remaining time and chosen defender survive a reload. | Capture the two simultaneous jobs with different Books, Hammers and builder assistance available. Compare which side buttons appear and their order. |
| Attack a copy of the home village | Practice and its saved replay use the attacker’s initial view of the defense. The selected Guardian is absent during its upgrade. A ready Guardian waits on the roof and descends when activated. | Compare the roof-to-ground movement and the official Ranked and War exception, where the last completed level can defend during an upgrade. Online Ranked and War defense snapshots remain unverified. |

The center of the green Upgrade button falls about 70% down Logger’s card in both crops. This measures the midpoint of the green fill relative to the top and bottom of the silver frame. Matching the soft light behind the characters reduced the median absolute color-channel difference from 15 to 1 on Smasher and from 28 to 2 on Logger, on a 0–255 scale. The comparison uses 330 low-variation patches near the sides of Smasher’s card and 368 on Logger’s. It excludes the buttons, high-contrast edges and saturated colors. The shell, card frames, button faces, English labels, banner illustrations and model clips come from client 18.400.21. The published original crops the menu to two cards. It provides no full-window bounds or elapsed time. The models use an eye-level camera fitted against the April capture. Smasher and Logger turn slightly toward the viewer’s left. The published still does not identify the original camera parameters, lighting or animation frame. The roof uses the existing field projection. The tutorial panels and per-Guardian sheets still need same-build captures. Judo Sloth’s April preview begins its Logger gameplay chapter at 5:25. [April gameplay chapter](https://www.youtube.com/watch?v=h06CA7MmsQw&t=325s) · [Native Guardian data](../reference/full-client/combat.json) [Pinned UI and roof art](../reference/hud/guardians.json) · [Model sources and loop timings](../reference/hud/guardian-menu-poses.json) · [Official gameplay rules](https://support.supercell.com/clash-of-clans/en/articles/guardians-2.html) · [Production touch recording](screenshots/town-hall-guardians.mp4)

### Inspecting the Guardian from the field

The previous build selected the building when the player tapped Logger’s body. The current build checks the visible pixels of the active animation frame. A body tap hides the Hall commands and draws a ground circle. A tap on the stone directly below the feet reopens the commands. A pinch moves the view with the circle still centered on the Hall. Selecting another building, clearing selection or reloading clears the circle. A Guardian under construction leaves the roof empty until another available Guardian is chosen. [Production recording](screenshots/guardian-roof-patrol.mp4) · [Pointer and touch regression](../tests/browser/home-town-hall-menu.spec.ts)

![The same tap before and after, followed by pinch, stone selection and switching Guardian](screenshots/guardian-roof-patrol.webp)

Supercell describes tapping the roof Guardian to see its patrol route. All 15 Guardian level records share a 3.5-tile PatrolRadius. The web uses that value and the client’s white field-range artwork. The character records also include larger search and activation ranges. Logger, for example, can search 14 tiles and activates at 15. A same-build recording with countable ground tiles is needed to establish which radius the original Home tap displays and how it draws that route. [Supercell’s launch notes](https://supercell.com/en/games/clashofclans/blog/release-notes/town-hall-18-crash-lands-update/) · [Guardian definitions](../reference/official-wiki/defenses/town-hall-guardians.md) · [Logger’s ranges](../reference/official-wiki/defenses/logger.md)

### Individual Guardian Info

Logger’s April preview shows eight stats. The first row contains Hitpoints and Damage per second. The second contains Pushback tile range and Post-hit tile range. Both rows have icons and green meters. The last two rows give Range, Damage type, Targets and Movement speed. The web uses both 220 × 58 stat cell exports, the original heart, burst, gust and post-hit artwork, and the pinned English captions. The maximum-level comparison below uses the full meter frame. At earlier levels the web fills each meter to its current share of that stat’s level-five value. Check those intermediate fill lengths against the target client. [Original April Info crop](https://pbs.twimg.com/media/HGx7M7vbsAAN0c9.png) · [Pinned UI inputs](../reference/hud/guardians.json)

![Original level-five Logger statistics and the current production stats, with both previous and current Info sheets below](screenshots/guardian-info-stats.webp)

At the same 508-pixel panel width, the visible value “7 Tiles” covers 62 × 17 pixels in both images. “Area Splash” covers 119 × 19 pixels in both. Their four measured edges align in the cropped comparison. The level-five hitpoint value still differs by up to two pixels at its right edge. To repeat the measurement, crop the 900 × 900 April image from (28, 344) to (536, 641), excluding the right and bottom edges. At a 1200 × 675 web viewport, capture the Info stat well and resize it to that 508 × 297 crop with bicubic sampling. Measure the dark outline of each value using a luminance cutoff of 85 on an 8-bit grayscale image. The published image crops the outer window. It cannot establish the portrait’s size or the placement of the entire sheet.

The April screenshot predates the July balance change. It shows 1 tile of pushback and 8 tiles after impact. Client 18.400.21 gives 1.5 tiles of pushback at all five levels and post-hit ranges of 5, 5, 5, 6 and 6 tiles. Hitpoints rise from 8,000 to 12,000 and damage per second rises from 230 to 350. The numbers on Info come from the same Guardian stats the battle uses. The portrait and compact landscape checks open Logger at levels 1 and 5, verify all eight cells fit, dismiss the sheet and return to the same card. Longshot and Smasher show their six common stats and their own movement speed. Their full original stat sheets still need captures. [Level table and balance history](../reference/official-wiki/defenses/logger.md) · [Browser coverage](../tests/browser/home-town-hall-menu.spec.ts)

The next comparison is the demonstration beside the stats. The web currently shows the Guardian portrait. The client places the Town Hall at (24, 24), a Gold Storage at (29, 25), and uses camera scale 70 with offsets (150, 350). Record the first visible frame, Guardian leap, first hit, last troop and restart for each scenario. Compare those events at the same level with normal and reduced motion, then close and reopen the sheet to check which moment it resumes. [Scenario source fingerprint](../reference/archer-tower/demonstrations.json)

| Client scenario | Authored deployments after opening |
| --- | --- |
| GuardianLongshot | Balloon at 0.1 s, Giant at 0.4 s, Valkyries at 6 and 6.3 s. |
| GuardianSmasher | Balloons at 0.1 and 0.4 s, Valkyries at 5, 5.3 and 5.6 s. |
| GuardianLogger | Balloon and Giant at 0.1 s, Barbarian at 3 s, Minion at 3.3 s, Valkyries at 13 and 13.3 s, Healer at 13.6 s. |

### Magic Items from the Town Hall

The inventory uses the pinned treasury window and tray, red cushions, item portraits and stack limits. Five pouches fit across the first row. Owned stacks lead in client display order. Empty pouches remain selectable and show their description and capacity. The caption stays in place while the player scrolls. The Weekly Deals shortcut follows the last row. [Pinned inventory frames](../reference/hud/magic-inventory.json) · [Home Village item catalog](../reference/magic-items/catalog.json) · [June 2024 inventory photograph](https://epicnpc.b-cdn.net/s3/xf/internal_data/attachments/7618/7618742-c9990bdf12c91a9968fd5dcd11465370.jpg)

| Player action | Playable result | Reference or remaining measurement |
| --- | --- | --- |
| Select a pouch | The item opens on a cushion above its description and quantity. The current client frame places Sell on the left and Use on the right. Empty stock disables both. | The 2017 Resource Potion image shows an earlier button order and longer copy. Capture the same potion in 18.400.21 to compare portrait registration and opening speed. |
| Sell an item | The inventory stays visible underneath a smaller dialog. The selected item points to the gem amount. Cancel returns to the item. Okay exchanges one unit and selects its pouch on return. | In the published 1920 × 864 sale frame the front dialog spans approximately four fifths of the inventory width. The web checks this proportion after rotating to 844 × 390. Capture the original frame immediately after each button releases. |
| Drink a potion or fill storage | A separate review quotes the potion effect or the amount the Rune will add. Cancel keeps the stack. A changed Rune quote disables confirmation. An active potion shows its remaining time, including when the last potion has been spent. | Match the native near-full storage warning threshold, timer wording and sound on the same build. |
| Finish an upgrade with a Book | Choose the eligible job when two are running, read the review, and spend the selected Book on that job. A finished job cannot be confirmed again. | Compare the target chooser and a disappearing job against an original village with two builders occupied. |
| Return to the launching screen | A reviewed sale or use updates the pouch, scroll position and focus. Boost Heroes opens its own item directly from My Army. A running boost can be inspected again. Weekly Deals returns to the inventory and the Hall field button. | Compare the Army shortcut, touch-scroll deceleration and dismissal timing on the target device. |

In the published sale capture, the bright letters of “Sell Magic Item” cover about 41.8% of the front dialog width. The playable 1200 × 675 capture measures 42.0%. Both measurements exclude the outline and shadow. The opening animation and sound still need a recording from 18.400.21.

[Original sale frame](https://staticg.sportskeeda.com/editor/2022/10/1decf-16656517265327-1920.jpg) · [Earlier potion detail](https://clashfordummies.com/2017/12/26/every-magic-item-how-to-get-magic-items-coc/) · [Original and playable screens](screenshots/magic-items-inventory.webp) · [Touch walkthrough](screenshots/magic-items-inventory.mp4)


![Original Home frame, former web menu, current five actions, upgrade review and scenery picker](screenshots/town-hall-home-menu.webp)

![Published and playable Chief’s Journey cards at Town Hall 9 and the first group at Town Hall 2](screenshots/chiefs-journey-home.webp)

A separate packaged Chromium run visited all 18 levels at 844 × 390. All 144 card portraits decoded, all descriptions fit their text area, and the run completed without a failed request or page error.

The production recording starts on Home and uses touch to select the Hall, review the upgrade, open the inventory, preview Jungle and browse Chief’s Journey. The browser tests also exercise locked and earned sceneries, a cold reload, battle entry and return, focus recovery, chapter navigation and rotation. [Watch the production recording](screenshots/town-hall-home-menu.mp4) · [Browser checks](../tests/browser/home-town-hall-menu.spec.ts)

## Laboratory selection and building upgrade

At 19.4 seconds in episode 7, the player selects the level 1 Laboratory while a Goblin is researching. The field shows a portrait, an orange progress bar and a countdown between the nameplate and roof. Info, Upgrade and Research appear at the bottom. Episode 8 shows the idle Laboratory and its level 2 upgrade review at 22.4 seconds. These recordings establish the layout and action sequence. Costs and durations in the web build come from client 18.400.21. [Selection and active research](https://archive.org/details/clash-of-clans-7-upgrading-to-town-hall-4) · [Idle Laboratory and upgrade review](https://archive.org/details/clash-of-clans-8-i-reached-town-hall-4)

| Player state | Comparison at 1142 × 644 | Remaining work |
| --- | --- | --- |
| Select the Laboratory | On the working building, the median distance between corresponding roof and wall details fell from about 19 pixels to 0.49 pixels. The updated fit uses 67 image features. All three action icons register within one pixel of their counterparts in the field crop. | Match the idle and active animation phase at every Laboratory level. Capture the master-builder or item-specific action rows. |
| Review an upgrade | The red close artwork, the HP icon and meter, duration tile and elixir button sit in the beige window. The green portion of the original payment button starts at (470, 524). In the web frame it starts at (470, 525). Both show 500 + 50 HP and 25,000 elixir. The recording shows a one-hour upgrade. The pinned level 2 row gives 30 minutes. | Compare the portrait grass edges, insufficient-elixir prompt and all-builders-busy response with the same client version. |
| Research during building work | The research control remains available while a builder upgrades the Laboratory. Research and building timers survive a reload and finish independently. The orange field meter uses the client’s 194-frame training progress export, with the active troop or spell portrait. The roof vents run while research is active. | Compare the handoff between building and research timers on the pinned client. The picker and payment comparisons follow below. |

The crop uses a different surrounding village and research start time. The Laboratory has a steady intermediate selection shade in the reduced-motion capture. [Native command and meter](../reference/hud/laboratory.json) · [Pinned building levels](../reference/full-client/progression.json)

![Original Laboratory selection, former floating menu, updated field controls and matched upgrade review](screenshots/laboratory-field-upgrade.webp)

## Choosing and confirming Laboratory research

On the village field, tap the Laboratory and choose Research. The game places the red-haired guide above two rows of portraits. Each troop or spell family begins a new column. Swiping sideways in the original reveals Minion above Hog Rider, Valkyrie above Golem, Witch above Lava Hound and Bowler above Ice Golem. The web uses the same pairs, with levels and prices from the selected village. The guide pose and later troop unlocks differ between the two captures. [Original picker with Dark Elixir troops](https://houseofclashers.com/home-village/army-buildings/laboratory) · [Original picker with prices](https://www.techy.how/tutorials/clash-of-clans-upgrade-troops)

![Original and updated Dark Elixir troop pickers, previous web picker, Barbarian review and paid research job](screenshots/laboratory-research.webp)

| At the Laboratory | Verified in the web build | Still to compare on the target device |
| --- | --- | --- |
| Open and browse | The pinned interface supplies the shell, blue guide panel, card face, level badge, red Close button and green Back button. Adjacent card columns are 127 source pixels apart. Locked cards show a requirement. Capped units keep their color and receive the gold badge. | Match the initial horizontal offset for the same village. Record swipe speed, deceleration, both scroll limits and the guide animation. |
| Inspect and return | Tapping a portrait opens its next-level review. Barbarian level 2 shows 45 → 54 hitpoints, 9 → 12 damage per second, 30 minutes and 10,000 elixir. Back returns to the selected portrait, including a Lightning Spell reached by scrolling. Close returns to the selected Laboratory. Neither navigation action spends resources. | Compare each changed stat, its icon, the description wrap and any alternate ability pages using the same Barbarian, healer, siege machine and spell levels. |
| Confirm a price | The green price button starts one job and charges the displayed resource once. With 5,000 elixir missing, declining leaves both balances intact. Confirming the 12-gem offer buys the shortfall and starts the job. Poison research uses Dark Elixir. | Record the same shortage and storage-limit cases, including the moment at which the balance and feedback change. |
| Watch active research | The guide panel becomes a green job panel with a full-size unit, next level, countdown and gem Finish control. The researched card also shows the timer. A building upgrade and research can finish independently. | Capture end-of-timer feedback, its sound and the first accepted tap in the picker on the pinned device. Record the extra researcher during an eligible event. |

**Measured picker geometry.** The English Tech How screenshot and the updated Chromium screenshot were aligned independently to the 786 × 593 source window using 68 and 105 matching artwork features. The white title spans x=234–546 and y=21–39 in the original, versus x=235–546 and y=21–40 on the web. The guide lettering spans x=241–671 in both, with a one-pixel difference at each vertical edge. The median red pixel of Close is at (754, 28) in the original and (754, 29) on the web. These measurements cover a stationary window. The two published screenshots do not establish touch timing or the exact state of client 18.400.21. [Source scenes, strings and portraits](../reference/hud/research-screen.json) · [Asset importer](../scripts/import-native-research-screen.py) · [Touch, payment and return checks](../tests/browser/research-layout.spec.ts) · [Gem purchase checks](../tests/gem-purchases.test.ts)


## Finishing or switching Laboratory research

The November 2019 Poison Spell walkthrough shows a player about to finish level 6. The “Finish now!” window sits over the active Laboratory. The question reads “Do you want to finish the upgrade of Poison Spell?” and the lavender button shows one Book of Spells. Eleven seconds later the captured Laboratory shows Dragon upgrading to level 2, with 3d 3h 59m 59s left and a choice of 527 gems or one Book of Fighting. The web comparison recreates both states separately. In the Poison run, confirming advanced the spell from level 5 to 6, used one Book and left the 10,376 gems intact. [Original walkthrough](https://clashguideswithdusk.net/2019/11/day-409-poison-spell-maxed/) · [Original Poison Spell frame](https://clashguideswithdusk.net/uploads/2019/11/screenshot_20191112_231311.jpg) · [Original Dragon frame](https://clashguideswithdusk.net/uploads/2019/11/screenshot_20191112_231322.jpg)

![Original and web Poison Spell confirmations at the same scale, with the Dragon timer and prices beneath](screenshots/laboratory-research-payments.webp)

**Geometry.** The original playable area measures 1460 × 720 pixels after cropping the Android navigation strip. The original prompt measures about 627 × 381 pixels. The web prompt grew from about 517 × 314 to 627 × 381. Its light body starts at (433, 268) in both frames and measures 592 × 264 pixels in the original and 593 × 264 on the web. Aligned to the 446 × 271 artwork, the white title spans (129, 21) to (267, 37) in both. The four edges of the question align within one source pixel. The Dragon panel still differs in green shading and portrait position, and the two captures use different villages and rosters. The pinned 18.400.21 client provides the wording and the payment artwork. The dated captures establish the historical layout. [Pinned scenes and strings](../reference/hud/research-screen.json) · [Artwork exporter](../scripts/import-native-research-screen.py)

| Player action | Verified behavior |
| --- | --- |
| Tap gem Finish | A 30-minute Barbarian previously spent 10 gems on the first tap. That tap now opens the price and leaves the job running. Cancel restores focus to Finish. When the remaining time dropped below a minute with the prompt open, the price changed to one gem. Confirm spent one and awarded one level. |
| Choose a Book or Hammer | A Book completes the displayed job. If the displayed Book is used elsewhere, or the job ends, that confirmation becomes unavailable. Opening a new offer can show the Book of Everything. A Hammer on Archer’s next-level review upgrades Archer immediately and leaves the Barbarian timer running. Cancelling returns to the same item control. |
| Choose another upgrade while busy | The next-level review remains available. Its price opens “Your Laboratory is busy!” and asks “Complete the previous upgrade and start this one now?” In the recorded run, confirming used 10 gems and 20,000 elixir, completed Barbarian and started Archer. The player then used a Book of Fighting to finish Archer and closed the picker back to the selected Laboratory. |
| Run short of elixir | With 5,000 elixir missing, the final button shows 22 gems, including 12 to buy the elixir and 10 to finish the old job. A balance of 21 leaves the action disabled. As the timer drops below a minute, the total falls to 13 and becomes affordable. Confirming leaves eight gems from the original 21 and starts exactly one new job. A village whose storage cannot hold the full price can still inspect the upgrade and see the required capacity. |

Supercell documents the confirmation when another upgrade is requested during research and the confirmation before using a Magic Item. The published images establish two stationary states. A continuous recording from the pinned client is still needed for the pressed frame, panel transition, completion sound, first accepted touch and the separate event researcher. [Official busy Laboratory behavior](https://supercell.com/en/games/clashofclans/blog/release-notes/october-update-full-patch-notes-2/) · [Official Magic Item behavior](https://support.supercell.com/clash-of-clans/en/articles/magic-items-and-the-trader.html) · [Watch the web walkthrough](screenshots/laboratory-research-payments.mp4) · [Payment and focus checks](../tests/browser/laboratory-payments.spec.ts)

## Home, Army and Single Player measurements

These measurements use touch in Chromium after choosing the Town Hall 2 quick start. Dimensions are CSS pixels. The Home row includes the updated HUD and its earlier baseline. The Army and Single Player measurements are from the returning-player route through Shop, Army and Payback scouting.

| Screen | Observed web layout | What the comparison should resolve |
| --- | --- | --- |
| Home at 844 × 390 | Edit and Settings now both begin at x = 789. Their previous positions were x = 11 and x = 644. Shop begins at x = 754. | The original puts Edit and Settings on the same vertical line and Shop 26 scene units to their left. Six landscape control origins now have a browser regression against the source. A matched client frame is still needed to confirm the overall scale. |
| Army at 568 × 320 | The editor header fell from 143 to 81 px. The roster grew from 75 to 198 px. The full 176 px Barbarian card and its Add, Fill and Remove controls fit. | Compare visible unit count, portrait scale, quantity and level badges, edit entry and hold behavior on a native landscape phone. |
| Single Player at 844 × 390 | The scrolling terrain measures 318 × 235 px with Goblin Forest selected. At 568 × 320 it measures 257 × 179 px. At 390 × 844 the stacked web layout gives it 352 × 352 px. The loot readout overlays the bottom of the terrain. | The 600 × 645 published pane establishes the landscape layout ratios. The visible share of the entire native phone screen, first-open zoom, touch travel and portrait adaptation still require comparison. |

![Earlier Home and Single Player views at 844 by 390, and Shop and Army at 568 by 320](screenshots/core-ui-web-baseline.webp)

### First view of the village

Figure 23 of *Mobile game test automation with image recognition* shows the first greeting in Clash of Clans 8.551.4 for Android. The browser surround was excluded. The embedded image contains 719 of the game’s 720 rows. The landmarks below are the centers of the grass foundations under the buildings. The mine and hut are independent checks on the pose fitted to the Hall and tile width. Tolerate about three pixels when reading these textured edges. [Original Android frame](https://oulurepo.oulu.fi/bitstream/handle/10024/12454/nbnfioulu-201802131231.pdf?isAllowed=y&sequence=1) · [Crop and measurements](../reference/hud/opening-home-camera.json)

| At 1280 × 720 | Original estimate | Earlier web | Updated web |
| --- | --- | --- | --- |
| Town Hall ground center | 673, 411 | 640, 386 | 673, 411 |
| Gold Mine ground center | 766, 270 | 711, 279 | 766.8, 270.4 |
| Builder’s Hut ground center | 578, 294 | 569, 297 | 579.3, 293.8 |
| Width of a single tile | 62.5 px | 47.5 px | 62.5 px |
| Top of adviser and top of balloon | 292 and 344 px | 390 and 507 px | 291.6 and 344 px |

![First greeting in the historical Android game, earlier web build and updated web build](screenshots/first-home-greeting.webp)

The three introductory lines accept taps across the village. The counters show the player’s actual balance, and taps over them continue the dialogue. The third tap removes the dim background, keeps the balances visible and reveals the Shop instruction. The yellow arrow points down over Shop. The next neutral ground tap leaves the player on this instruction until they choose Shop. [Original sequence, first row](https://www.gamedeveloper.com/business/ux-comparison-clash-of-clans-vs-rival-kingdoms) A working test published for the original taps the middle of the screen three times and then taps Shop. The web browser check also covers keyboard advance, opening Shop and rotating the phone during the greeting. The upper-left Skip shortcut and portrait framing are web adaptations. [Published tutorial input sequence](https://www.smashingmagazine.com/2015/01/basic-test-automation-for-apps-games-and-mobile-web/) · [Browser regression](../tests/browser/opening-greeting.spec.ts)

The next opening comparison should use 18.400.21 with the original starting save. Capture the frame before the first tap, the pressed state, the Goblin’s entrance and the last frame before Shop. Measure the adviser silhouette, resource text and first Gold Mine collection bubble. Compare the grass beneath the Hall, shadows under the buildings, nearby shrubs and idle villagers against the same tiles. The historical frame’s five-tile Army Camp places the fire about one half-tile farther down than the four-tile camp in the target version. Check the target build’s camp directly before moving it.

The untouched Gold Mine now begins with a ready icon. The pinned layout sets its timer to 7,570 seconds. A level-one mine produces 200 gold per hour and fills its 1,000 capacity in 18,000 seconds. Reading the value as time remaining yields 579 whole gold available in the mine at launch. The wallet still shows 750. A historical implementation documents the timer semantics, and the published greeting independently shows a ready icon. A recording of collecting the starting mine in the target build is still needed to verify its exact initial payout. [Starting layout](../reference/hud/starting-home.json) · [Producer timer calculation](https://github.com/Mimi8298/Supercell.Magic/blob/277245bc0c78bc01686685c00a681d1b66472229/Supercell.Magic.Logic/GameObject/Component/LogicResourceProductionComponent.cs#L60-L77) · [Mine collection comparison](#collecting-from-mines-pumps-and-drills)

![The Gold Mine in the published greeting, before the fix and on a new web save](screenshots/opening-mine-collection.webp)

### First Cannon purchase

The published tutorial frame shows the Shop covering the game. The hammer tab sits over an illustrated Buildings & Traps ribbon. Four categories sit across the ribbon edge. The unlocked Cannon is centered between the Dark Elixir Drill, Dark Elixir Storage, Archer Tower and Wall. The earlier web Shop displayed one Cannon card at the left of a short drawer. The updated Shop keeps all five in that order with Defenses selected and shows the player’s balances beneath the cards. [Published capture](https://nie.res.netease.com/r/pic/20230412/20d71adb-196d-4e3f-b2f3-dfd3a4043b65.png) · [Crop and measurements](../reference/hud/opening-shop.json)

![The published tutorial Shop and the current web Shop at the same 960 by 540 game resolution](screenshots/cannon-shop-reference.webp)

| Main landmark at 960 × 540 | Published gameplay capture | Web |
| --- | --- | --- |
| Illustrated title band, top | y ≈ 109 | y = 109 |
| Card catalogue, top | y ≈ 202 | y = 203 |
| Cannon card | x ≈ 390, y ≈ 223, 180 × 240 | x = 390, y = 223, 181 × 240 |
| Balance bar, top | y ≈ 471 | y = 471 |

The screenshot includes emulator chrome. The comparison takes the 1,690 × 951 game rectangle from the 1,920 × 1,040 image and resizes it to 960 × 540. A three-pixel test tolerance accounts for reading painted edges. This is a geometry check. Card lighting, portrait scale and orientation, type baselines, shadows and transitions still require visual comparison. The exact runtime build for the published frame is unknown.

A fresh Town Hall 1 has one Cannon slot. The card quotes 250 gold, and the current target data sets construction to five seconds and grants 250 starting gems. The earlier screenshot shows ten seconds and 500 gems. The web uses the target gameplay values. The pinned Shop file supplies the hammer, illustrated headers, item faces, info and close buttons, clock, resource icons and balance bar. The preview islands use a crop of Classic village turf. The catalogue and footer remain usable on compact landscape and portrait screens. [Shop artwork extraction](../scripts/import-native-shop-screen.py) · [Town Hall and starting balances](../reference/townhall/catalog.json) · [Cannon construction](DEFENSE-PROGRESSION.md) · [Opening gameplay regression](../tests/browser/goblin-raid.spec.ts)

For the returning player, capture the default entry, category switches, the card information view, a full building type, insufficient currency, a busy builder and the return after purchase. The first placement now has its own measured comparison below. [Placement checks](../tests/browser/shop-pickup.spec.ts)

### The first Cannon on village ground

The original tutorial shows the proposed Cannon on a local green footprint. Movement arrows surround it. A red X sits to the left of a green check, and the orange guide arrow points at the check. The adviser and speech bubble occupy the lower left while the resource bars remain visible in the upper right. Gram.pl published this 960 × 720 gameplay frame in 2015. The exact device and runtime build are unknown. [Original game frame](https://img7.gram.pl/20150529224835.jpg) · [Guide](https://www.gram.pl/artykul/2015/05/29/clash-of-clans-poradnik-dla-poczatkujacych-graczy.shtml) · [Measurements](../reference/hud/opening-placement.json)

![Published original and updated web view of the first Cannon on village ground before confirmation](screenshots/first-cannon-placement.webp)

| At 960 × 720 | Published frame | Web |
| --- | --- | --- |
| Center of the three-by-three footprint | About (456, 382) | (456, 382) |
| Width of the footprint | About 140 px | 140 px |
| Cancel and confirm centers | About (417, 284) and (496, 284) | (417, 285) and (496, 285), rounded |
| Speech bubble | About (217, 406), 320 × 113 px | (217, 406), 320 × 113 px |

The earlier web view followed the last pointer position. A clear-ground tap immediately created a Cannon. In the guided opening, the Cannon now appears on proposed ground relative to the Town Hall. A tap proposes a new center. Dragging the Cannon moves it while an ordinary swipe on the surrounding village pans the camera. The buttons follow the chosen tile as the camera moves. Blocked ground displays a red footprint and disables the check. Cancel returns to the purchase prompt without spending. Confirmation calls the ordinary construction rules once. The 250-gold charge takes the fresh balance from 750 to 500 and reserves one builder for five seconds. Reloading during an unconfirmed proposal returns to the purchase prompt. [Touch and geometry regression](../tests/browser/opening-placement.spec.ts) · [Opening through Payback](../tests/browser/goblin-raid.spec.ts) · [Save and accounting checks](../tests/opening-home.test.ts)

Tile (26, 27) is a reconstruction from the pictured Cannon’s position relative to the Town Hall and camp. The game files supply the building sizes, opening dialogue, adviser, controls, arrows and starting balances. The historical frame has 500 gems, different adviser art, and different scenery and resource bars. The web uses the pinned starting grant of 250 gems. A recording of 18.400.21 is still needed for the camera motion into placement, the exact moment the check appears, input timing, confirm sounds and the transition into construction. Portrait uses a separate layout that keeps the actions reachable. [Pinned starting board](../reference/hud/starting-home.json) · [Native UI extraction](../scripts/import-native-village-ui.py)

### First Cannon construction and defense

The historical 1250 × 938 capture shows an adviser speaking at lower left, resources at upper right and two building controls below the village. The arrow points to **Finish Now**. The English 18.400.21 mission specifies a speech bubble without a button. Its global setting disables cancellation of new building construction. In the web game, tapping the speech leaves the gem balance alone. The grey Cancel is disabled, and the green Finish Now spends one gem during the five-second job. Waiting frees the builder and leaves all 250 gems. The historical image shows a different timer, gem balance, character drawing and terrain. [Published game frame](https://miro.medium.com/v2/resize:fit:1400/1*GXjlprGxEHbAa-Co0p7XPQ.png) · [Reference geometry](../reference/hud/opening-construction.json) · [Mission cues](../reference/hud/opening-missions.json) · [Source game settings](../reference/full-client/combat.json)

![Original first Cannon construction screen and web recreation with the guide, resource strip, separate Cancel and Finish Now controls](screenshots/first-cannon-construction.webp)

The published button centers are approximately (555, 831) and (695, 831). At the same size the browser regression allows four pixels around each center and each speech-bubble edge. The web uses the source button faces and diagonal arrow, a green progress bar, and a two-line world label. A builder works beside the unfinished Cannon using the original 18-frame hammer cycle at 24 frames per second. The worker's position beside the site is reconstructed from the historical frame. The approach from the hut, site scale and ground registration, and the resource strip still need comparison. The Skip control is a web shortcut. Compare those details directly on the pinned client. [Touch, timing and geometry test](../tests/browser/opening-placement.spec.ts)

The Goblin challenge uses its source speech face and a separate green **Bring it on!** button. Starting the defense keeps the village camera in place. Six Tutorial Goblins have 1 HP and a movement speed of 7.5 tiles per second. The ordinary trainable Goblin has 25 HP and moves at 4 tiles per second. At the default proposed Cannon tile (26, 27), the web simulation fires at 0.05 seconds, lands its first hit at approximately 0.29 seconds and records six impacts. The source mission specifies a one-second pause before the adviser thanks the player. Three Wizards are ready for Payback after the defense. The three approach directions and wave times are still chosen by the web simulation. Record the target client from the first Goblin's arrival through the Wizard handoff to measure spawn positions, first shot, impact and sound. [Published tutorial sequence](https://www.gamedeveloper.com/business/ux-comparison-clash-of-clans-vs-rival-kingdoms) · [Imported combat and dialogue](../reference/hud/opening-gameplay.json) · [Simulation tests](../tests/opening-home.test.ts)

### First Wizard deployment in Payback

The published landscape frame shows an armed level-one Wizard card with three troops, ten empty slots, the player's two resource balances and 0% damage. The translucent Wizards belong to the teaching animation. At this instant the player still has all three troops. The pinned client contains the field, dirt pads, Wizard portrait, card, damage panel, instruction and 111-frame tap guide. Supercell describes Single Player battles as untimed. [Published gameplay frame](https://image.winudf.com/v2/user/admin/YWRtaW5fNjIxYzg1YmM0N2FkODI5Nzc3NDk4NjMwYjU2OGM1MzRfNzIwLmpwZ18xNzQzNTc4MzIwMzU3/screen-2.jpg?fakeurl=1&h=520&type=.jpg) · [Pinned artwork export](../scripts/import-native-payback.py) · [Single Player rules](https://support.supercell.com/clash-of-clans/en/articles/single-player-attacks-2.html)

![First Wizard deployment in the published mobile frame and the playable web build, at the same resolution](screenshots/payback-deployment.webp)

| Checkpoint | Web behavior and comparison | Remaining check on the original |
| --- | --- | --- |
| Tap Attack after receiving the Wizards | The battle opens with the Wizard armed. The camera places the Cannon at (538.5, 213) and the Goblin Hall at (788.5, 281) on the 1126 × 520 reference. The browser check allows three pixels on both ground centers and four pixels on the card, tray and damage panel. | Record the camera travel, the frame when it settles, the guide's first appearance, the Cannon's facing, the idle Goblins, prop shadows and edge shading. The published image leaves the phone and build unidentified. |
| Touch the Cannon, then clear ground | A one-tile exclusion margin around each structure drives both the red outline and the touch rule. An illegal tap keeps three Wizards. Three taps on open ground count down individually to two, one and zero. The first accepted tap clears the teaching hand and text. The empty portrait turns grey. In the web build, tapping the damage panel also gives access to the exit action. | On the target phone, try both sides of the line, a press that becomes a drag and a held finger. Measure the rejection effect, hand dismissal, first unit appearance, card feedback and sound against the release frame. Check when the original offers exit. |
| Spend one or spend all three | From the default opening balances, a single well-placed Wizard can clear both buildings in the web simulation. Two undeployed Wizards return to Home. The raid delivers 500 gold and 250 elixir into the remaining storage space, leaving 1,000 of each. | Record the same legal tile, first target, projectile flight, first damage, destruction order, star reveals, displayed loot and homecoming. Compare an early exit and a retry separately. |

[Measured frame](../reference/hud/payback-frame.json) · [Landscape touch and geometry regression](../tests/browser/payback-deployment.spec.ts) · [One-Wizard return and storage regression](../tests/opening-home.test.ts)

#### The deployment ring and the first target

A published attack shows two signals at once. A pale ring surrounds the Archer drop outside the wall. An orange crosshair sits on the Wizard Tower inside it. The old web build put a greenish ring and five sparks at the tap and left the target unmarked. The comparison recreates the photographed enclosure in a practice battle. Sixteen level-five walls surround the three-by-three tower. Its small purple patches informed the choice of a level-two tower. A real touch at (1129, 522) releases one Archer. Both crops show the same pixels of a 1600 × 1200 viewport. The author’s red arrows appear in the original. [Original attack and explanation](https://vintagewrath.blogspot.com/2014/07/war-22-observations.html) · [Historical deployment help](https://cocstrategy.wordpress.com/2013/01/)

![Original and recreated Archer deployment against a Wizard Tower at matched zoom, above five phases of a playable Wizard deployment in Payback](screenshots/first-deployment-feedback.webp)

| Detail | Original evidence | Playable check |
| --- | --- | --- |
| Ground ring | The pinned Wizard and Archer deploy effects specify one stationary particle at the drop. Its original face is 65 × 49 source units. The emitter grows from 1% to 120% over 300 ms and fades over the last 100 ms. | Twenty-seven troop types use this effect. In Payback the Wizard moves away while the ring stays at the tap. At 300 ms the ring is gone and the target is still marked. In the Archer comparison, 666 rim pixels brightened the grass by a median of 35 red and 26 green levels in Chromium. |
| Target position | On the published 1600 × 1200 frame the crosshair is centered near (887, 590). The enclosure puts the tower’s ground center near y = 607.5. Its tile height is about 45 pixels. | The building mark sits 0.39 projected tile heights above center. At the original camera pitch, its painted center on the recreated Wizard Tower is (886.5, 591), about one pixel from the historical center. At 1126 × 520 the Cannon’s ground center is near (538.5, 213). At 0.20 seconds the changed orange pixels span x = 503–573 and y = 173–227, centered at (538, 200). |
| Horizontal blades | The gold fill of the two horizontal blades spans about 90 pixels across their outer tips in the historical frame. | It spans 94 pixels in the recreated frame. The four-pixel width difference is visible at matched zoom. A recording of 18.400.21 would let us compare the same animation phase and shading. |
| First target | The original help describes a crosshair for the first target of each deployed unit. The pictured Archers are targeting the defense across the wall. | On a second layout, an Archer and a Goblin dropped at the same point mark the nearby Cannon and the more distant Gold Storage respectively. A second Archer refreshes the Cannon mark. Later automatic target changes and Siege Barracks releases produce no new first-target cue. |
| Animation and replay | The pinned crosshair has five pieces and 50 frames at 60 fps. Frames 0 and 19 label the start and end of its appearance. Frames 29 and 49 label its disappearance. The published frame establishes placement. | Playback currently runs the authored sequence once. Reduced motion holds frame 19. Seeking into a drop restores its ring and target at the corresponding battle time. The recorded inputs and damage calculation stay the same. |

**Balloon deployment.** The level-one Balloon’s client effect plays `balloon_deploy_02.ogg` at volume 80. Its effect row names no particle, animation or camera shake. Eleven units in the playable roster have this sound-only setup, including the Healer, Baby Dragon, Druid and Battle Blimp. In a Town Hall 8 practice attack, the previous web build emitted five pale sparks and an expanding ellipse beneath the Balloon. Touch input added a green ripple and a white chevron. The current build plays the deploy sample once and marks the Wizard Tower. The card goes from two Balloons to one. An Archer released by touch now shows only its authored pale ring at the drop. A published Brute Force attack shows a level-six Balloon crossing a wall, a single dark spot below its basket and the orange crosshair on the nearer Cannon. The sound test uses a level-one Balloon. [Original battle image and walkthrough](https://clashofclans.gamea.co/c/p9ukoguo) · [Original sample](../public/assets/audio/troops-native/balloon_deploy_02.ogg) · [Balloon touch, sound and field checks](../tests/browser/balloon-deployment-feedback.spec.ts)

![A published Balloon attack alongside the same touch in the previous and current web builds](screenshots/balloon-deployment-feedback.webp)

#### Balloon flight over Brute Force

The historical Brute Force image and the web captures below show a level-six Balloon approaching the nearer of two Cannons. Seventeen wall intervals span roughly 324 horizontal pixels in the original. Setting the web camera to 19.05 pixels per wall interval reproduces that scale. The two web captures freeze the same source animation frame at 0.25 battle seconds. The crops have the same magnification and line up at the ground shadow. The archive has no device or client version attached. [Published battle](https://clashofclans.gamea.co/c/p9ukoguo) · [Measurements and pixel-difference method](../reference/hud/first-deployment-comparison.json)

![Published game, previous web build and updated web build showing the level-six Balloon, shadow and Cannon](screenshots/brute-force-balloon.webp)

| At the scale of the photographed wall | Published game | Previous web build | Updated web build |
| --- | --- | --- | --- |
| Balloon body width | Approximately 55–59 px, estimated against the overlapping wall | 30 px | 59 px |
| Shadow below the basket | One dark spot on the grass | A 9 px spot in midair and a separate 16 px ground oval | One 17 px wide shadow on the ground |
| Distance from crown to center of ground shadow | Approximately 95–99 px | 79 px | 98.5 px |

All 13 Balloon levels use a clip that positions the flying body above its ground origin. The first draw in each nonempty frame is a black texture with graduated transparency. The web renderer now uses the same source-to-field scale as the palisade and draws that texture beneath buildings. The basket clears rooftops and the health bar follows the envelope. A touch outside the southern wall sends the Balloon across an occupied wall tile and into its first attack. The same body registration applies to defending Balloons. [Source animation](../public/assets/troops-native/balloon/graph.json) · [All levels and animation states](../tests/balloon-field-art.test.ts) · [Painted shadow and first Cannon hit](../tests/browser/balloon-field-registration.spec.ts)

In a separate run at the packaged game’s normal scouting zoom, one touch took the Balloon count from two to one. By 3.75 battle seconds the nearer level-five Cannon had fallen from 600 to 114 HP. The farther Cannon still had all 600 HP. The 6.7-second silent clip includes the tap, flight, target marker and first damage. [Watch the packaged attack](screenshots/brute-force-balloon.mp4)

#### Goblin village scenery

The pinned campaign uses three foregrounds. Sixty-four villages choose the default field, including Payback and Brute Force. Twenty-three specify the second field, including Goblin Outpost. Three specify the third, including M is for Mortar. Each now loads its own field when scouting opens and uses its building foundation atlas through the fight and replay. Returning Home restores the village scenery. The client’s red Goblin Hut and its Cannon art differ from the older screenshot. The board shows the complete static foreground for each selection and a normal scouting frame below it. [Pinned village rows](../reference/campaign/catalog.json) · [Field exporter](../scripts/import-native-goblin-fields.py) · [Scouting and return across all three fields](../tests/browser/goblin-fields.spec.ts)

The change is visible on the bare grass outside the Brute Force wall. At original image position (42, 320), the median color of a 9 × 9 pixel patch is RGB (128, 119, 63). The previous web field measured (165, 198, 41) at the corresponding location. The updated field measures (118, 118, 64). The source field’s green and blue channels are within one level there. The red channel is still ten levels darker. Two more exterior samples are recorded with the wall registration. [Pixel samples](../reference/hud/first-deployment-comparison.json)

![Complete source foregrounds and the corresponding scouting screens for the three Goblin village sceneries](screenshots/goblin-battlefields.webp)

**Next device comparison.** Record a single legal release over Payback and a pair of rapid releases on an ordinary opponent. Measure finger release, ring onset, first visible crosshair frame, settled hold, disappearance and first hit on the same time axis. Repeat against a tall defense, a moving defender and a friendly healing recipient. For the Giant and Golem, compare the three grass particles, three dirt particles and the 200 ms camera shake specified in their deploy rows. Record the level-six Balloon on the pinned build from release through its first bomb. Measure the canopy, basket, ground shadow and first damage frame at the same zoom, then repeat with a defending Balloon. Compare the three fields at their edges for pan limits, lighting and ambient movement. Repeat with a hero and pet. The historical still supplies one building height. Its tower faces forward, its wall caps join differently, and the dirt under the tower extends farther than in the practice reconstruction. The target build’s hold time, actor offsets and overlapping-drop behavior still need footage.

[Watch the packaged attack through Return Home](screenshots/first-deployment-feedback.mp4) · [Frame measurements and scope](../reference/hud/first-deployment-comparison.json) · [Source crosshair timeline](../reference/hud/deployment-target.json) · [Source ground ring](../reference/hud/deployment-ring.json) · [Combat and replay checks](../tests/deployment-target.test.ts) · [Payback touch and pixel check](../tests/browser/first-deployment-target.spec.ts) · [Matched enclosure check](../tests/browser/wizard-tower-deployment-target.spec.ts)

#### The Tutorial Cannon and the first Wizard hit

The Tutorial Cannon starts with its barrel pointing toward the upper left, then turns toward the deployed Wizard. The earlier web build kept the same frame throughout the fight. The client’s Tutorial Cannon row enables the movable turret and names its base, body, muzzle effect, projectile, hit effect and damaged artwork. Its NPC stats give it 250 hitpoints and 1.6 damage per shot. [Imported presentation fields](../reference/hud/payback.json) · [NPC stats](../reference/campaign/npc-buildings.json) · [Source projectile](../reference/cannon/projectiles.json)

![The Tutorial Cannon in the published game frame, the earlier web build, and the updated build](screenshots/payback-cannon-comparison.webp)

At 1126 × 520, comparing all 36 distinct barrel directions against the published mobile frame gives the best match at turret frame 150. The previous web build displayed frame zero and the body sat about 13 pixels too high relative to its dirt pad. The updated build uses the 56-unit source tile to size the artwork. Repeating the fit on the web capture selects frame 150, with about one pixel of difference in registration. The published image does not identify its device or client version. The later field comparison below measures the ground color and lighting in the same frame. [Reference frame and measurements](../reference/hud/payback-frame.json)

For the web timing run, deploy one level-one Wizard at (24.5, 28.05), just outside the southern edge of the Cannon’s exclusion zone. Time zero is the accepted deployment. The table distinguishes the calculated arrival time from the simulation update that displays the change. This run advances the simulation in 50 ms steps. The separate production recording follows the touch route at normal speed and has no audio track. [First-hit regression](../tests/opening-home.test.ts) · [Production playthrough](screenshots/payback-cannon-first-fight.mp4)

| Event | Time in the web run | What the player sees |
| --- | ---: | --- |
| Cannon acquires the Wizard and fires | 0.050 s | The barrel turns and the source cannonball leaves the Cannon. The attack tray shows two Wizards remaining. |
| First cannonball arrives | 0.263 s | The Wizard takes 1.6 damage at the 0.300 s update. The source projectile travels at 12 tiles per second. |
| Wizard releases his first fireball | 1.500 s | The bolt crosses 2.55 tiles at five tiles per second. The Cannon still has 250 hitpoints. |
| First fireball arrives | 2.010 s | The Cannon drops to 175 hitpoints at the 2.050 s update. |
| Fourth fireball destroys the Cannon | 6.510 s | At the 6.550 s update, rock-and-wood debris replaces the turret. The Wizard advances toward the Goblin Hall. |
| Final fireball destroys the Hall | 18.663 s | The 18.700 s update awards three stars. The result credits 500 gold and 250 elixir, and two unused Wizards return Home. |

The source supplies five rubble arrangements. The web chooses one by building ID so returning to the same replay reproduces it. Record the same touch on an original phone to check the idle direction over time, the angle while tracking, which debris appears, the audible shot and the delay between release, visible contact and the health bar. Version 306 records the source cannonball. Through version 305, playback retains the previous 16-tile-per-second shot. [Replay regression](../tests/npc-buildings.test.ts) · [Browser checks for aiming, fallbacks and rubble](../tests/browser/native-cannon-states.spec.ts)

#### Payback terrain, shadows and deployment boundaries

In the published opening frame, the Cannon’s dirt pad turns warm brown inside the red line. The pine trees and sharp stones cast shadows onto their own pads. The yellow-roofed Hall casts a broad diamond shadow to its left. All three details now follow the underlying game objects as the player pans and zooms. [Original frame and registration](../reference/hud/payback-frame.json) · [Source artwork importer](../scripts/import-native-payback.py)

![Original mobile frame, previous web build and current production build, with enlarged tree, Cannon and Hall crops](screenshots/payback-field-comparison.webp)

Matching unobstructed grass patches showed that the web terrain sat about 21 screen pixels too low at 1126 × 520. The source tile pitch already matched within 0.3%. The correction moves the field texture independently of the buildings and touch targets. The web renderer now uses both planes of the client’s screen overlay and the seven distinct NPC shadows for the twelve obstacles and two torches. The exclusion fill uses the same half-tile cells as the visible perimeter. [Source metadata](../reference/hud/payback.json) · [Ground and input regression](../tests/browser/payback-deployment.spec.ts)

The Payback layout places building 1000001, a Town Hall with the Goblin roof. The client assigns that row the diamond shadow in `townhall_base`. The visually similar Goblin Hall is a different building, 1000017, with a rounded shadow. Fitting the roof to the original frame gives 0.812 screen pixels per source unit and a ground anchor at approximately source y = 84.5. A four-tile footprint gives y = 84. The shadow clears when the Hall falls. [Payback layout](../reference/campaign/layouts.jsonl) · [Town Hall artwork and source transforms](../reference/goblin-buildings/native.json)

| Region in the 1126 × 520 opening | Sampled pixels | Previous Chromium | Current Chromium | Current WebKit |
| --- | ---: | ---: | ---: | ---: |
| Clear grass | 57,375 | 7.99 | 2.29 | 2.29 |
| Grass inside the red line | 697 | 10.17 | 3.65 | 3.81 |
| Dirt inside the red line | 773 | 9.24 | 3.53 | 3.30 |
| Trees and rocks | 38,627 | 13.55 | 4.52 | 4.50 |
| Exposed Hall shadow | 575 | 47.64 | 7.19 | 6.98 |
| Gold meter, icon and amount | 4,964 | 23.39 | 12.34 | 12.34 |
| Elixir meter, icon and amount | 4,818 | 26.67 | 13.82 | 13.36 |

The values are mean absolute differences per RGB channel on a 0–255 scale. Lower values mean closer colors. The comparison applies the same one-pixel Gaussian blur to each frame to reduce JPEG noise. Both production browser captures use the three-Wizard opening and the same camera. The mobile reference leaves its client version unspecified, so the measured exposure, overlay intensity and exclusion color remain estimates. [Reproducible color comparison](../scripts/compare-payback-field.py)

In production, a tap on the Cannon keeps all three Wizards. A legal tap spends one. The Chromium recording follows that Wizard through both destructions, the 100% victory and Return Home, with two Wizards left. WebKit also rejected the blocked tap and accepted its legal neighbor. [Production playthrough](screenshots/payback-field-gameplay.mp4)

The gold and elixir counters use the same 200-frame meter artwork as the returning Home wallet. The two tracks span approximately 139 × 19 pixels in the published opening. At 500 gold and 750 elixir, each track shows the corresponding fraction of its 1,000 capacity. The packaged one-Wizard run showed seven distinct meter states, from 500 gold and 750 elixir to both counters full at 1,000. The straight-alpha conversion now also covers the texture page carrying the middle of the elixir highlight. This restores the continuous reflection on the Home elixir and dark-elixir tracks as well. [Wallet source importer](../scripts/import-native-village-ui.py) · [Home meter regression](../tests/browser/native-hud.spec.ts)

![Original mobile resource meters beside the previous and current web meters at the same magnification](screenshots/payback-wallet-comparison.webp)

Both torches now play the client’s `deco_torch1` export during scouting and combat. Its flame repeats every 37 source frames and its additive glow every 100, both at 24 fps. The glow brightens the dirt around the post. Reduced motion holds the first pose, and replay samples the animation at the selected battle time. The registered portrait stays visible while the two texture pages load and if one fails. [Source timelines](../reference/hud/payback-torch.json) · [Animation regression](../tests/goblin-building-art.test.ts)

![Five samples of the same torch showing the original flame and glow over Payback ground](screenshots/payback-torch-motion.webp)

To verify the two clocks in the renderer, the web check held the rest of the battlefield still and sampled the same 72 × 71 crop. At frame 12, 1,076 crop pixels differed from frame zero by more than four channel levels. At frame 37 the glow still differed, and at frame 100 the flame still differed. At frame 3,700 the rendered crop matched frame zero exactly. The public mobile screenshot supplies the position but cannot establish the initial flame phase. [Replay and seek regression](../tests/browser/native-campaign.spec.ts)

#### The three Goblins and the Overall Damage panel

The published opening catches all three residents mid-stride. The Cannon-side Goblin is running to the right, the one west of the Hall faces downfield, and the one at the doorway faces upfield. Comparing both facings of the original idle and running clips against the JPEG gave walk frames 14, 8 and 6 respectively, counted from zero. Their estimated foot positions are (503, 264), (716, 235) and (802, 323) at 1126 × 520. Reduced motion holds those three poses during scouting. [Published frame and fitted poses](../reference/hud/payback-frame.json)

![Published mobile frame and two web builds with the three Goblins, red perimeter and Overall Damage panel enlarged](screenshots/payback-residents-and-damage.webp)

Each resident walks and pauses near its opening position. A blocked deployment keeps the patrols going. A legal deployment sends all three to the doorway. The two farther away pass around the wall. The nearest goes straight inside. The campaign level gives the buildings and obstacles, and the character data gives the 24 fps artwork and the troop’s four-tile-per-second speed. The individual patrol routes, the approach to the door and using the troop’s speed for civilians are reconstructions. The published description of campaign Goblins confirms that they take shelter when attacked. A timed recording of 18.400.21 is still needed to match those movements. [Campaign level](../reference/campaign/provenance.json) · [Character behavior](https://clashofclans.fandom.com/wiki/Goblin) · [Production recording](screenshots/payback-residents-gameplay.mp4)

New Payback recordings preserve the patrol positions at the first deployment. The same residents return on rewind and take the same paths after exporting and importing the raid. Older recordings start their retreat from the photographed positions. Residents have no hit points, targets or army cost. Returning Home clears the three field sprites. [Replay round-trip test](../tests/native-campaign.test.ts) · [Live raid and rewind checks](../tests/browser/native-campaign.spec.ts)

The deployment line has a soft warm edge and a darker center just inside the restricted area. Matching cross-sections from three sides of each diamond improved the outline around both buildings. These measurements exclude residents, corners and the teaching hand. The existing half-tile grid still decides where a touch is legal. When the Cannon falls, its outline clears and the Hall retains all four sides. The width, colors and small inward shift are fitted to the published frame. The first-tap fade timing still needs a phone recording. [Boundary drawing](../src/game/scene.ts) · [Ground and input checks](../tests/browser/payback-deployment.spec.ts)

The original damage control places the centers of the three stars near x = 956, 980 and 1004, all at y = 389. Its empty star is a half-opacity black silhouette. Earning a star plays six transitional poses at 24 fps and holds the final white star. The counter and its label use the same touch target for battle options at every damage value. [Source control and star anchors](../reference/hud/payback.json) · [First-deployment and score checks](../tests/browser/payback-deployment.spec.ts)

| Region at 1126 × 520 | Pixels | Previous Chromium | Current Chromium | Current WebKit |
| --- | ---: | ---: | ---: | ---: |
| Goblin beside the Cannon | 756 | 22.86 | 7.23 | 7.23 |
| Goblin west of the Hall | 725 | 24.89 | 9.12 | 9.11 |
| Goblin at the doorway | 806 | 21.95 | 9.53 | 9.52 |
| Overall Damage panel | 8,470 | 13.95 | 5.69 | 7.57 |
| Three damage stars | 1,679 | 14.57 | 3.93 | 3.79 |
| Cannon deployment line | 2,730 | 5.82 | 3.78 | 3.78 |
| Hall deployment line | 2,872 | 5.28 | 3.28 | 3.24 |

The figures use the same one-pixel blur and 0–255 RGB error as the field comparison above. In Chromium the visible white lettering of both the heading and percentage now ends within one pixel of the original on all four sides. In the packaged one-Wizard run the counter showed zero, one and three earned stars. The first award played its quarter-second reveal at 50% damage. The raid delivered 500 gold and 250 elixir, reached 100% and returned Home with two Wizards left. [Comparison script](../scripts/compare-payback-field.py)

### Payback results and the second builder

The first victory now shows stars over the battlefield, total damage, the gold ribbon, credited loot, the number of Wizards spent and one green **Return Home** button. The pinned result scene places its outer stars 123 source units from center at 75% scale. The middle star sits about 43 units higher. Earned stars use the 14 source frames at 24 fps, including the flashes. Reduced motion displays the settled face. Ordinary raids, Practice and replays have different result controls. [Pinned screen layout](../reference/hud/screen-layouts.jsonl) · [Result labels](../reference/hud/raid-result.json) · [Source artwork](../scripts/import-native-village-ui.py)

![Four frames from the playable web opening showing the first victory, the adviser after returning Home, the second Builder’s Hut in Resources and its placement controls](screenshots/payback-homecoming.webp)

| Gesture | Verified in the web game | Compare on the target phone |
| --- | --- | --- |
| Finish Payback and return | One well-placed Wizard wins with 100% damage. The result lists one Wizard used, 500 gold and 250 elixir credited after the opening purchase. Home has 1,000 of each and two unused Wizards. Defeat keeps the Payback mission available. | Record the last hit, star order and spacing, whether characters appear beside the ribbon, totals before and after storage fills, the dismissal frame, cloud duration and the Home camera landing. |
| Hire a second builder | The adviser first explains spending looted gold, then hiring a second builder. Resources opens with the hut selected. Cancel returns to the same instruction. Confirming any legal proposal adds one level-one hut immediately. The next adviser line introduces elixir. | Check the card order, native suggested tile and physical control positions. The web proposes clear ground near the Hall and preserves a moved Cannon. Verify the exact native tile before certifying placement. |
| Build and train | Place the Collector, Elixir Storage, Gold Storage and Barracks in mission order. Completing the storage missions grants the pinned 1,500 elixir and 1,500 gold up to capacity. A reload resumes the current instruction. Filling the camp with Barbarians closes training and leads to the Goblin Forest map. The touch regression keeps two unused Wizards from Payback and adds 12 Barbarians. | Record the construction-complete cues, exact moment of each resource grant, the training threshold with unused Wizards, map selection motion, the second victory, naming and the first Town Hall upgrade. |

**Builder price requires a version check.** The pinned 18.400.21 table gives the second worker a cost of zero, the third 500, and a new village 250 gems. Supercell’s public support article lists 250 gems for the second hut. The web uses the pinned zero price. Waiting for the Cannon leaves 250 gems after hiring. Spending one gem to finish it leaves 249. The support article does not identify its client build. [Pinned economy](../reference/townhall/catalog.json) · [Supercell support](https://support.supercell.com/clash-of-clans/en/articles/builders-4.html)

[Mission order and original dialogue](../reference/hud/opening-missions.json) · [Return and hut touch regression](../tests/browser/payback-deployment.spec.ts) · [Construction and training touch regression](../tests/browser/opening-economy.spec.ts) · [Save and reward accounting](../tests/opening-home.test.ts)

### Goblin Forest to Town Hall 2

| Interaction | Implemented behavior and source evidence | What still needs a matched phone recording |
| --- | --- | --- |
| Win Goblin Forest and return | The result lists each deployed troop family and provides Return Home. The adviser asks the Chief’s name. If all troops are spent in a defeat, the player can train again. A background checkpoint after earning a star settles the raid once. | Compare a partial victory and a full clear. Check deployed cards, displayed versus deposited loot at full storage, the first Home frame and the adviser’s entrance. |
| Enter a Chief name | The original 530 × 290 form has one input and a green Done button. It accepts a local 2–15 character name, rejects an empty or overlong entry, and preserves the confirmed spelling across reloads. The mission awards up to 400 elixir. The short local hint omits the original account and rename claims. | Capture the on-screen keyboard, safe-area resize, invalid-name state, title baseline, native input focus, voice start and return. The local village does not implement account-service branches. |
| Upgrade Town Hall 1 | Select the Hall on the field, review its source-framed confirmation and accept the 1,000-gold price. Closing the review spends zero. The regular builder takes ten seconds, raises hitpoints from 400 to 800 and releases the builder. Completion grants up to 900 gold. With 2,500 gold before the purchase, the verified final balance is 2,400. | Compare the building selection controls and their position, bar geometry, unlock order, success effects, builder travel and timing of the second adviser line. |
| Open the builder menu | The mission points up to the builder counter. Opening it shows the original suggestion speech. The Classic builder portrait, counter plate and scrollable black bubble use the original assets. The menu shows current jobs, suggested upgrades and other upgrades. Selecting a suggestion takes the player to the building or Shop. | Compare the list with zero, one and two busy builders and when funds are low. The client assets establish the bubble art and row layout. Recommendation ranking is local. List height, scroll momentum and the moment the native guide retires still need direct comparison. |

![The name popup, Town Hall confirmation, builder counter and first suggestion from the packaged web game](screenshots/goblin-forest-homecoming.webp)

[Opening mission rows](../reference/hud/opening-missions.json) · [Original form text](../reference/hud/opening-forms.json) · [Town Hall costs and unlocks](../reference/townhall/catalog.json) · [Supercell name rules](https://support.supercell.com/clash-of-clans/en/articles/how-to-change-your-username.html) · [Touch regression](../tests/browser/opening-economy.spec.ts) · [Builder suggestion behavior](BUILDER-MENU.md)

### Attack and Single Player

The pinned English Attack shell names three modes in order, Multiplayer, Single Player and Practice. Its Single Player content includes a scrolling map, Stars Total and two layouts for available loot, with and without dark elixir. The map stores four marker states for open and locked villages before and after selection. The selected open marker places Attack below the village. All four marker faces, both star faces, the Attack face and the three tab icons in the web build now come from that source. [Screen geometry](../reference/hud/screen-layouts.jsonl) · [Map coordinates](../reference/campaign/map-points.json) · [Artwork extraction](../scripts/import-native-village-ui.py)

![Supercell’s selected Goblin Forest beside the web build, with both panes at 600 × 645](screenshots/goblin-forest-reference.webp)

Supercell’s published frame shows Goblin Forest selected with zero stars, 500 gold and 500 elixir. The map title and total are above the parchment. Untouched villages have bare markers, the selected name is white, and the available loot overlays the trail. The artwork importer now recovers 26 landmark captions, including Lake of P.E.K.K.A and Forbidden Forest, from the English client and the map’s text placements. [Official screenshot](https://support.supercell.com/images/CC_Screenshot_SinglePlayer.webp?v=1759323427) · [Single Player instructions](https://sc-clashofclans.zendesk.com/hc/en-us/articles/49529122807323-Single-Player-Attacks) · [Landmark positions](../reference/campaign/map-landmarks.json)

For the comparison, both panes measure 600 × 645 px and the web map is scrolled to the reference village. The published map frame starts near (23, 162) and measures about 560 × 426 px. The web frame starts at (22, 162) and measures 561 × 426 px. The regression compares the frame, counter, loot strip, Attack button and the centers of Payback and Goblin Forest with a four-pixel tolerance for reading painted edges. Typography, shadow pixels, touch behavior and all other states remain separate checks. The source image does not identify its device or exact build. [Measured bounds and image digest](../reference/hud/single-player-pane.json) · [Browser comparison](../tests/browser/native-hud.spec.ts)

| Checkpoint | Current web behavior | What to match on the original phone |
| --- | --- | --- |
| Tap Attack from Home | A returning village opens Multiplayer on its first Home Attack after launch. Later visits reopen the last mode the player deliberately chose. During the Goblin lessons, Attack opens Single Player. The Map shortcut also opens Single Player. The counter totals the earned stars across the 90 Goblin villages, up to 270. | On fresh and returning accounts, film the first highlighted tab, initial scroll and village state before touching the map. Record the entire phone, including the area beside the map. Repeat with an event inactive and active. The pinned Attack clip has separate treasure-hunt and card-hunt placements. |
| Tap an open village | Payback changes from an orange marker to the Goblin portrait. The selected name appears above the portrait, Attack appears below, and the overlay reports remaining resources. Untouched villages display no stars. A village with a recorded score shows its progress. One tap selects and a second tap on Attack enters battle with a ready army. | Compare marker center, name baseline, star spacing, button bounds and the time from release to the selected frame. Repeat on a partially looted village and one with dark elixir. |
| Tap a locked village, then go back | Its selected locked artwork and prerequisite appear. Attack is unavailable. Opening the scout and returning or switching modes preserves the map position and selection. | Check whether the native client recenters, animates or exposes a scout at this point. Record its exact lock response and return destination. |
| Prepare with an empty army | Attack opens the selected village’s scout. Prepare Army opens the roster. Closing it returns to that opponent and the attack can start when troops are ready. | Count the taps from the locked-out attack to the first deployment. Record which control owns focus and whether the selected village or camera moves. |
| Switch modes | Practice offers 17 of the 19 source lessons and enforces their Town Hall locks. Multiplayer shows Battle and Ranked Battle. Find a Match reviews the army before searching for a local opponent. The village list and local shortcuts are still visible beside the landscape map. | Capture the native companion pane, Practice lesson tiles, opponent search, cancel and first scout. Move or remove each secondary web control according to that comparison. |

In guided Giant Smash, the same deployment ring appeared 62 px lower on the first retry at 390 × 844. The first entry used the temporarily displayed Home artwork to limit the battlefield camera. The camera now uses the active battlefield for both entries, and the retry test checks that the marker returns within one pixel of its first position. In Yeti Smash at 320 × 568, the Grand Warden target could also sit behind the troop tray after a retry. When panning cannot uncover the target, the guide now uses the regular battle zoom and frames the target again. Comparing these positions with the original game still requires its device recording. [Practice camera regression](../tests/browser/practice-mode.spec.ts)

### Regular Battles from My Army

The earlier web build sent My Army’s Battle button to the Goblin Map. Choosing Multiplayer there exposed a single local trophy offer. In the updated build the first tap opens the two battle cards. The regular card shows the Town Hall’s gold fee. At Town Hall 10 the first search costs 900 gold and skipping to the next opponent costs another 900. The army can be edited and the review can be cancelled before paying. [Battle modes and rewards](https://supercell.com/en/games/clashofclans/blog/release-notes/get-ready-for-ranked-update/) · [Contemporary player report of the Army route](https://www.reddit.com/r/ClashOfClans/comments/1ozu8hz) · [Instant army availability](https://supercell.com/en/games/clashofclans/blog/release-notes/welcome-to-clash-anytime-update/)

![Supercell’s matchmaking screenshot and a Town Hall 16 web village with the same 1,500-gold search fee, followed by the earlier menu and the current army review](screenshots/regular-battle-menu.webp)

| Checkpoint | What the player can verify | Still to compare |
| --- | --- | --- |
| Open Multiplayer | Both cards, their landscape illustrations, the blue Info controls, search plate, wood backing, footer and two star faces come from the pinned 18.400.21 client. Below Town Hall 7 the regular card widens and the right card explains the unlock. Two earned stars illuminate two of the five footer stars. | Record the entire phone around the published crop, including the close control, backgrounds and safe areas. Capture the unlock transition and a partly filled Star Bonus on the same device. |
| Read the panels | The in-game Supercell Support panel and a Town Hall 16 web panel are scaled to 466 × 498. The regular card begins at approximately (29, 101) in both. Find a Match begins at (43, 324) in the original and approximately (44, 322) on the web. Both show the 1,500-gold search fee. The bonus strip begins at approximately (29, 455), with the star row beginning near x = 180. | The published account shows “Finding opponents!” in Ranked Battle. The web account is unranked and can open the local League Ranking. Live enrollment, rank, defense controls, remaining attacks and tournament time require separate account states and comparisons. |
| Review the army | Find a Match opens My Army with Attack! as the confirmation. Editing adds a Barbarian to the roster and scouting carries the edited count. Closing the review goes back to Find a Match, with the gold balance and opponent sequence preserved. | Match the original tap targets, troop picker animation, clouds, sound and frame of the first accepted input. Record the highlighted tab after relaunching the original client from each mode. |
| Scout and attack | Confirmation spends the listed fee. Next replaces the opponent only when the fee can be paid. A failed search keeps the scout. Leaving before the attack writes no log. A legal deployment spends a unit from the battle tray. The result reflects the attack and the full prepared army is ready at Home. | The opponent is drawn from locally available layouts. Online player villages, their inventories, names, shields and server latency still need a matching implementation. Record the silhouette, loot and camera on arrival on the same opponent. |
| Resolve and replay | Regular loot respects storage limits, stars count toward the Star Bonus, and the result and replay keep the regular Battle mode. Trophy totals and Goblin Map completion stay independent. | Compare first damage, loot transfer, animated result elements and return to Home on the same successful raid and surrender. |

Supercell also published a nearly square announcement mockup with the cards closer to the header and a different Battle Log icon. At the same 466 px width its regular card begins near (18, 80). The later layout comparison uses the in-game Support screenshot, whose log control and 1,500-gold fee agree with the pinned assets and Town Hall table. The two crops establish different panel arrangements. A full-device recording is still needed to establish the viewport placement. [In-game Support screenshot](https://support.supercell.com/images/ccfindingopponents.webp?v=1759310634) · [Announcement article](https://supercell.com/en/games/clashofclans/blog/news/battle-and-ranked-modes-are-coming-to-clash-/)

[Announcement mockup](https://clashofclans.inbox.supercell.com/lqe2co20rkhw/2tky4myDUiabZYHUl3GpGe/35ecc1040a14f78c6a4ba1340e4a89d8/Battle_Ranked_NEW_Mockup.png) · [Pinned panel dimensions and strings](../reference/hud/multiplayer-menu.json) · [Playable touch and layout checks](../tests/browser/regular-battle.spec.ts) · [Match, rewards and replay checks](../tests/regular-battle.test.ts) · [Packaged web walkthrough](screenshots/regular-battle.mp4)

#### Reviewing a regular army before scouting

Two players published pre-attack army screens on 17 November 2025. The full-device image shows a level 62 Grand Warden upgrading, three ready heroes, 42 Valkyries using 336 of 340 spaces, eleven Earthquake Spells and three Wall Wreckers. The second player had one level 12 Barbarian, four empty hero cards and no reinforcements. Both screenshots show Save on My Army, a separate down arrow on Saved Recipes and green crossed swords above the word Attack! The screenshots establish the states and their arrangement. Neither identifies its exact client build. [Full-device review](https://www.reddit.com/r/ClashOfClans/comments/1ozk4mt/) · [Empty-hero review](https://www.reddit.com/r/ClashOfClans/comments/1ozfan6/) · [Original files and checksums](../reference/hud/army-overview-frame.json)

![Two original regular battle reviews alongside the web build, with an upgrading Warden and four empty hero cards, followed by the original, previous and updated Attack controls](screenshots/regular-army-review.webp)

| Checkpoint | Original and previous web behavior | Updated web behavior |
| --- | --- | --- |
| Open the review | On the original photo scaled to 844 × 390, the panel starts near (84, 12) and the hero row near (92, 95). The previous web positions were (91.47, 21.13) and (99.39, 102.48). | The panel starts at (84.27, 12.26), measures 675.47 × 355.33, and the hero row starts at (92.36, 95.40). The updated frame uses the pinned client’s wood and trim. |
| Read the lineup | The original shows 3/4 and a red marker while the Warden remains in his card. The previous build counted him as ready and showed four colored heroes. | The gray portrait keeps its level, hammer and ground or air badge. Only ready heroes enter combat. A village with no assigned heroes shows four individual plus cards. Picking the Queen leaves the other three open. |
| Change the army | The original marks unfilled sections and places a trash can at each roster. In the previous build, clearing a roster meant first opening its picker. The down arrow beside Saved Recipes was missing. | One tap clears the selected troop, spell or siege roster. The red badge follows capacity. Use Army opens from the down arrow and loads a compatible recipe into the review. Escape restores focus to the arrow and keeps the current army. |
| Commit the search | The original uses a brown map to choose a battle and green crossed swords to confirm the regular raid. The previous review reused the map. | At 844 × 390, the green face spans (621, 326) through (748, 351) in both captures. Attack! plays the original 180-frame, 60 fps control animation. Reduced motion uses its resting frame. A Town Hall 10 touch walkthrough starts with 18,000 gold, quick-loads twelve Barbarians, adds one, pays 900 gold, deploys one and returns with 17,100 gold and thirteen Barbarians prepared. |

The next original comparison needs the Castle row in three states. Capture an empty Castle before Add, a Castle with a mixture of colored and dim cards alongside the 31-medal price, and a full Castle on the scouting tray. Supercell documents that overflow donations can queue for a later battle and that self-reinforcement purchases use the maximum level the Castle allows. Compare the confirmed inventory, outstanding request and overflow queue separately. Match the donated unit levels and the account’s Raid Medal balance so each tap can be checked against the same starting state. The web review now shows the request for the active army and opens the selector on a rebuilt Castle. The native Request control gives the clan-membership message in the local village. The Raid Medal Add action, eligible clan requests and received inventory remain open. [Supercell’s donation and queue rules](https://support.supercell.com/clash-of-clans/en/articles/clan-castle-troops-and-spells-2.html) · [Supercell’s self-reinforcement rules](https://supercell.com/en/games/clashofclans/blog/release-notes/clancapital-releasenotes/)

**Clan Castle implementation order**

1. The active request now follows Cookbook, Saved Recipes, local share links and original-game army codes. Confirm the same units reappear after reload and an incompatible army leaves the previous request intact. Partial deliveries and persistence of received units belong to the next comparison.
2. The Castle row now opens the request selector in My Army and in the saved recipe editor. The comparison below covers adding, removing, the level preference, closing and confirming. Capture the same state on the pinned build to verify edition-specific details.
3. The photographed Request control now handles the village without clan membership. Implement the Raid Medal Add action and eligible clan requests. Compare a running cooldown, insufficient Raid Medals and enough medals for the quoted composition. Confirm the shown amount is charged once and the missing cards become received units exactly once. Capture the same screen after a partial donation and after an overflowing donation. [Castle capacity and medal costs](../reference/official-wiki/spells-siege-super/clan-castle.md)
4. Carry the received levels and counts into scouting. Verify direct Castle deployment and release from a Siege Machine separately, including a return without deployment. Compare what remains on returning home, what advances from the queue and what appears when opening the next regular review. [Existing Siege Machine cargo behavior](../src/game/siege-cargo.ts)

For the hero row, repeat with the same skins, pets, equipment, levels and village background. Record selecting and removing a hero in a nonleading slot. The current live lineup fills from the left. A continuous recording on 18.400.21 is also needed to measure the tap ripple, sounds, the quick menu’s first frame, and the transition from Attack! to the first legal deployment. [Quick-switch interaction report](https://www.reddit.com/r/ClashOfClans/comments/1jle2nu/) · [Supercell’s section removal announcement](https://supercell.com/en/games/clashofclans/blog/news/home-village-changes-2/) · [Browser checks](../tests/browser/army-picker.spec.ts) · [Web walkthrough](screenshots/regular-army-review.mp4)

#### Choosing Clan Castle reinforcements

Supercell’s March 2020 announcement includes an English selector with one Barbarian, one Goblin, one Wall Breaker and one Giant. Together they occupy nine of 45 troop spaces. The spell and siege counters read 0/2 and 0/1. The updated web build uses the `alliance_message_select_reinforcements` window, `capacity_slot` card and English strings from client 18.400.21. The published image predates this client. It establishes the layout and the four-unit example. Its catalog, troop levels, button gloss and checkbox wording reflect that earlier release. [Supercell announcement](https://supercell.com/en/games/clashofclans/blog/news/quality-of-life-changes-more-2/) · [Full-resolution original](https://clashofclans.inbox.supercell.com/lqe2co20rkhw/txNxWDQiK7wxHA_PqhjGA0-ABJLcZ27QTzyX1HtvHwA/46304ab0f4b02445f9f254944f892859/EN_preset_troop-requests.png) · [Source and measured landmarks](../reference/hud/castle-selection-frame.json)

![Supercell’s published reinforcement selector alongside the playable web view at the same size, followed by the empty Castle row and the four pending cards after Confirm](screenshots/clan-castle-requests.webp)

| Action or landmark | Observed result |
| --- | --- |
| Recreate the published selection | At 720 × 531, the blue upper-left corners of the four original cards start at x = 69, 142, 216 and 290, all at y = 80. The web positions are 69, 143, 217 and 290 at the same height. The red close face starts at (630, 35) in both. The dark Confirm outline spans (490, 414) through (665, 491) in both captures. |
| Change the request | Tap a catalog card to add one unit. Tap a selected card to remove one. Each pool has its own capacity and the catalog keeps its horizontal scroll position. The maximum-level checkbox uses the pinned client’s English label. Close and Escape discard changes and return focus to the Castle. |
| Confirm in My Army | The example returns four dim cards, 9/45, 0/2 and 0/1. Removing the Giant and closing the selector restores 9/45. Gold and the ready army remain unchanged. The Castle summary uses the three native Castle emblems. The quantity remains bright over each dim portrait. At 844 × 390 the six cards fit in the 233 px scroll area. Adjacent cards start about 35.7 px apart and the last 51.2 px portrait stays fully visible. |
| Change a saved recipe | Confirm changes the recipe draft. Back discards it, Save writes it to the selected slot, and Use updates My Army. A lower-level receiving Castle fits compatible units into its troop, spell and siege spaces in recipe order. |
| Request without a clan | At 844 × 390, the green Request face starts at (690, 293) and measures 59 × 26 px in both captures. Tapping the Castle-and-speech-bubble button displays the pinned message “You need to join a Clan to get reinforcements”. The selection stays available and all pending cards remain. The actual duration of this message still needs a client recording. |
| Check the next state | Match the photographed combination of bright received cards, dim requested cards and a Raid Medal price. Verify a partial receipt, an overflow donation, a purchase, a cancelled purchase, direct deployment, Siege Machine release and the next return Home. The economy and online clan delivery still need implementation. |

The November 2025 review provides a specific purchase case. The colored cards show one level 5 Wall Wrecker, one level 5 Battle Blimp, one level 6 Rage and one level 7 Freeze. The dim cards show seven Balloons and one Dragon. Their 55 troop spaces account for the 31-medal price if each Balloon costs three medals and the Dragon costs ten. The other four cards occupy the two siege slots and three spell spaces. Use this same inventory for the purchase regression. Deduct 31 once, fill the missing troop cards, preserve the four received cards and verify Castle deployment in the subsequent attack. [Original full-device review](https://www.reddit.com/r/ClashOfClans/comments/1ozk4mt/) · [Capacity and payment rules](../reference/official-wiki/spells-siege-super/clan-castle.md)

The archived screenshot is a published crop. Its surrounding village and catalog scroll position cannot establish the full-device framing for 18.400.21. An original recording from that build is still needed for the appearance of a newly opened empty selector, card tap sounds and animation timing. The recording below exercises the playable web route from army review through selection, Confirm, removal, cancellation and the no-clan Request action. [Web recording](screenshots/clan-castle-requests.mp4) · [Browser interactions](../tests/browser/castle-selection.spec.ts) · [Recipe and save checks](../tests/army-recipes.test.ts)

#### Returning Home Attack and paid opponent skips

A returning player now reaches Find a Match with one tap on Home Attack. Previously that tap opened the Goblin Map and required a second tap on Multiplayer. Supercell instructs players looking for the Goblin Map to tap Attack and then select Single Player. The multiplayer walkthrough describes tapping Attack and choosing Find a Match. The first Payback and Goblin Forest lessons retain their guided destination. [Supercell’s Single Player instructions](https://support.supercell.com/clash-of-clans/en/articles/single-player-attacks-2.html) · [Multiplayer walkthrough](https://www.youtube.com/watch?v=M5LfGeVvsOA) · [Player account of the three taps into battle](https://www.reddit.com/r/ClashOfClans/comments/1ozu8hz)

![Previous and current first Home Attack and scouting screens, plus the original phone scouting frame](screenshots/home-attack-scout.webp)

| Action | Web observation | Native comparison still needed |
| --- | --- | --- |
| Open Attack and change modes | On a returning village, Attack opens Multiplayer. After choosing Single Player, closing and reopening Attack returns to Single Player within the session. The separate Map shortcut opens the Goblin Map and leaves the Home preference alone. A reload starts a new session on Multiplayer. | Record a fresh install and a returning account. From each tab, close and reopen Attack, background and resume the app, then quit and relaunch. Establish which selection and map position survive each action. |
| Confirm a search and skip twice | On the same Town Hall 10 save, the wallet reads 18,000 at Home, 17,100 after confirming the first search, 16,200 after the first skip and 15,300 after the second. The previous second skip returned Lava & Loons for another 900 gold. The current sequence is Rolling Terror, Lava & Loons, Witch Slap. When multiple layouts are eligible, each paid skip excludes the one currently visible. | Obtain two successive searches on the same Town Hall and opponent pool. Measure the last interactive frame before clouds, first clear frame, camera placement, new timer and first accepted troop selection. |
| Read a scout | The original phone shows the wallet at upper right, centered countdown, available loot as amounts, and the gold price on the orange Next button. The regular web scout now carries these into a taller landscape with a single-row army. The search cost is visible in narrow portrait too. Damage appears after combat starts. | The published phone charges 1,700 and shows Boost Heroes. The web example charges the pinned Town Hall 10 fee of 900. Match army levels, Hero Potion availability, display settings, viewport and scenery before comparing exact positions or button availability. |
| Deploy, end and return | One Archer tap on the third opponent reduces its battle stack from ten to nine. Next disappears, Overall Damage appears, ending the battle opens the result and returning restores Home. Reloading and opening Battle Log retains the opponent. | On an account-matched target, follow the same drop through the first hit, surrender, rewards, return camera and saved replay. |

The original phone provides a second measurement beside the paid skip. Boost Heroes sits just to the right of End Battle. Both are available during preparation in the comparison below. [Boost Heroes on the scouted village](#boost-heroes-on-the-scouted-village)

[Original phone capture and provenance](../reference/hud/phone-raid-hud.json) · [Published scouting image](https://i.redd.it/1adqcm6lekkh1.jpeg) · [Browser checks](../tests/browser/regular-battle.spec.ts) · [Paid search and balance checks](../tests/regular-battle.test.ts) · [Watch the packaged run](screenshots/home-attack-to-scout.mp4)

#### Matchmaking clouds and the paid handoff

From a returning village, open Army → Battle → Find a Match → Attack! The closing clouds first cross the army review. At full coverage the search charges the Town Hall’s fee and loads the scout. Next repeats the sequence over the current opponent. With **Show Dark Clouds in Matchmaking** enabled in Settings → More Settings, the two paid searches use the dark animation. Leaving a scout or a settled raid closes light clouds over the battlefield or receipt, then reveals Home. The web selects opponents locally. A live search that waits for a server is a separate state. [Packaged walkthrough with both preferences](screenshots/matchmaking-clouds.mp4)

![Previous matchmaking transition, updated Army review, and matching light and dark frames from the original artwork and web renderer](screenshots/matchmaking-clouds.webp)

The old build changed the board immediately, then pulled two pairs of rounded panels off the sides. The original asset supplies three textured shapes. The light clip places 15 layers per frame and the dark clip places 16, each with its own draw order, position, scale, color and opacity. Both contain 50 frames at 60 fps. The comparison below uses a second renderer reading the original triangle strips directly. Measurements cover all 329,160 pixels at 844 × 390. RGB is multiplied by opacity before comparison so invisible colors have no weight. [Original asset](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/sc/clouds.sc) · [Reproducible export](../scripts/import-native-matchmaking-clouds.py)

| Source frame | What the player sees | Light, largest channel mean error out of 255 | Dark, largest channel mean error out of 255 |
| --- | --- | ---: | ---: |
| 16 | The Army screen is still visible between the advancing clouds. | 1.35 | 1.14 |
| 49 | Every pixel is opaque in both renders. The board can change invisibly. | 0.42 | 0.50 |
| 29, played on the way out | The new opponent shows through the thinning cover. | 0.85 | 1.30 |

The browser interaction check samples the corners and center at the handoff. The outgoing army still owns search 0 at the first fully covered frame. The opponent owns search 1 when the clouds part. Next advances from 1 to 2 under the second full cover. Repeated activations during a closing animation spend one fee. Escaping the closing army review spends none. A scout exit creates zero log entries. A settled raid keeps its receipt and one log entry through the return. Reduced motion enters the scout immediately. The preference survives a reload and the matching option’s Info control exposes the original English explanation. [Interaction checks](../tests/browser/matchmaking-clouds.spec.ts) · [Original setting text](../reference/hud/dark-clouds-setting.json)

**Remaining device comparison.** Use the same phone, Town Hall, army, language and viewport for two runs with each preference. Record Army → first scout → one paid Next → first deployment → result → Home. Mark the first cloudy frame, last visible part of the outgoing view, fee debit, opponent name, preparation-clock start, first accepted field tap and sound onset. Paid searches center a 1024 × 768 stage, crop it to fill the viewport and reverse the 60 fps clip on entry. A same-build search recording is needed to verify the stage fit, playback speed, peak hold and cue. The full More Settings list also needs an order and help-placement comparison. Completed battles use the separately measured [Return Home transition](#returning-home-from-a-completed-battle).

#### Paid Next on the phone and Fast Forward in combat

![Original, earlier and current phone search prices, then the original and packaged live 4x control](screenshots/phone-regular-battle-controls.webp)

The phone comparison uses the published 2340 × 1080 scout and a Town Hall 18 web village so both buttons read 1700. At 844 × 390 the original orange fill begins at (699, 267) and measures 108 × 49 px. The earlier web fill began at (698, 266) and measured 105 × 48. Its white Next lettering began 7 px to the left of the original. In the packaged Chromium run all three measured rectangles match the source. The orange fill measures 108 × 49 at (699, 267), Next measures 42 × 11 at (747, 276), and 1700 measures 33 × 10 at (748, 297). The magnifier and coin are part of the original button face. The label and the town-specific fee are separate text elements. The comparison measures the painted fill and the bright interiors of the letters. The full devices, village and map art differ. [Original frame](https://i.redd.it/1adqcm6lekkh1.jpeg) · [Phone measurements and artwork identifiers](../reference/hud/phone-raid-hud.json)

Regular scouting previously showed a speed control beside End Battle. A saved 2× or 4× preference could accelerate combat from the first deployment. Supercell’s June 2026 rules unlock Fast Forward after 120 seconds of combat. The current regular attack starts at 1×, reveals the green 72 × 79 client face on the right above Overall Damage, and toggles between 1× and 4×. In the packaged Witch Slap attack the button first became available with exactly 1m 0s left. Tapping it switched to 4×, and a second tap restored 1×. The next scout resets to normal. Replay has its own transport. The later event screenshot shows the right-side placement while the separate release notes establish ordinary timing. Match a full target-device frame at 119 and 120 seconds, then record the pressed frame, cooldown feedback and return to 1×. [June release notes](https://supercell.com/en/games/clashofclans/blog/release-notes/the-anime-fury-update-is-here/) · [Published combat screenshot](https://www.gamermir.com/clash-of-clans/articles/clash-of-clans-grand-town-hall-assault-event) · [Speed and save checks](../tests/battle-speed.test.ts) · [Phone control regression](../tests/browser/regular-battle.spec.ts)

#### Boost Heroes on the scouted village

At 844 × 390, the published purple button covers approximately (126, 291) to (234, 319). The source shows its two-line legend and the small red potion on the right. The web face covers the same rectangle to within one CSS pixel, with a 44 px touch target. The bright interiors of “Boost” span 32 pixels in the source and 33 on the web. “Heroes” spans 40 and 39 pixels respectively. The neighboring End Battle face uses both mirrored native caps and the red center from `end_battle_item`. The original image has a different village and army. Its client build, settings and potion inventory are unknown. [Original scouting phone](https://i.redd.it/1adqcm6lekkh1.jpeg) · [Source and measurements](../reference/hud/phone-raid-hud.json)

![Original and packaged scouting controls at 844 by 390, the in-raid Hero Potion confirmation and the King’s level before and after use](screenshots/scouting-hero-potion.webp)

| Player action | Verified in the web game | Comparison still needed from the original |
| --- | --- | --- |
| Tap Boost Heroes during preparation | The centered “Boost Heroes?” window uses the client’s confirmation art and English text. Cancel returns focus to the button and preserves the armed hero, potion and opponent. | Record the same tap, timing, background dim and default focus on the target device. |
| Confirm with an owned potion | One potion starts a one-hour boost. At Town Hall 18, the carried level-five King fights at level 110 and his level-one L.A.S.S.I fights at level 15. Their village levels stay at five and one. The clock and search fee are unaffected. | Record the HUD with an empty inventory, an active potion, only a pet below its cap and a fully maxed army. The current scouting control requires a held item and at least one eligible carried hero or pet. |
| Deploy, skip, surrender or replay | The purple level badge follows a raised hero into battle and replay. A paid skip carries the boost to the next army. Once preparation expires, an open review closes and preserves the potion. Replaying after expiry reproduces the original hero and pet hitpoints. | Record the last preparation second and first combat second while this review is open. Compare level-badge phase on deployment, loss of focus and replay seek. Capture a permanently maxed hero beside a temporarily boosted one to compare the gold and purple treatments. |

A carried pet now occupies its original upper-left corner on the hero’s purple deployment card. The web layout follows the `hero_slot_with_pet` coordinates and uses its 80 × 106 hero face and 35 × 37 pet frame. The level number uses CCBackBeat Light at the source size ratio of 15 to 80. An untouched hero has a clear lower edge during preparation. A deployed or injured recalled hero displays its remaining health. Pet art, levels and assignments come from the army that entered the battle.

The pinned client has separate 30-frame purple badge sequences for the deployment card at 24 fps and the Army slot at 60 fps. Reduced motion displays the first frame. Older recordings retain their recorded levels. The new badge appears in a replay when the original hero setup records a potion increase. [Official potion rules](https://support.supercell.com/clash-of-clans/en/articles/magic-items-and-the-trader-2.html) · [Supercell’s attack-confirmation note](https://supercell.com/en/games/clashofclans/blog/news/the-spring-update-is-here-2/) · [Client confirmation](../reference/hud/magic-inventory.json) · [Battle rules and replay checks](../tests/scouting-hero-potion.test.ts) · [Touch and keyboard checks](../tests/browser/scouting-hero-potion.spec.ts)

[Watch the scouting boost through Battle Log playback](screenshots/scouting-hero-potion.mp4)

#### Tactical Overview before the first deployment

Supercell demonstrates two labeled Air Sweepers and describes selecting all buildings of the same type before the first troop, spell or hero. The Clash Ninja frame shows the whole field with four labeled Air Defenses, overlapping white rims and the deployment prompt above the tray. Its northeastern ten-tile rim has a horizontal diameter of about 433 pixels and a vertical diameter of about 325 pixels on the 1500 × 937 image. This gives the same 4:3 ellipse as the web field projection. The regular attack rim uses the client’s white range strip. Samples along 125 unobstructed rays on the eastern grass fitted a fade width of 9.6% of the radius and a peak-opacity multiplier of 0.79. The published image shows a different layout and zoom from the web opponent below. [Supercell’s release notes](https://supercell.com/en/games/clashofclans/blog/release-notes/june-update-full-patch-notes/) · [Official demonstration](https://www.youtube.com/watch?v=TJIn7qDUMA0) · [Published scouting frame](https://www.clash.ninja/images/content/when-is-the-next-update-2024-06-tactical-overview.jpg)

To repeat the measurement, use (973.5, 196) as the center of the northeastern ellipse in the published JPEG. Sample the blue channel across the eastern rim, estimating the grass color from 4–10 pixels outside and 24–35 pixels inside. The bright “Air Defense” lettering spans about 70 pixels across the 433-pixel reference ring. On the packaged 1200 × 675 field it spans about 78 pixels across a 494-pixel ring, or approximately 15.8% of the diameter versus 16.2% in the reference. A capture of the same building level at the same zoom would resolve the remaining difference in type size and roof clearance.

![Four Air Defense ranges in the original game and on the web, with the previous single selection and current Mortar blind spots](screenshots/tactical-overview.webp)

The packaged walkthrough starts on the scouted village, switches among seven building types and ends with one Archer deployed. [Watch the scouting walkthrough](screenshots/tactical-overview.mp4)

| Action | Observed on the local regular opponent | Outstanding original-device comparison |
| --- | --- | --- |
| Tap one Air Defense with an Archer armed | Four ten-tile ranges, four names and four green levels. The tray keeps all ten Archers. The deployment prompt remains above the tray. | Record the first highlight frame, fade and release at the same zoom. |
| Switch to Mortar, X-Bow or Archer Tower | Four Mortars each show the four-tile blind spot and eleven-tile outer range. The two X-Bows report their own configuration. All six Archer Towers can be inspected together. | Compare the exact inner-rim color, mode icon or wording, and tower illumination at two zoom levels. Capture the corresponding directional Sweeper sector. |
| Tap a storage, collector or Castle | Each of the four Gold Storages shows 60,000 gold. The 300,000-gold pool also assigns one share to the Town Hall. The empty collectors show their level. This Castle shows zero defending housing. | Match a populated Castle, a storage with loot and an empty producer against frames showing their original icons, number formatting and baselines. |
| Change the camera or use the map cursor | Names and levels follow the field. Keyboard Enter selects the same group as a touch. The battle HUD announces the inspected target and the number of matches. | Compare the label offset above each building tier with the original at the closest and farthest camera positions. |
| Skip or deploy | A paid Next clears the former village’s highlights. The first accepted troop, hero or spell closes inspection. The first legal Archer placement takes the tray from ten to nine. | Record the last scouting frame and first combat frame on the same original village. |

The model also covers mixed single- and multi-target Infernos, the four-tile repair reach of an armed Builder’s Hut, Spell Tower configurations, Town Hall weapon levels and defending Castle housing. The June 2024 feature grouped Hero Altars. Verify how the pinned client selects their replacement Hero Banners and where each banner stands on the field. The published footage establishes the selection behavior. Device verification remains open for these individual HUD treatments and for the other battle modes. [Battle and loot checks](../tests/tactical-overview.test.ts) · [Touch, camera and keyboard checks](../tests/browser/tactical-overview.spec.ts)

#### Battle Info and Ranked Battle Info

The blue button on each card opens its own illustrated guide. The regular guide has Overview, Shield and Revenge. The ranked guide has Overview, Sign-up, Battle and Results. The 968 × 580 window, selected and deselected tabs, seven illustrations and placement of all 24 paragraphs come from the pinned client. On a landscape screen the guide scales as one piece. On a portrait phone its rows stack and scroll. Touch and keyboard users can change pages and close back to the button that opened the guide.

The guide describes the original game’s rules, including incoming defenses and weekly tournaments. The web build supports local regular attacks. Online defense and tournament entry still need implementation. The Ranked Overview Guide opens Supercell’s written explanation. The original destination and any in-game video playback still need a same-build comparison. [Supercell’s guide](https://support.supercell.com/clash-of-clans/en/articles/battle-vs-ranked-battle-whats-the-difference.html)

![The three regular Battle Info pages and four Ranked Battle Info pages from the web build, with the portrait Results view](screenshots/regular-battle-info.webp)

### Army overview, editing and the trip into battle

The pinned 18.400.21 client contains both a five-tab iPhone training screen and the newer `training_screen_2025`. The newer shell names three tabs, a separate edit header, Back and Close. Its first tab has a dynamic Army title and a Save control. The other two tabs use the English labels “Saved Recipes” and “Cookbook.” The matching Army content places Heroes on the left, Troops across the upper right, Spells and Siege Machines below, and the battle control at the lower right. The authored troop plate measures 64 × 66 scene units. The web overview uses these regions and the original artwork for the frame, tabs, regions, roster cards and controls. The nine-slice guides preserve the authored corners as the controls resize. [Pinned screen geometry](../reference/hud/screen-layouts.jsonl) · [Artwork importer](../scripts/import-native-army-screen.py) · [Layout](../src/ui/army-screen.css)

![Earlier editor comparison and the first web Army overview](screenshots/army-screen-layout.webp)

| Playable checkpoint | Implemented web behavior | Remaining original-device check |
| --- | --- | --- |
| Enter from Home | The returning player’s Train control and expanded Home roster open My Army. The guided first training step still opens the editor directly. In the editor, Back returns to My Army. Close returns to the launcher. | Record what the original Train control opens on a fresh village and a returning village. Establish the first highlighted tab, view dimensions, and whether the default or wide layout changes at each aspect ratio. |
| Inspect and change the army | The overview shows the four-column hero lineup, equipped gear and pets, troop quantities at the top left, levels at the bottom left, capacities and facility unlock hints. Tap a roster to open its two-row picker. Add or remove a unit while the overview stays visible. Catalog opens search, research and bulk controls. | Compare held-input repeat rate, drag cancellation, empty and full card faces, the location of the editing controls and when the separate Save control appears. Check the lock messages at Town Hall 2 and the populated hero, spell, siege and Castle regions at later Town Halls. |
| Save and equip | The Save icon opens Saved Recipes and focuses the first available Save button. Choosing a slot writes the current composition. Both books retain the three-tab navigation. Boost Army and Boost Heroes open the corresponding owned potion for review. Spending it updates the timer and effective levels. | Compare slot count, active tab art, recipe cell dimensions, save and equip feedback, confirmation behavior and Back/Close destinations. Record live Clan Castle donations separately. |
| Attack and return | The standard My Army button reads “Battle.” It disables when the roster is empty and opens Multiplayer from the Home army. Find a Match returns to the editable army. Attack! confirms the search. From campaign preparation the selected opponent is retained. | Record the original Attack destination for each entry, then compare the prepared and deployed counts, including spells and heroes, through scouting, deployment, surrender and return. |

The separate 844 × 390 detailed editor gives the catalog 267 px of vertical space, previously 143 px. The 390 × 844 portrait adaptation gives it 502 px, previously 257 px. On all three phone sizes, the touch test starts with 12 Barbarians, adds one, removes one, enters Payback with 12 and deploys one on a legal battlefield tile. The tray drops to 11. Matching the native screen requires a capture of the same army and the same safe area. [Army interaction regression](../tests/browser/army-screen.spec.ts)

#### Editing troops, spells and siege machines

Tapping a roster opens a picker beside it. The point on its frame follows the selected roster. The other army sections remain visible. Its count uses troop housing, spell housing or siege slots. Tapping a portrait adds one, holding repeats, and the red minus removes one. The trash button clears only the open section. Scrolling horizontally reveals more units. Opening unit information and returning restores the picker, the scroll position and the selected control. The separate Catalog button is a web shortcut to the detailed editor.

![Earlier and updated web troop editing at the same viewport and village](screenshots/army-picker-comparison.webp)

| Viewport in CSS pixels | Complete troop cards before | Complete troop cards now |
| --- | --- | --- |
| 903 × 498 landscape | 3 | 16 |
| 568 × 320 landscape | 2 | 16 |
| 390 × 844 portrait | 1 | 10 |

At 903 × 498, the white frame measures 624.6 × 206.1 CSS pixels and the first blue card measures 75.9 × 78.2. The source face measures 922.45 × 304.34 scene units and the card 112 × 115.5. Scaling both by the frame width predicts 206.1 px for its height and 75.8 × 78.2 for the card. Counting the tail as part of the frame previously made the popup 10 px too tall. The landscape layout now reads the face ratio and inner scroll-area insets from the client artwork. These checks establish relative geometry. A matching original-device capture is still required for absolute size and placement.

Counts include cards completely inside the horizontal scroll region on first open. The 18.400.21 export `edit_army_content_2024` defines an 896 × 243 scroll region, capacity, trash, stone inset and pointing frame. The `train_item_2025` unit plate measures 112 × 116 scene units. These dimensions support two rows. Supercell’s June 2025 notes also describe scrolling troop icons in the Army editor. The comparison shows two web builds. A target-device recording is still needed to measure panel placement, first unit and ordering, labels, opening animation, how long a hold takes to repeat, and the result of tapping outside. Record those interactions separately for troops, spells and siege machines. [Pinned screen geometry](../reference/hud/screen-layouts.jsonl) · [Supercell’s June update](https://supercell.com/en/games/clashofclans/blog/release-notes/welcome-to-lets-get-crafty-update/) · [Picker interaction tests](../tests/browser/army-picker.spec.ts)

#### Saved Recipes and Cookbook

A returning village with one saved army and two empty slots now shows all three at 903 × 498. Before this change only the occupied row fit in full. The pinned scene gives an occupied slot a 1,238 × 238 boundary and an empty slot a 1,238 × 148 boundary. The same ratios scale down to compact landscape. Portrait gives each strip room to scroll and keeps the action buttons visible.

![Earlier and updated Saved Recipes screens on the same Town Hall 17 village](screenshots/saved-recipes-comparison.webp)

| Packaged web viewport | Filled slot | Empty slot | Cookbook row |
| --- | --- | --- | --- |
| 903 × 498 landscape | 834 × 160.3 px | 834 × 99.7 px | 834 × 160.3 px |
| 568 × 320 landscape | 524.7 × 100.9 px | 524.7 × 62.7 px | 524.7 × 100.9 px |
| 390 × 844 portrait | 364 × 170 px | 364 × 104 px | 364 × 170 px |

A published June 2025 preview shows two full Cookbook recipes and the beginning of a third. The updated web build reaches the same density at both landscape sizes. The pinned community row provides the header, troop strip, hero and equipment strip, requested Clan Castle strip and right-hand controls. Its Event artwork applies to the 37 bundled records. The earlier preview uses different armies and header art. The published 720 × 384 crop gives neither the device nor the client version. [June 2025 preview](https://bases-coc.com/sneak-peek-1-of-the-june-update-2025/) · [Published image](https://bases-coc.com/wp-content/uploads/2025/06/New-Cookbook-featured.webp) · [Pinned recipe layouts](../reference/hud/screen-layouts.jsonl)

![June 2025 Cookbook preview and updated Town Hall 17 web Cookbook showing the first rows](screenshots/cookbook-comparison.webp)

| Player action | Verified on the web build | What to compare with the original |
| --- | --- | --- |
| Open a slot | Create New opens an empty draft. The Save icon on My Army opens the slot picker with Save Army. A filled slot shows its troop counts, hero portraits, equipment and assigned pets. | Capture those two entry points on the same village. Measure the absolute sheet position, first and last rows, slot count at that progression and how the list handles a horizontal swipe inside a row. |
| Edit a saved recipe | Troop, spell, siege, hero, pet and equipment edits use a separate draft. Save keeps the new composition, Cancel discards it and Use applies it to the active army. Rename, hold-and-drag reorder, delete confirmation and Undo have input coverage. Saved recipes survive a reload. A recorded two-Barbarian recipe arrives in Payback with two available and drops to one after the first deployment. | Compare two distinct hero lineups on the pinned phone. Earlier recipes without a hero selection keep the village’s equipped heroes. Removing the final hero from an explicitly edited lineup records an empty roster. Measure the native hold threshold and how Back, Save and deletion return to the list. |
| Choose a Cookbook army | Use checks capacity and unlocks. When a substitution is needed it opens a confirmation. Cancel restores the recipe and list position. Save preserves the requested troops and spells for the Clan Castle with the recipe. When all slots are full, the player picks the slot to replace and can undo the replacement. | At Town Hall 10 compare the same recipe, its unavailable state, actual substitution priority, confirmation, and first deployment after Use. At Town Halls 3 and 4 capture the lock and unlock. Starter compositions for Town Halls 4–9 and the live event calendar still need a source. |

[Recorded Home → Cookbook → create and equip a recipe → deploy in Payback](screenshots/saved-recipes-gameplay.mp4) · [Saved Recipes input tests](../tests/browser/saved-recipes.spec.ts) · [Cookbook input tests](../tests/browser/army-recipes.spec.ts) · [Catalog and source limits](ARMY-RECIPES.md) · [Supercell’s unlock conditions](https://supercell.com/en/games/clashofclans/blog/release-notes/welcome-to-lets-get-crafty-update/)

#### Editing recipe heroes, pets and equipment

The Army editor uses `hero_edit_bubble_pets` and `hero_edit_bubble_no_pets`. Their frame labels switch among the hero, pet and two equipment slots. The English headings are “Select Hero,” “Select Pet” and “Select Equipment.” A village without a Pet House gets the hero and two equipment controls. The sheet still reserves the same popup width. The original level badges, pencil, selected-slot backing, scrolling well, arrows and card positions determine the landscape layout. [Client scene records](../reference/hud/screen-layouts.jsonl) · [Measured geometry and artwork](../scripts/import-native-army-screen.py)

![Two packaged web captures showing hero selectors with and without a Pet House](screenshots/recipe-hero-selectors.webp)

| Landscape measurement | Original scene units | Web at 903 × 498 | Web at 568 × 320 |
| --- | --- | --- | --- |
| Popup face | 388.34 × 258.72 | 263.1 × 175.3 px | 165.5 × 110.3 px |
| Scrollable choice row | 369 × 102 | 250.0 × 69.1 px | 157.3 × 43.5 px |

A player can add, replace, swap or remove a hero. Moving an assigned pet gives it to one hero in the draft. Selecting equipment already in the other slot swaps the two items. Save stores this lineup. Use equips it, including a partial or empty hero lineup or a hero with no equipment. Cancel discards the draft. The packaged Payback recording swaps the Archer Queen into the first slot, equips L.A.S.S.I, moves Invisibility Vial into the first equipment slot, and removes two other heroes. The raid opens with the Queen and King. The Queen deploys and activates her ability. The three-star result lists her as the only hero deployed. [Watch the recorded raid](screenshots/recipe-hero-payback.mp4) · [Touch, keyboard and battle tests](../tests/browser/recipe-heroes.spec.ts) · [Loadout persistence and sharing](../tests/recipe-heroes.test.ts)

Use a matched 18.400.21 recording to check the popup’s absolute position, first accepted touch, scroll distance per arrow press, dismissal, and response for a hero or pet upgrading. The web moves the remaining equipment into the first slot when the first item is removed. Check this ordering on the same device. For battle, compare the Queen and her pet at the same deployment tile, followed by equipment activation, target change and the first hit. Portrait uses a wider selector and gives pet and equipment separate touch areas.

#### Inspecting a hero, pet or equipment choice

Each card in the original selector has a 90 × 104 scene-unit registration area. Its named `info_button` contains the same blue glyph used in Army troop selection. It measures about 21.4 × 21.9 units on the hero and pet cards. The equipment card places it 1.8 units farther left. On the web, the glyph and the larger portrait are separate buttons. Inspecting a locked choice leaves the draft and active army intact. The Remove control has no Info button. [Measured card regions](../src/ui/army-faces.css) · [Pinned client layouts](../reference/hud/screen-layouts.jsonl)

At 903 × 498 the packaged landscape window measures 729.5 × 469.0 CSS pixels. The Queen’s stage measures 296.1 × 361.3 and the information pane 358.3 × 364.3. At 568 × 320 the window measures 468.7 × 301.4. Portrait stacks the illustration above the information pane.

![Four stages of inspecting a saved Army recipe on the web build](screenshots/recipe-choice-info.webp)

| What appears on screen | Evidence used in this build | Still to compare on an original phone |
| --- | --- | --- |
| Hero | The 955 × 614 Info scene defines the landscape portrait stage, model bounds and information pane. Each of the six Classic skins supplies its own Info field of view and camera altitude. The web plays the skin’s idle or menu animation in the client’s painted Hero Hall and shows stats with the draft’s equipment applied. | Compare the first visible pose, lighting, backdrop behind the dialog and first displayed stats for the same hero, level and equipment. |
| Pet | All 12 companions use the large illustration named by their own `pets.csv` row. The sword tab shows that pet’s hitpoints, attack or healing rate, attack range and movement speed. A locked pet shows its Pet House requirement and level-one preview. | Check the original locked page, stat order, illustration alignment and any action available there. |
| Equipment | All 42 playable items have the English description linked by `character_items.csv`. The web resolves level-dependent numbers in the Electro Fangs and Monolith Arrow descriptions. The Common and Epic badges use their respective `gear_rarity` frames. | Capture the original equipment preview, including any demonstration animation, the first page and the available actions for an owned and an unowned item. |

Use the sword and text buttons or swipe the information pane. On a keyboard the arrow keys change pages when those buttons have focus. Close or Escape returns to the Info button at the previous scroll offset. Browser tests exercise all three kinds of choice in a modified draft, then cancel and compare the saved army with its original state. The authored dimensions and artwork are reproducible from 18.400.21. The selection of the detail template and the exact navigation, animation and audio still need a same-state device recording. [English descriptions](../reference/hud/army-choice-descriptions.json) · [Camera renderer](../scripts/native3d/bake_army_portraits.py) · [Browser input tests](../tests/browser/recipe-heroes.spec.ts)

#### Hero motion on My Army, in a recipe draft and in Info

The six Classic skins use two cameras and six animation clips. The Army card and its draft editor use the Army camera. Opening a hero’s Info view uses that skin’s Info camera. Both views sample every source pose in the repeating range at 30 frames per second. The start and end times below use the client clip, with duplicate terminal poses removed where the file closes on the starting pose. The browser assets use whole milliseconds, distributed across frames to preserve the total duration. [Skin, clip and timing records](../reference/hud/hero-portrait-motion.json) · [Renderer and verification](../scripts/native3d/bake_army_portraits.py)

| Classic hero | Source pose | Repeating frames | Duration |
| --- | --- | ---: | ---: |
| Barbarian King | Idle | 48 | 1.600 s |
| Archer Queen | Idle | 58 | 1.933 s |
| Grand Warden | Idle | 38 | 1.267 s |
| Royal Champion | Idle | 38 | 1.267 s |
| Minion Prince | Menu | 28 | 0.933 s |
| Dragon Duke | Menu | 50 | 1.667 s |

The Duke’s source file begins with a 149-frame entrance. The Army card starts in the repeating pose so the player can identify him immediately. Info plays the 4.967-second entrance once, then repeats the remaining 50 frames. Changing between Stats and Details keeps the running portrait. Closing Info removes its pending transition. The Army-versus-Info entrance policy is a web presentation choice to compare against the pinned device.

![Archer Queen and Dragon Duke at four points in the Info animation](screenshots/hero-portrait-motion.webp)

The filmstrip samples the shipped images. The recording follows the actual My Army → Saved Recipes → hero Info path. Reduced motion keeps the original still, including when the device preference changes with the screen open. A failed animated image falls back to the still, so the portrait remains usable for selection. The export checks every frame against the renderer’s pixel tolerance and preserves the alpha mask during encoding. [Production recording](screenshots/hero-portrait-motion.mp4) · [Browser regression tests](../tests/browser/recipe-heroes.spec.ts)

For an original-phone comparison, record the Queen and Duke at the same village state. Align the first visible frame, the end of the Duke’s entrance and two complete cycles. Compare the skin lighting, any particles, whether changing pages restarts the pose and how a cold load affects the first accepted tap. The clip timing is verified from source. Equivalence of the final composited frames and frame delivery on a phone remains open.

Supercell’s February 2026 release notes identify three more screens changed for the sixth hero. With a Town Hall 15 or higher village, open the Hero Hall and select the Duke, find his equipment in the Blacksmith, then inspect his entry on the player Profile. Capture the initial scroll position, the gesture that reveals him and where Back returns on each screen. These checks use the same six-hero roster as My Army. [February update notes](https://supercell.com/en/games/clashofclans/blog/release-notes/the-february-update-has-escaped/)

#### Returning player’s My Army at 903 × 498

A published English screenshot shows all three tabs, the boost controls, four tall hero cards and a Battle button. A second independently published frame shows the same arrangement with a different army. Neither image identifies the exact client build. The measurements below use the first image and a web Town Hall 17 village with four equipped Classic heroes. [Published frame](https://www.ldshop.gg/blog/clash-of-clans/clan-rush-guide.html) · [Second frame](https://shop.tapin.gg/cdn/shop/files/TSUgWGykvI.png?v=1768669664) · [Coordinates and image hashes](../reference/hud/army-overview-frame.json)

![Published My Army screen beside the updated web overview, with the earlier web layout below](screenshots/army-overview-comparison.webp)

A packaged-build recording follows the returning player from Home into My Army, opens the Archer Queen’s assigned Unicorn, returns to her card, adds a Barbarian in the troop picker, and enters Payback with 13. Deploying one reduces the tray to 12. [Watch the walkthrough](screenshots/classic-army-to-battle.mp4)

| Region | Published width × height, approximately | Earlier web | Updated web |
| --- | --- | --- | --- |
| Brown sheet | 846 × 445 | 895 × 492 | 844 × 444 |
| Hero roster | 344 × 323 | 306 × 346 | 344 × 323 |
| First hero card | 82 × 322 | 64 × 66 | 84 × 323 |
| Troop roster | 468 × 76 | 528 × 98 | 468 × 76 |
| Clan Castle roster | 294 × 82 | 528 × 98 | 294 × 83 |
| Battle control | 163 × 39 | 181 × 40 | 165 × 40 |

The web sheet is centered. Its left edge sits about 8 px farther right than the published sheet. The relative upper-left corners of the hero, troop and spell rosters fall within roughly 1 px of the measured reference positions. Those bounds measure layout only. The reference player uses different troops, skills and cosmetic skins. The web portraits render the six original default-skin models with their individual Army camera positions, rotations, field-of-view and altitude adjustments. Each portrait holds one pose. The small-card export places the assigned pet directly above the two equipment icons at the hero’s feet. The web uses the client’s twelve pet illustrations, purple hero face and common or epic item plates. [Portrait renderer](../scripts/native3d/bake_army_portraits.py)

| Remaining check | Playable comparison and acceptance |
| --- | --- |
| Default My Army entry | Use the same 18.400.21 save on a landscape phone. Record the Train press, first painted tab, panel edges and corresponding Home return. Match the sequence and measure the origin against the phone’s safe area. |
| Army editing | Capture a populated and an empty roster. Tap Troops, Spells and Siege separately. Compare the card rows, selected item, add/remove/hold behavior, scroll position after Back and the clear controls. |
| Heroes and Castle | Equip the same four skins, pets and gear. Compare the idle pose cycle, background, lighting, level badges, empty slots and the appearance of received reinforcements. Supercell documents tapping an individual hero and choosing the clothes hanger to change skins. Each web portrait opens that hero’s section. Tapping an equipped item opens its Blacksmith detail and tapping the pet opens that companion in the Pet House. The clothes hanger and the exact native selection menu remain open. Compare the Request and Add flows with an eligible Castle. [Supercell release notes](https://supercell.com/en/games/clashofclans/blog/release-notes/welcome-to-lets-get-crafty-update/) |
| Boosts, saving and Battle | Record an available and unavailable potion, one save to an empty slot, an overwrite and a battle entry. Compare pressed states, labels, confirmations, sounds and the destination after each action. The web currently reviews potions in Magic Items and routes the standard Battle button to Multiplayer, then through Find a Match and army review before scouting. |

### Home controls after the layout change

The pinned artwork gives each control a measurable footprint, including its transparent border. The table compares the center of that footprint with a full, uncropped screenshot from Supercell. Both use a 956 × 440 coordinate system with the origin at the upper left. The original image is 2868 × 1320. The web screenshot uses the Town Hall 2 quick start. Scenery, population, currencies, notifications and army state differ. [Supercell’s original image](https://clashofclans.inbox.supercell.com/lqe2co20rkhw/4MmuEwacattLD2Qhq1BVSm/445de862a05273c933fa49d5a6d4501c/old_hud_coc.PNG) · [Raw measurements and image hashes](../reference/hud/classic-home-frame.json)

| Control or layer | Original center | Earlier web | Updated web |
| --- | --- | --- | --- |
| Attack | (98.8, 384.7) | (56.4, 385.1) | (98.4, 384.0) |
| Shop | (858.3, 384.8) | (900.4, 385.1) | (858.2, 384.0) |
| Settings | (874.5, 326.8) | (920.4, 309.1) button center | (874.3, 326.1) |
| Edit | (874.5, 284.7) | — | (874.3, 284.0) |
| Train | (82.5, 327.0) | — | (82.1, 326.1) |
| Battle Log | (82.3, 104.0) | — | (82.0, 104.0) |
| Builder counter | (475.5, 21.7) | (478.0, 28.8) | (475.7, 21.8) |
| Chief level badge | (82.7, 23.7) | Five-point substitute | (82.2, 23.8) |
| XP bar | (149.3, 21.8) | Browser-drawn track | (148.8, 21.8) |

![Official Classic Home with the same regions in the earlier and updated web builds](screenshots/classic-home-controls-measured.webp)

**Lettering.** Once the plates lined up, the earlier font scale still left the words visibly small. At 956 × 440, the light pixels of “Attack!” occupy 45 × 8 px in the original and 44 × 8 px in the updated build. “Shop” occupies 28 × 10 px in both. On the second phone frame, the measured text widths differ by one pixel for each label. The ink measurement excludes the outline and shadow. Both original Shop buttons have the gold Special plate. The pinned Home timeline contains three distinct faces. Normal is silver, Special is gold and special2 uses purple rays. Its purple counter is the shop_new_offers layer. The separate shop_new_items layer is red. The original phones show 3 and 18 offers respectively. The web Shop currently has building, decoration, treasure and shield sections and uses the Normal plate. Reproduce a real offer lifecycle before switching the face or displaying an offer count. Capture opening the offer, returning Home, its expiry and the no-offers state.

![Two photographed gold Shop buttons beside the three separate frames from the pinned client](screenshots/home-shop-button-states.webp)

**Second phone frame.** A player shared a full 2556 × 1179 Town Hall 16 screenshot in March 2025. At 852 × 393, the observed Attack center is (91.2, 341.0) and Shop is (761.5, 341.0). The updated web centers are (90.7, 341.4) and (761.8, 341.4). Settings, Edit, Train, the builder counter and the Chief badge are visible for additional checks. The Chief name and XP track are obscured in that image. Its side activities and army icons also reflect an earlier game state. [Player’s screenshot and date](https://www.reddit.com/r/ClashOfClans/comments/1jbe7mp/officially_a_maxed_th16/) · [Original image](https://i.redd.it/zsrp5mkqypoe1.jpeg)

**How the fit works.** Fit masked source-art crops to each full-resolution image, excluding changing counts, labels and badges. Convert source pixels to screen coordinates by dividing by three. The corner controls fit a scale of one source unit per 1/768 of the viewport height. The two landscape frames imply side insets of roughly 56 and 53 CSS pixels respectively and a bottom inset near 14–15 px. The web estimates these margins on wide screens when the browser reports zero insets. A larger physical inset takes precedence on each edge. On shorter phones the small control faces keep expanded touch areas. The shared space between Edit and Settings is divided at the midpoint. [Original corner transforms](../reference/hud/screen-layouts.jsonl) · [Web placement](../src/ui/home-controls.css) · [Frame and input regression](../tests/browser/native-hud.spec.ts) · [Safe-area regression](../tests/browser/safe-area.spec.ts)

**Still open on Home.** Check enrolled and Legend league badges, notification and shield states, XP fill and name baselines, overflow, pressed frames, unlock timing and entry animation on the pinned client. Record the arrival, spread and disappearance of the collection particles. The bulk Collect and roster shortcuts are available in Settings. Use a matched village and fixed ground landmarks for camera and scenery comparisons. The measured centers cover stable controls; the remaining pixels and interactions still require evidence.

### Selected resource buildings

Supercell’s support image shows a level 16 Gold Mine with three blue Supercharge bolts. The command order, both gem prices, the one-day duration and the relative spacing are directly visible. The 800 × 837 image crops the game screen. It cannot establish an absolute command position on a phone. [Original image](https://ingame.support.supercell.com/images/CC_Supercharge_MapView.png?v=1725004456) · [Measurement record](../reference/hud/selected-producer.json)

| Visible state | Original observation | Web check |
| --- | --- | --- |
| Selection | Name and level above the roof, green arrows at four edges | All three working producers retain the field label after native art loads. Panning carries the arrows and label with the building. The commands stay on screen. |
| Four-command row | Info, Boost, Boost All, Collect. Centers at x = 178.5, 330, 481 and 632 in the crop | Seven level 16 mines at Town Hall 14 expose the same four actions. A level 16 mine at Town Hall 16 also offers Upgrade. |
| Plate spacing | About 1.12 plate widths from one center to the next | At 852 × 393 the web centers are 79.53 CSS px apart and the plates are 71.53 px wide, a ratio of 1.11. |
| Single and bulk boosts | 11 and 77 gems, both for 1d | The quote sums each eligible mine’s level price. Only confirmed purchases spend gems. An active boost covers the specified interval even across a reload. |
| Supercharge indicator | Three blue bolts below each title | The pinned version grants charges at level 17. The three-charge comparison uses a fully charged level 17 mine. A partially charged mine shows filled and empty bolts. |

The client has two sets of command faces. Normalizing both to the same plate width and comparing their emblems with the support image favored the standard exports for all four commands. The shared plate atlas stores premultiplied colors. Correcting it before resampling restores its light upper panel and its translucent lower panel. The confirmation frame, button, close artwork, prices, duration and English strings come from the pinned client. [Command artwork and source values](../reference/hud/producer-commands.json)

![Supercell’s selected Gold Mine compared with the web commands, earlier card and gem purchase screen](screenshots/selected-resource-buildings.webp)

**Still to match on this route.** Record the target client’s ordinary producer Info, upgrade review, upgrading field controls, Finish, paid boost countdown and Supercharge field effect against the current web screens. Record one steady camera position before, during and after the taps. The published crop has a different camera, village and level cap. It establishes the visible command row and field labels. It cannot establish full-screen pixel identity or the timing of these transitions.

### Supercharging a producer

Supercell’s second capture shows the confirmation reached from a maxed Dark Elixir Drill. The grass preview fills the left column. The right column holds the current stats and their changes, two page controls, the blue Supercharge explanation, a green Confirm button and the upgrade time. Closing the review returns to the selected Drill. [Original review](https://ingame.support.supercell.com/images/CC_Supercharge_InfoScreen.png?v=1725004615)

The packaged game uses the current village’s building portrait, the client’s stat icons and changed-stat background, and its authored explanation, price and time panels. The grass repeats a clean 133 × 100 sample from above the Drill in Supercell’s image. The first Drill charge costs **5,100,000 elixir** and takes **3 days** in both sources. The older screenshot adds 400 capacity. The pinned client adds 207 capacity and 9 dark elixir per hour. The preview and purchase follow those pinned values. [Client review exports](../reference/hud/producer-supercharge.json) · [Reference capture and recorded differences](../reference/hud/selected-producer.json)

Reviewing stats, switching pages, reading help or closing the window preserves the balance. Confirm starts one builder job. A missing-resource offer returns to the same review when declined and rechecks eligibility before charging gems. A busy builder leaves Confirm disabled. Portrait stacks the preview above the stat panel so all actions remain reachable.

![Original Supercharge review and the packaged Dark Elixir Drill review with their respective values](screenshots/producer-supercharge-review.webp)

The official comparison is a still image. The exact preview animation, transition timing, help presentation and position on the full phone viewport remain open.

### Producer Info, regular upgrades and Finish Now

The pinned client names the ordinary building window `info_screen_new`. Its normal, upgrading and upgrade-review titles come from separate English strings. The stat background has three authored states. A normal upgrade uses the green changed state and Supercharge uses the blue state. The Gold Mine, Elixir Collector and Dark Elixir Drill each have their own rate icon, capacity icon and building description. [Source faces and English text](../reference/hud/producer-info.json) · [Building window measurements](../reference/hud/cannon-info.json)

| Playable step | What to compare | Current web behavior |
| --- | --- | --- |
| Select a producer and open Info | Current level in yellow, level bar, field preview, three stat tiles and footer | The current level supplies the artwork, hitpoints, hourly production and storage capacity. The Details page shows the original description and compares the next level when one exists. |
| Tap Upgrade | Next-level artwork and title, changed stat tiles, spend currency, Hammer and timer | A level 5 Gold Mine shows 500 + 50 hitpoints, 1,000 + 300 per hour and 10,000 + 10,000 capacity. The quote for level 6 is 7,000 elixir and 15 minutes. A gold-funded Collector uses the gold icon. An active boost adds its cancellation warning. |
| Back out of a review | Selected building, active page and keyboard focus | Opening Upgrade from Details and canceling restores Details and its Upgrade button. Opening from the village returns to the selected building. Canceling a gem offer goes back to the pending review. |
| Use a Hammer or start a timed job | An inventory item or a payment, one level change and one builder | The Hammer asks for confirmation and completes one level instantly. A regular payment starts one saved job. Info then shows the destination level, remaining time and Finish Now. A Town Hall gate, a fully charged building and an eligible Supercharge each have a distinct footer. |
| Spend gems | Wording, price, close target and outcome | A resource shortfall and a producer finish prompt use the original gem confirmation artwork. Closing either keeps the wallet and job intact. Finish displays the live gem cost. A quote for an expired job cannot finish a replacement job. |

![Previous and current Gold Mine interfaces alongside the published building panel](screenshots/ordinary-producer-info.webp)

![Missing elixir and Finish Now prompts for the same level 5 Gold Mine](screenshots/producer-gem-prompts.webp)

In the recorded village, the empty elixir balance produced a 15-gem offer for 7,000 elixir. The 15-minute job then cost five gems to finish. Canceling each offer preserved the current wallet. Confirming both moved the balance from 125 to 110 to 105 gems and left the mine at level 6 after reload. The gem panel and its button occupy the same 446 × 271 source bitmap in both states.

At 960 × 540, the Gold Mine shell measures 791 × 512, the preview measures 350 × 425 and the stat panel measures 418 × 345. Across those three rectangles and the Hammer, Upgrade and time controls, the largest difference in rounded position or size from the published Cannon frame is one CSS pixel. Supercell’s Drill still establishes the checkerboard field in a producer review. The gameplay checks use web saves. Direct captures of the three ordinary producer pages from client 18.400.21 are still needed to establish preview motion, icon order, text baselines, panel transitions and whether Details returns exactly the same way on the original device. The portrait arrangement adapts the landscape composition to a narrow screen. [Published ordinary Info frame](https://www.sportskeeda.com/esports/cannon-clash-clans-modes-best-uses) · [Official Drill review](https://ingame.support.supercell.com/images/CC_Supercharge_InfoScreen.png?v=1725004615) · [Gem prompt source](../reference/hud/gem-dialog.json)

### Resource buildings during construction and upgrades

An original gameplay capture shows the selected level 5 Elixir Collector with four green move arrows, its name and level above the roof, a countdown over a green meter, and Cancel immediately left of Finish Now. The six published crops use different zooms. Some include enlarged elements for a classroom exercise. In the top-left crop, the two command centers sit approximately 85 image pixels apart on faces 74–75 pixels wide. At 568 × 320 the web checks this ratio within 0.02. The original file is 800 × 600, SHA-256 `251034546e454c1df6c83252a9dfb7af39fd75bf34d3c4515c8e5089fcf534cf`. [Published gameplay exercise](https://mrorr-isageek.com/modelling-in-clash-of-clans/) · [Original image](https://mrorr-isageek.com/wp-content/uploads/2014/09/Clash-of-Clans-Act-2.jpg)

The web uses the pinned client’s original Cancel, Finish Now, and Book faces, both confirmation windows and all 194 progress frames. The builder uses the original 18-frame hammer loop at 24 frames per second. Reduced motion holds a working pose. Supercell confirms the Okay step and a 50% refund in the upgrade currency even when gems originally bought the missing resources. The client globals disable cancellation of new construction. [Original command assets and strings](../reference/hud/resource-jobs.json) · [Pinned client globals](../reference/full-client/combat.json) · [Supercell’s refund explanation](https://sc-clashofclans.zendesk.com/hc/en-us/articles/49529088608539-Canceling-an-Upgrade)

![Original Elixir Collector crop, previous web selection, updated village and payment confirmations](screenshots/resource-building-jobs.webp)

| Start in the village | What the player can do | Acceptance check |
| --- | --- | --- |
| Level 5 Mine upgrading for 7,000 elixir | Tap Cancel, then Cancel or Okay | The first Cancel opens “Stop upgrade?”. Back or the orange Cancel keeps the mine selected, its time and its payment. Okay returns 3,500 elixir with enough storage space, leaves the mine at level 5 and frees the builder. Ordinary production resumes. |
| Active Supercharge | Tap Cancel and read the Supercharge warning | Okay preserves the current level and earned charges, returns half the paid Supercharge cost and releases the builder. An assigned Apprentice ends the shift. |
| Newly placed producer | Inspect the site, finish with gems, or use an owned Book | Construction has its own confirmation text. The field omits the cancellation command. Wait or Finish completes the placement once. |
| Book of Building or Book of Everything available | Tap the blue Finish Now face, decline, reopen and confirm | The price is one of the displayed books. The specific book takes precedence. The Book of Everything becomes available when it is the only eligible one. Finishing preserves gems. |
| Job changes while a prompt is open | Let a potion or helper advance the timer, finish naturally, or start another job | Timing changes preserve the original job’s review and live gem cost. A prompt for a completed or replaced job cannot spend gems, take a replacement Book or stop the new work. |
| Storage fills before confirmation | Open the cancellation warning at partial capacity and when already overfilled | The model credits only the available space and preserves a pre-existing surplus. The prompt shows how much fits. This rule has a player report. It still needs a matched recording of the original wallet. [Reported overflow behavior](https://www.reddit.com/r/ClashOfClans/comments/1ih1zc9) |

Production checks ran the field flow in Chromium and WebKit at 568 × 320, 852 × 393, 956 × 440 and 390 × 844. They declined and accepted a 3,500-elixir refund, spent one Book on an Elixir Collector, finished a new Drill with gems, and reloaded the village. At 852 × 393 both engines also opened Cancel and Book with the origin unavailable and decoded the six job images, two Book icons and five wallet images from cache.

The historical crop cannot establish the full-screen coordinates of the action row or the exact scale of the current client. Record the same producer on a phone at a fixed zoom, first idle and then upgrading. Measure the command centers, roof-to-meter gap, worker’s walk from the hut and position at impact, confirmation opening and dismissal time, and the first input accepted on return. Repeat with a Supercharge, a new placement and the blue Book button. The current worker starts in position beside the building.

The 2014 GDC presentation has a separate, full-screen opening Cannon frame on slide 23. It shows the adviser, 58 seconds remaining, a one-gem Finish Now button and Cancel. This dates a real difference between game versions. The pinned client gives the tutorial Cannon five seconds and disables cancellation of new building construction. For the returning-player Cannon comparison, retain the Town Hall level, whether the job is a placement or paid upgrade, and the original client version. [GDC 2014, slide 23](https://media.gdcvault.com/GDC2014/Presentations/Fortugno_Nick_Design_And_Monetization.pdf#page=23)


### Cannon Gear Up and storage upgrades

A full-screen original capture from December 2022 shows a selected level 12 Cannon during Gear Up. With a Book of Building and a Builder Potion available, the three field actions from left to right are gem Finish Now, Book Finish Now and Boost Builders. All three buttons, the command title, the Master Builder at work and the world timer are visible together. The screenshot measures one landscape state. The pinned client supplies the original Gear Up review, English wording, Book and Potion faces, and the Master Builder’s 26-frame hammer cycle at 24 frames per second. [Original gameplay image](https://i.redd.it/1tnnh6enzp4a1.jpg) · [Source post](https://www.reddit.com/r/ClashOfClans/comments/zfzew8/) · [Measured original centers and source digest](../reference/hud/cannon-gear-job.json) · [Client art and strings](../reference/hud/resource-jobs.json)

![Cannon Gear Up and storage upgrades in original gameplay and the web build](screenshots/cannon-storage-jobs.webp)

| Player action | What to check in the village |
| --- | --- |
| Select a level 12 Cannon and tap Gear Up | The review shows the Double Cannon, its shorter range, the Master Builder, time and gold price. Closing returns to the selected Cannon. Declining a gold shortfall returns to the price. Confirming starts one Gear Up with one builder. |
| Select the Cannon while Gear Up is running | With both items, the three field controls follow the captured order. The world label, green meter and Master Builder appear beside the active site. Inventory determines which blue faces appear. An ordinary paid Cannon level upgrade also offers cancellation and refunds half the paid gold. |
| Use a Builder Potion or Book | The potion review gives 10× builder speed for one hour. Confirm takes one potion. The Book finishes the Gear Up at the same Cannon level, draws the double-barrel turret, enables the geared weapon and releases the builder. A declined, expired or replaced job preserves its unspent items. |
| Open each storage building’s Info and Details | Compare the selected level’s portrait, hitpoints and capacity. Gold Storage and Dark Elixir Storage charge elixir for the next level. Elixir Storage charges gold. Check the next-level portrait and stat gains before paying. Back restores the previous page and control. |
| Upgrade, cancel or finish a storage | Starting an upgrade keeps the old storage capacity available for collection. Cancel preserves the level and returns half the paid amount up to the available space. Finishing the upgrade activates the new capacity once. Reopening the village preserves the result. [Gold Storage](https://clashofclans.fandom.com/wiki/Gold_Storage/Home_Village) · [Elixir Storage](https://clashofclans.fandom.com/wiki/Elixir_Storage/Home_Village) |

At 852 × 393, the scaled original button centers are (362.03, 321.07), (426.15, 321.07) and (490.28, 321.07). Chromium renders them at (361.69, 320.97), (426.00, 320.97) and (490.31, 320.97). WebKit renders them at (361.47, 320.97), (425.78, 320.97) and (490.09, 320.97). The largest center difference on either axis is 0.56 CSS px.

Both production browsers exercised Gear Up, Potion and Book use, storage Info, upgrade, refund and reload at 568 × 320, 852 × 393, 956 × 440 and 390 × 844. The level 5 Gold Storage cost 12,000 elixir for level 6 and returned 6,000 when canceled. At 852 × 393 an unopened Gear Up review also worked offline, including the turret sheet, gold icon, window, worker and potion.

The active Cannon image dates from 2022. Record Gear Up on 18.400.21 with matching zoom, time remaining, inventory and safe area to verify the complete screen. The web currently uses the Home Village builder budget and waives the Builder Base prerequisite. It starts the Master Builder at the site. The completed Cannon now switches between Normal and Burst using its field command. Measure his trip from the hut, the first hammer strike, popup motion, payment sound and first accepted tap on return. For storage, capture one matched level of each resource and compare the building’s fullness, portrait scale, stat bars and wallet transitions. Continue the same route on the Archer Tower and Mortar, then join it to Army, scouting, deployment, results and return. [Supercell’s original Gear Up description](https://supercell.com/en/games/clashofclans/blog/news/actual-welcome-to-the-builder-base/) · [Cannon controls](https://clashofclans.fandom.com/wiki/Cannon)

### Normal and Burst Cannon modes

The field command shows the current firing mode. Tap **Burst** to select Normal, or **Normal** to select Burst. The remake uses the two original English button faces at their native 205 × 205 resolution. The first selection can open offline. A purchased Gear Up stays installed in either mode, including for the one-Cannon limit and merge eligibility. [Original control descriptions](https://clashofclans.fandom.com/wiki/Cannon/Home_Village) · [Button images and source digests](../reference/hud/cannon-modes.json)

![Normal and Burst controls, field views, and the active Cannon Info reference](screenshots/cannon-modes.webp)

A 20-second production recording starts with the selected level 12 Cannon. It switches to Normal, opens Info, returns to Burst, opens Info again and confirms a paid upgrade. The motion and the side-by-side still can be reviewed separately. [Watch the mode switch](screenshots/cannon-mode-switch.mp4)

Chromium and WebKit completed the paid upgrade and Book finish at 852 × 393, 568 × 320, 390 × 844 and 956 × 440. Both engines opened Info for the first time with the origin unavailable and decoded all 23 checked images, including the disabled Hammer. The portrait payment accepts a direct tap. [Browser regression](../tests/browser/storage-cannon-jobs.spec.ts) · [Shipped image checks](../scripts/cannon-assets-check.mjs)

| At level 12 | Normal | Burst |
| --- | --- | --- |
| Home village | One barrel, nine-tile ring | Two barrels, seven-tile ring |
| Ground target inside seven tiles | One shot every 0.8 seconds | Four shots 0.192 seconds apart, then 1.6 seconds before the next volley |
| Ground target eight tiles away | Fires | Holds fire |
| Info and Details | Normal portrait, single shot, 85 damage per second | Double Cannon portrait, four visible projectiles per cycle, 170 damage per second and 92.48 per hit |
| Return to the village | Reload, edit undo/redo and saved layouts restore the mode | Older geared villages with no recorded choice open in Burst |

An original November 2024 capture shows **Upgrading Cannon to Level 13**. Its two-column stat area contains hitpoints, damage per second, damage per hit, shots per burst, range, damage type and targets. At the bottom are separate Book and gem Finish Now buttons and the remaining time. The remake highlights level gains and returns to the previous Info tab after a declined payment. Accepting the Book completes one upgrade, keeps the firing mode and returns to the completed Cannon’s Info. The source post reports incorrect displayed damage and burst counts. The web uses the pinned client weapon data. [Original upgrade Info capture](https://i.redd.it/a3nvaseq6w3e1.jpeg) · [Player report](https://www.reddit.com/r/ClashOfClans/comments/1h2tphl/) · [Pinned Cannon records](../reference/cannon/native.json)

When the photographed window is scaled to 791 × 512, its four stat rows begin at 78, 135, 193 and 250 pixels. The card columns start at 376 and 576 pixels, with faces approximately 195 × 53. The remake places all seven cards at those coordinates to the nearest pixel in the 852 × 393 landscape comparison. Both panels show a disabled Book, a 67-gem finish and 5h 32m remaining. The level meter shows level 12 in green and the pending level in white. [Recorded card measurements](../reference/hud/cannon-modes.json) · [Geometry and touch regression](../tests/browser/storage-cannon-jobs.spec.ts)

Client 18.400.21 deploys a Barbarian at tile (29, 29) after 0.5 seconds and another at (29, 26) after one second. From Cannon level 2, a third enters at (26, 29) after 1.5 seconds. The web uses those entries and the original 24 fps walk and attack frames. Reduced motion on the photographed upgrade shows the angled alternate barrel, purple health bar and three tombstones. The moving demonstration still needs the original target acquisition, impacts, defeats and reset timing. [Original demonstration rows](../reference/hud/cannon-demonstrations.json) · [Artwork and scene extraction](../scripts/import-native-village-ui.py)

The November capture is cropped to the window and comes from an earlier client. Its lower-right blue gear is visible. Record its result on tap, the original full-screen position, field command order, camera movement, sound and switch timing on 18.400.21. The Archer Tower comparison follows below. Repeat the Home, Info, practice and replay route for the geared Mortar.

| Next original-game comparison | First playable check |
| --- | --- |
| Level 10 geared Archer Tower | Switch Long Range to Fast Attack and back. At nine tiles only Long Range should fire. At seven tiles compare arrows every 0.5 seconds against every 0.25 seconds. Repeat with a flying target. Compare the field ring, platform height, archers, Info and replay after reload. [Archer Tower reference](../reference/official-wiki/defenses/archer-tower.md) |
| Level 8 geared Mortar | Switch Normal to Burst and back. Check the four-tile dead zone, eleven-tile outer edge, shell count, launch spacing and impact circles against stationary ground targets. Record a moving target as it crosses the dead zone and compare the shots in replay. [Mortar reference](../reference/official-wiki/defenses/mortar.md) |

### Archer Tower firing modes

Supercell’s level 11 demonstration shows a selected, lowered tower with its range ring. Info, Upgrade and Fast Attack appear in that order. The reticle button identifies the active mode. Both English faces are 205 × 205 pixels. The demonstration is an inset from June 2017. A full-screen recording on client 18.400.21 is still needed to measure the Home command positions and the first frame after a switch. [Original Supercell demonstration](https://supercell.com/en/games/clashofclans/blog/news/cheer-up-its-an-archer-tower-gear-up/) · [Source images and checksums](../reference/hud/archer-tower-modes.json)

![The original Archer Tower selection and the web field and Info screens for both weapons](screenshots/archer-tower-modes.webp)

The 17-second recording shows the smaller ring, the Fast Attack demonstration, the tap back to Long Range, its wider ring and the second demonstration on the same village. Chromium and WebKit also opened both modes with the origin offline. [Watch the mode switch and both demonstrations](screenshots/archer-tower-mode-switch.mp4)

| Player action | What to compare |
| --- | --- |
| Select a level 10 or higher Archer Tower | Review Gear Up, its lowered destination portrait, 3,000,000 gold and seven days. Dismiss, reopen and start the job. Check the Master Builder, Finish and Boost actions. The mode switch returns when the tower is ready. |
| Tap the reticle on a ready, geared tower | Long Range raises the platform and resident and reaches ten tiles. Fast Attack lowers both and reaches eight. The field ring and reticle change on the same selection. Close the game, reopen it and check the saved choice. Repeat on a saved village layout, undo and redo. |
| Inspect a level 11 tower in each mode | Check HP, DPS, range, damage type and targets. Details shows current and next levels and the attack interval. A Barbarian arrives at 0.5 seconds in both modes. Long Range places it and the 4.5-second Balloon on tile (31,31). Fast Attack places it and the 5.5-second Balloon on (29,29). The selected building is on (24,24). At levels 1–10 the normal weapon also uses (29,29). |
| Start practice using a level 10 tower | Hold one ground target and then one flying target seven tiles away. Compare 31.5 damage per arrow every 0.5 seconds in Long Range and every 0.25 seconds in Fast Attack. Move each target to nine tiles and check that only Long Range fires. Replay the attack and compare the firing pattern. |

The white range rim comes from the client’s 2 × 32 pixel range texture. Sampling the grass on the clear left arc of the official still gives a fade across roughly the outer tenth of the radius. Fast Attack and Long Range use the same profile at their respective map distances. Ordinary circular Home defenses share the treatment. Cones, traps and dead zones need separate comparisons. [Range texture and field measurements](../reference/hud/archer-tower-modes.json)

The web preview uses the client’s platforms, resident clips, projectile faces and deployment schedule. Its camera projection, level-one opponent assumption, impact positions and pause before repeating are reconstructions. Capture the original Info scene at normal speed to measure each. For the field, record the tower at the same zoom through both switches, then record a practice attack through the first hit on a Balloon. [Client weapon rows](../reference/archer-tower/native.json) · [Info scenarios](../reference/archer-tower/demonstrations.json) · [Fast Attack portraits](../reference/archer-tower/fast-portraits.json)

### Mortar field, dead zone and Burst

The historical level-three field crop puts the ring center at **(432, 324)**. Aligning the web outer radius to the original 414 pixels exposed two differences the level-eight field check missed. The barrel and wheels sat about 20 pixels too high, and the word “Mortar” was about 50 pixels wide against 85 in the original. The heading now occupies x = 392–471 and y = 246–260, against x = 390–473 and y = 246–260 in the original. The bottom of the dark wheel pixels moved from y = 331 to 351, against 350 in the original. Both measurements use the same color thresholds on the two 857 × 646 crops. The original has a darker square of grass underneath the building. Its source and the current client's treatment remain open. [Historical field](https://clashofclanstactics.blogspot.com/2013/04/basic-defense-tactics.html) · [Measurements](../reference/hud/mortar-modes.json)

![Historical and web level-three fields at the same outer radius, followed by both level-eight Info pages](screenshots/mortar-modes.webp)

[Play the Mortar field and Info walkthrough](screenshots/mortar-mode-switch.mp4)

| Player action | Comparison and remaining evidence |
| --- | --- |
| Select the Mortar and move around the field | The inner red rim marks a four-tile blind spot. The outer white rim marks eleven tiles. Both feather inward and move with the building. At the registered zoom the modern inner ring has a radius of 151 pixels. The historical crop measures 166. Repeat on 18.400.21 at matching zoom before changing the tint, range or hit boundary. |
| Gear Up and switch | Check the level-eight review, 6,000,000 gold, 14 days, one payment and the Master Builder job. Normal keeps the installed mechanism around the single barrel. Burst uses the alternate barrel. Change the mode, reload, swap layouts, undo and redo. The web currently waives the original level-eight Builder Base Multi Mortar prerequisite. |
| Open Info and Details | Both field selections show the 24-wall enclosure and the four original Barbarians. They deploy on (31,31), (32,33), (31,33) and (31,34) at 100, 150, 200 and 250 ms. Compare the five Normal and seven Burst cards, 4–11 range, ground target, area splash, current and next tier. Capture the original preview camera, path, impacts, repeat delay and displayed fractional damage. |
| Practice against one target | At level eight Normal deals 100 per shell approximately every five seconds. Burst releases three smaller shells 0.5 seconds apart. The web resolves the pinned alternate attack interval to a 4.52-second release-to-release cycle between bursts. Compare the first and fourth release on the original. Also measure the displacement of a surviving light troop at the edge of an impact. |
| Cross the targeting boundary and replay | Test ground targets at 3.9, 4, 11 and 11.1 tiles and an air target at six. After release, move the aimed-at troop four tiles and leave another at the landing site. Only the bystander takes the Burst splash in new recordings. Version 306 retains its recorded primary-target behavior. |

The client supplies the barrels, gear, walls, projectile sprites and deployments. The web reconstructs the preview projection and motion between those events. Chromium and WebKit exercise both modes and reloads at 568 × 320, 852 × 393, 956 × 440 and 390 × 844. The 852 × 393 run opens Info for the first time during an origin outage and checks the equipped and next-tier artwork. [Client scene](../reference/mortar/demonstration.json) · [Mortar stats and source discrepancies](../reference/official-wiki/defenses/mortar.md) · [Touch checks](../tests/browser/mortar-modes.spec.ts) · [Production playtest](../scripts/defense-mode-playtest.mjs)

### News beside Shop

Both original landscape captures show the pinned papers beside Shop. The two visible layers of the native button are its plate and newspaper. A numbered badge and a live banner are independent layers. The web renders the unbadged face and links to the English fullscreen News feed configured by the original client. Supercell serves the feed with same-origin framing, so the web opens a new tab. Closing it leaves the village and its selection in place. [Client artwork and destination](../reference/hud/home-news.json) · [Source extraction](../scripts/import-native-home-news.py) · [Official English feed](https://clash-static.inbox.supercell.com/en/index.html)

| Landscape viewport | Original center | Web center | Original face | Web face |
| --- | --- | --- | --- | --- |
| 956 × 440 | 799.50, 400.00 | 799.23, 399.17 | 36.33 × 37.33 | 36.09 × 37.23 |
| 852 × 393 | 708.83, 354.67 | 709.15, 354.99 | 32.33 × 33.33 | 32.23 × 33.25 |

The touch check taps the village 32 CSS pixels left of the original center with gold waiting to be collected. The wallet stays at zero. The next two taps open News and Shop independently. Enabling Village shortcuts restores the bulk action and it collects the waiting gold. The web uses the normal gray Shop face. Both originals show the yellow offer face and a purple count. Reproduce those states with a known offer inventory before assigning a count or choosing a different face. Account-specific News badge behavior, earliest unlock and the original News open/close transition still need a device recording. [Reference frames](../reference/hud/classic-home-frame.json) · [Input checks](../tests/browser/home-news.spec.ts)

![Original and web News and Shop at two phone sizes, followed by release-build collection on the field](screenshots/classic-home-news-and-harvest.webp)

### Home Magic Shield and Shield Shop

Tap the blue information badge or the timer at the top of a returning village. The panel shows the three illustrated rules, shield status and Continue. An empty village can open the Shop here. An active village can remove its shield after confirmation. The green plus on Home opens the Shield tab directly. Closing the Shop returns to the control that opened it. The active timer and purchase cooldowns save with the village. [Interface](../src/ui/shield-screen.ts) · [Village model](../src/game/magic-shield.ts)

| Regular offer | Price | Time added | Available again |
| --- | ---: | ---: | ---: |
| One Day Magic Shield | 100 gems | 24 hours | 4 days after purchase |
| Two Day Magic Shield | 150 gems | 48 hours | 7 days after purchase |
| One Week Magic Shield | 250 gems | 168 hours | 35 days after purchase |

Buying different offers extends an active shield. Removing it keeps each purchase cooldown. A new local installation starts with the client’s 72-hour protection. A returning save with no recorded shield starts with “None.” The information screen changes to “Low” during the final ten minutes. When all three offers are cooling down and the shield is gone, it shows the time to the first available offer. [Pinned prices, strings and timing](../reference/hud/magic-shield.json) · [Save and purchase tests](../tests/magic-shield.test.ts)

The active UI binding is `MagicShieldPopupSchema` in `ui/shield/shield_popup.toml`. It selects `bl_info_popup` in `ui/sc/battle_log.sc`. This scene supplies the three illustrations, the empty and standard status emblems, both action buttons and the 60 Hz entrance and exit. The Shop image from Supercell’s support page uses earlier item names. It supplies a reference for the three-card arrangement, cooldown labels and prices. The local Shop has four implemented section tabs. [Popup schema](https://game-assets.clashofclans.com/7f04bdfdc4124b1f49308423bb8f4aa8b137aae3/ui/shield/shield_popup.toml) · [Extraction](../scripts/import-native-shield-ui.py) · [Supercell Shop image](https://sc-clashofclans.zendesk.com/hc/article_attachments/49530550546075)

![Original and web Home shield, shield information, Shop and cooldown](screenshots/classic-home-magic-shield.webp)

The measured empty-shield centers in the primary and secondary references are (568.83, 20.00) and (506.83, 17.83) CSS pixels. Chromium gives (568.80, 19.94) and (507.10, 17.80), respectively. The “None” label has a separate ink-bounds check. These measurements apply to landscape Home. Portrait uses a vertically stacked information layout. [Reference dimensions](../reference/hud/classic-home-frame.json) · [Geometry tests](../tests/browser/native-hud.spec.ts)

**Still to verify on the original device.** Record empty, active, low, exhausted Shop and Legend states on the same version and village. Match the first accepted tap, panel scale and edge alignment, active timer type, close timing, confirmation art and audio. Compare protection on an actual incoming multiplayer attack. The offline village supports local purchases and timers. Server-awarded shields, Legend enrollment and Ranked defense outcomes remain open. [Supercell shield rules](https://support.supercell.com/clash-of-clans/en/articles/multiplayer-attacking-defending-3.html)

### Open ground beside Army

At 956 × 440 the published Home shows the Army button centered at (82.5, 327) with open ground to its right. The second Home reference shows a different Army button face and the same open ground. The previous web view put an army count and an expandable control over this part of the field. The default view now gives the tap at (137, 327) to the village. Tapping Army opens Army Overview. Enabling **Settings → Village shortcuts** restores the count and the expandable roster, together with Map and Awards. Turning it off folds the roster and restores the field. [Original Home frames](../reference/hud/classic-home-frame.json) · [Touch and reload checks](../tests/browser/home-camera-input.spec.ts)

### Returning Home leaderboard and league views

The shared gold face in Supercell’s 956 × 440 Classic Home image measures 36.67 × 37.33 pixels, centered at (82.33, 64.33). The photographed chief is in Valkyrie League 14 and has one unread item. The earlier web control showed a trophy total alongside the chief and opened Achievements. The returning village now places the native square between the chief badge and Battle Log. Its painted center on Chromium measures (82.02, 64.45). The chief badge opens the local statistics and claimable rewards. [Supercell’s Home reference](https://supercell.com/en/games/clashofclans/blog/news/weve-revamped-the-clash-of-clans-user-interface/) · [Measured frame](../reference/hud/classic-home-frame.json)

| Local village | Home artwork | First tap | League Overview |
| --- | --- | --- | --- |
| Town Hall 1–6 | Gold ranking podium | Unlock requirement and 12 league families | Preview of Town Hall 7 rewards |
| Town Hall 7 | Silver unranked badge | Ranked sign-up explanation | Town Hall 7 rewards across 36 divisions |
| Town Hall 8 and above | Silver unranked badge | Same unranked view | Current Town Hall rewards, including the three ore types where awarded |

Both views use the client’s horizontal scrolling progression. Overview includes battle counts, League Bonus and Star Bonus. The three Legend divisions expose their separate Battle Modifier details. Closing an open modifier returns to its card. Closing the league window returns focus to the same village button. [Ranked source catalog](../reference/leagues/ranked-ui.json) · [Touch and keyboard checks](../tests/browser/league-screen.spec.ts) · [Ranked Home behavior at launch](https://blueprintcoc.com/blogs/new-clash-of-clans-update/ranked-battle-sneak-peek-2)

![Original, earlier web and current Home leaderboard, with locked and eligible village views](screenshots/classic-home-leaderboard.webp)

**Remaining verification.** Record the exact client opening and closing both tabs at Town Halls 6, 7 and 8. Measure the outer frame, tab faces, initial scroll offset, typography, pressed states, swipe inertia and transition timing. Capture the enrolled badge, unread notification, Legend trophy counter and live ranking lists with matching account data. The present league screen covers the two locally available views. The crest on the original Home screenshot belongs to that account.

**Space beside Battle Log.** In the original image, both points (137, 102) and (193, 102) show the village. The old Map and Awards buttons intercepted those taps. Classic Home now leaves both points available to the game canvas. Attack opens the same Single Player map. The chief badge opens achievements and Starter Pass. Players can bring back both shortcuts with Settings → Village shortcuts. That preference survives reload and village backup. [Village field and navigation tests](../tests/browser/home-camera-input.spec.ts)

### Ordinary raid deployment tray on a tablet

A published 1024 × 768 raid frame shows a selected Barbarian, six carried troop stacks and five unused slots. Comparing those same stacks exposed a 284-pixel horizontal shift. The first web card started at x = 324. It now starts at x = 41, against about 40 in the original. The client’s `attack_menu` places the item area near the left edge at x = −508 on its 1024-unit stage. The original capture’s precise build number is unknown. [Published raid frame, page 27](https://portal.ifto.edu.br/porto/campus-porto/ensino/biblioteca/acervo/trabalho-de-conclusao-de-curso-tcc/licenciatura-em-computacao/2021/tcc-de-talles-daniel-tavares-marinho.pdf#page=27) · [Source anchors and measurements](../reference/hud/tablet-raid-tray.json)

![Original six-stack tablet raid tray and the web before and after the left-edge correction](screenshots/tablet-raid-tray.webp)

At this viewport the web card is 82 × 104 pixels and the center spacing is 86 pixels. The underlying battlefield shows through the full-width tray. Selection uses a white edge, depleted units stay in their slots at x0 in grayscale, and open spaces have dashed outlines. An 18-stack army can scroll to the last troop. Test Surrender, speed, next opponent, hero abilities and spell taps above an overflowing tray, as well as a recalled troop returning to it. The web applies this arrangement in landscape at 900 × 600 and larger. The old frame shows different portrait artwork, counter placement and battle controls. Match those independently to 18.400.21. [Tablet and compact layout checks](../tests/browser/battle-deployment-layout.spec.ts)

### Ordinary raid HUD on a phone

A player’s 2340 × 1080 phone screenshot shows scouting with a full army. At 844 × 390, its first card starts near (37, 334) and each new stack starts about 42 pixels farther right. The earlier web raid centered six stacks and placed the first one at (294, 288). The same six stacks now start at (37, 334) on a rail extending to both screen edges. The image below uses the same viewport for all three panels. The source screenshot has a different army and battlefield. [Original phone screenshot](https://i.redd.it/1adqcm6lekkh1.jpeg) · [Player’s deployment-bar discussion](https://www.reddit.com/r/ClashOfClans/comments/1vtpync/its_high_time_supercell_you_should_give_two_row/) · [Measurements and source hashes](../reference/hud/phone-raid-hud.json)

![Original, previous and revised phone raid HUD showing troop size, spacing and battlefield coverage](screenshots/phone-raid-tray.webp)

| At 844 × 390 | Published phone frame | Earlier web raid | Revised web raid |
| --- | --- | --- | --- |
| First card, top left | ≈ (37, 334) | (294.3, 288) | (37, 334.3) |
| Card width × height | ≈ 39 × 51 | 65 × 78 | 39 × 51.7 |
| Distance between the first two card centers | ≈ 42 | 70 | 42 |
| Rail | Reaches both screen edges | Rounded panel around six cards | Full 844 px, top at 329.3 |
| Scout and combat readouts | Balances upper right, timer centered | Damage and milestone panel upper right | Balances upper right, damage above the rail during combat |

The lower-right damage position during combat also appears in Luciene Bassani Emerique’s 2017 battle capture. At 1280 × 720 its selected Goblin has a taller white edge than the adjacent Giant, with dashed spaces after the last real card. Those two phone proportions now have distinct card sizes. Both references leave the exact build and display settings open. [Scouting and combat frames, pages 62–63](https://repositorio.ufmg.br/bitstreams/5dda56e6-291a-463a-bd2d-e416fb85887d/download#page=62)

**From scout to result.** The phone shows counts at the upper right and levels at the lower left. Troops and siege machines come before heroes and spells. A swipe scrolls through the army without spending stock. A legal tap spends the selected stack. The red control reads **End Battle** in scouting, **Surrender** after deployment at zero stars, and **End Battle** again after a star. The countdown switches to battle time and Next disappears. The recording uses a saved village with 20 troop types, a King and three spell types. It shows one Lightning Spell and one Barbarian spent before ending the fight. Local Ladder currently searches for zero gold. The photographed multiplayer search cost is 1,700. [Watch the production raid](screenshots/phone-raid.mp4) · [Phone interaction checks](../tests/browser/phone-raid-hud.spec.ts) · [Hold and scrolling checks](../tests/browser/hold-deploy.spec.ts) · [Multiplayer exit rules](https://clashofclans.fandom.com/wiki/Multiplayer_Battles)

A repeat playtest also exposed a dropped swipe. Chromium sent `pointercancel` when horizontal scrolling began, then a HUD refresh could remove the scrolling row while the finger was still on the screen. The HUD now keeps that row in place until the last tray touch ends or cancels. The regression deliberately changes the wallet during a real swipe and checks that the same row remains connected, scrolls and accepts the next deployment after rotation. [Full-roster touch regression](../tests/browser/hold-deploy.spec.ts)

**Next comparison.** On the same original phone, record Settings → More Settings → Deployment Bar Size at default and both endpoints. Repeat one fixed army and camera through the first tap, first star, result and Home. Record the phone model, safe area, chosen HUD, exact game build and card sequence. Check hero ability, spell, siege release and last-item visibility at each scale. On a supported tablet, repeat with Use Two Rows enabled. The current web sizes come from two published captures. The player’s selected scale and the full range of native card sizes still need verification. [Supercell’s deployment settings](https://supercell.com/en/games/clashofclans/blog/game-updates/quality-of-life-improvements-june21/)

### Deployment Bar Size and Use Two Rows

From Home, open **Settings → More Settings → Deployment Bar Size → Adjust**. Dragging the blue slider changes the army preview immediately. The circular-arrow button returns the size to its default. With a short display side of at least 600 CSS pixels, the web also offers **Use Two Rows**. Each troop, siege, hero and spell group starts a new column. Cards in a group fill downward before continuing to the right. The group order stays the same when the bar returns to one row. Rotation to a phone-size viewport gives the player a single scrollable row. Returning to the tablet restores the chosen layout. The preference stays in this browser when the village reloads. [Original setting and tablet option](https://supercell.com/en/games/clashofclans/blog/game-updates/quality-of-life-improvements-june21/) · [18.400.21 English labels](../reference/hud/deployment-settings.json) · [Play the production walkthrough](screenshots/deployment-bar-settings.mp4)

![Original and web tablet cards, both phone sizing endpoints, and the tablet preview and battle](screenshots/deployment-bar-settings.webp)

**One phone and one opponent.** Each capture starts with the same village, army, camera and Witch Slap opponent. The first card stays at x = 37 as the rail grows upward. The settings preview uses the same card dimensions as the live attack. A new village with empty camps gets a sample army to preview. [Phone measurements](../reference/hud/phone-raid-hud.json) · [Preview and field interaction test](../tests/browser/deployment-settings.spec.ts)

| Web size at 844 × 390 | First card width × height | First card top | Rail height |
| --- | --- | --- | --- |
| Smallest, 75% | 29.25 × 38.75 px | 347.25 px | 47.75 px |
| Default, 100% | 39 × 51.67 px | 334.33 px | 60.67 px |
| Largest, 125% | 48.75 × 64.59 px | 321.41 px | 73.59 px |

**Reading the army on a tablet.** In the published 1024 × 768 frame, x9 sits centered above the Barbarian. The web previously put the count at the left and the keyboard shortcut at the right, with a nameplate covering the base of the portrait. The updated card uses the blue deployment face, centered count, white selection outline and gray depleted state. The white x9 pixels occupy (72, 643) through (94, 655) in the original and (71, 643) through (94, 656) on the web. Today’s portraits and the lower-left level badge remain visible differences. [Published frame and measurement method](../reference/hud/tablet-raid-tray.json)

**Original dialog artwork.** Client 18.400.21 places the army inside a preview well above the track. The phone uses an 800 × 505 source panel and the tablet uses an 800 × 600 panel with a second control below the slider. Both carry the red close button, silver thumb and blue reset button. The tablet switch changes between the original red Off and green On faces. The importer rebuilds the panels with the source corner cuts, layer tints and authored control positions. [Client layouts and coordinates](../reference/hud/tablet-raid-tray.json) · [Artwork importer](../scripts/native_art/deployment_dialog.py)

**Interaction checks.** On a 1024 × 768 tablet at 75%, the Barbarian card measures 61.5 × 78 pixels in both the preview well and the live deployment bar. A fresh offline visit after the village finishes preparing also shows the carried army portraits. The tests close each dialog, recover keyboard focus, reload the village, rotate twice, check both hero columns in the preview and in combat, select Healing from below Lightning, and cast it on the field. The earlier size-adjustment recording shows a touch drag to each endpoint, a legal troop placement, surrender and Return Home. [Tablet, WebKit and Firefox test scenario](../tests/browser/deployment-settings.spec.ts) · [Settings through Return Home](screenshots/deployment-bar-settings.mp4)

**What still needs the original device.** Supercell documents the slider and the two-row option. The two popup layouts, track, thumb, reset and switch artwork come from the pinned client. The fit of the popup on a physical display, the 75–125% interval, the linear size response and the 600-pixel short-side threshold still need device calibration. Record a fixed army on 18.400.21 at both endpoints and the saved default. Measure the first and last visible cards, the slider thumb and track, the first frame after a tap and what happens to the last selected card after rotating. The full More Settings screen and its surrounding controls also need a matched capture. [Original update notes](https://supercell.com/en/games/clashofclans/blog/release-notes/summer-update-21-full-notes/)

### First deployment and the red area

On Witch Slap, start with 12 Barbarians, select their card and touch the red side of the line. The web keeps 12 troops and the scouting clock continues. Move half a tile across the same edge and tap again. One Barbarian enters and the battle starts. Two more quick taps at a shared legal spot spend two more Barbarians. The earlier web build spent five on those same two taps. Holding a finger on clear ground still deploys successively. [Original tap instructions](https://www.gamezebo.com/walkthroughs/clash-of-clans-walkthrough/) · [Original English warning and hint](../reference/hud/raid-placement.json) · [Watch the production raid](screenshots/raid-placement-feedback.mp4)

![Published original, earlier web and updated web at the first refusal, with original and web repeated warnings on a tablet](screenshots/raid-placement-feedback.webp)

| Witch Slap at 642 × 389 | Earlier web | Updated web |
| --- | --- | --- |
| Tap just inside the red line at tile (11.25, 27.5) | 12 Barbarians left | 12 left, scouting continues |
| First successful tap | 11 left at the shared legal spot (9.75, 27.5) | 11 left a half-tile from the refusal at (10.75, 27.5) |
| Two more rapid taps at (9.75, 27.5) | 6 left | 9 left |
| Battlefield feedback | Boxed “Deploy on the grass outside the red boundary.” | Red “You cannot deploy troops on the red area!” and a separate white “Tap or press and hold to deploy troops” above the army |

**Lettering at the original image size.** The 642 × 389 English frame’s red ink spans x = 167–479 and y = 105–115. The web’s solid red pixels span x = 165–476 and y = 104–115. The white hint wraps before “troops” in both. The published image is a JPEG, so its painted edge and the solid interior of the web lettering have slightly different measurement criteria. [Pixel thresholds, frame hashes and touch coordinates](../reference/hud/raid-placement-comparison.json)

**The tablet’s two rows.** The June 2023 player frame places the King above the Queen and the Warden above the Royal Champion. Changing to two rows used to leave all four web heroes side by side. At 1194 × 834 with the web slider at 80%, the King and Queen now share x = 208 and the Warden and Champion share x = 283. Each group starts on the top row, including the spells. The same arrangement appears in Settings and in combat. The original player’s slider position is unknown. Compare the absolute left gutter, empty slots, donated stack and deployment order with a matching army next. [Published tablet frame](https://www.reddit.com/r/ClashOfClans/comments/14jbsbf) · [Previous and updated hero coordinates](../reference/hud/raid-placement-comparison.json) · [Rotation, preview and live selection test](../tests/browser/deployment-settings.spec.ts)

**Where the player can deploy.** In a new Local Ladder or friendly attack, a structure or wall blocks its footprint and the surrounding tile. Demolishing it leaves the original deployment boundary in place. A trap or Hidden Tesla contributes no blocked tiles, including after the Tesla reveals. The Home layout editor’s Scout View uses the same rule. The red ground tint, its outline and the tested legal and blocked touches use one footprint. The drill also casts Lightning on the tile that refused the Barbarian. Historical recordings through version 307 keep the drop rules used when they were made. [Original player description of walls and scouting](https://gaming.stackexchange.com/questions/192790/in-clash-of-clans-how-do-you-tell-if-enemy-troops-can-be-deployed-in-certain-are/192795) · [Home Village and Capital deployment distinction](https://clashofclans.fandom.com/wiki/Raid_Weekends) · [Hidden Tesla](../reference/official-wiki/defenses/hidden-tesla.md) · [Replay compatibility test](../tests/home-deployment-zone.test.ts)

**What the original frames establish.** Figure 3 in Rattadilok, Roadknight and Li shows an English warning near 28% of the field height and a white two-line hint above a single row. The surrounding white boxes and arrows belong to the paper. A later Thai-language tablet capture shows four centered refusals, newest at the bottom, and a hint above two rows. Supercell’s October 2023 release notes describe this hint after a player attempts an invalid placement with the two-row bar. The two captures use different opponents, languages and interface generations. The pinned 18.400.21 client supplies the English strings. [English frame, figure 3](https://uhra.herts.ac.uk/id/eprint/14443/1/gamification_20181013.pdf#page=2) · [Tablet frame](https://www.reddit.com/r/ClashOfClans/comments/14jbsbf) · [Supercell release notes](https://supercell.com/en/games/clashofclans/blog/release-notes/october-update-full-patch-notes-2/)

**The rest of the two-row battlefield.** In the published tablet frame the resource meters sit at the upper right, and Overall Damage and the red exit button sit above the army. On Builderopolis at 1194 × 834 the earlier web put Overall Damage at y = 28 and hid the wallet. The updated score starts at y = 549, the red exit button at y = 559 and the edge-to-edge army bar at y = 624. The wallet starts at (1004, 18). The web keeps the score hidden during scouting and shows it on the first accepted deployment or spell. The published image has different resources, damage, language and zoom. [Side-by-side tablet frames](screenshots/raid-placement-feedback.webp) · [Measured HUD rectangles](../reference/hud/raid-placement-comparison.json)

**What happened to the first Barbarian.** In a separate one-troop web run from (10.75, 27.5), the soldier appeared as combat began. At the first 0.05-second simulation step he was walking toward the Army Camp at (12, 25). He fell at 1.10 simulation seconds before damaging a building. The original character table specifies a 0.4-tile melee range, 2.2 tiles per second and a one-second attack interval. A native run on the same opponent is still needed to compare the route, defensive targeting and first visible sword swing. [Barbarian source data and timing assumptions](../reference/attacking-barbarian/README.md)

**Visibility and timing.** Published scouting and combat frames show tinted and clear grass. Players also describe bringing the border back with a tap. The web shows the ground guide again on selection or field input. After 3.2 idle seconds it fades over 0.4 seconds. Those durations and the tint strength are estimates. Record consecutive native frames on one device to measure the delay, fade curve, rejection lifetime, held deployment cadence and time from finger release to the first visible soldier. Repeat the same interaction after a pan, with a hero selected and at both deployment-bar sizes. [Scouting and combat frames](https://repositorio.ufmg.br/bitstreams/5dda56e6-291a-463a-bd2d-e416fb85887d/download#page=62) · [Player account of the fade and tap](https://www.reddit.com/r/ClashOfClans/comments/1h3n22l/qol_neglect_irritating_three_examples/) · [Phone touch, spell and Home test](../tests/browser/raid-placement.spec.ts)

### Scouting, pinch zoom and the first combat frame

On the original tablet, adjacent wall caps repeat in both diagonal directions. Five measured patches across four wall runs give a full tile of 82.5 × 61.9 pixels on a 1194 × 834 viewport. The screenshot was taken during combat with 34 seconds remaining. In a separate original phone sequence, an Elixir Storage and three surviving roofs have the same screen coordinates at 27 seconds of scouting and at 53% destruction. These two moments establish the framing at those points. The intervening camera motion, entry zoom and native zoom limits still need a recording. [Tablet capture](https://www.reddit.com/r/ClashOfClans/comments/14jbsbf) · [Phone scouting and combat, pages 62–63](https://repositorio.ufmg.br/bitstreams/5dda56e6-291a-463a-bd2d-e416fb85887d/download#page=62) · [Measurements and source image hashes](../reference/hud/raid-camera.json)

![Original wall spacing and scouting instruction, with the same web wall before and after a moving pinch](screenshots/raid-camera-framing.webp)

| On the web tablet, starting at the center of wall (25.5, 21.5) | Earlier web | Updated web |
| --- | --- | --- |
| Enlarge the tile from 33.71 to 82.50 px while moving the fingers’ midpoint 107 px right and 61 px down | Wall center lands 195.62 px from the midpoint | Wall center lands within 1 px |
| Move both fingers 80 px left and 28 px down with constant spacing | Wall stays at its previous screen position | Wall follows the full displacement, and all 12 Barbarians remain ready |
| Scout the Local Ladder opponent | Witch Slap uses the Goblin campaign ground | Witch Slap uses the original Classic Home grass and edge scenery |
| Select a stocked Barbarian during scouting | White deployment instruction appears after a rejected tap | Instruction appears when the card is selected. Selecting Lightning hides it. Casting on the wall starts combat and the camera settles on the same tile |

At 640 × 360 the original instruction’s first line spans x = 174–461. The updated web spans x = 173–462 using the same two-line break. At 642 × 389 the corresponding spans are 174–461 and 173–463. The individual second-line edges still differ by up to three pixels. The tablet recording follows the gestures, the first spell, surrender, the result and the return to Home. Chromium exercises real two-finger input. WebKit and Firefox check wheel focus and the scouting-to-combat handoff. Physical-device input timing remains open. [Phone lettering and wall coordinates](../reference/hud/raid-camera.json) · [Browser regression](../tests/browser/raid-camera.spec.ts) · [Watch the production raid](screenshots/raid-camera-framing.mp4)

For the next matched-device recording, use one fixed opponent, register three surviving landmarks, and record the entry, both pinch endpoints, all four pan limits and the first legal deployment. Keep a second run on the same wall through the first troop’s walking and attack frames.

### Wall joins, corners and the first breach

In the earlier Witch Slap raid, every intact wall drew its original isolated post. The web filled the gaps with its own painted links. The updated field picks the original adjoining pieces from the client’s building archive. It imports three joining directions at each of the 19 levels, plus four corner orientations at levels 9–19. The building table gives levels 9–19 custom ends and turns and gives levels 17–19 custom three-way junctions. A surviving wall changes shape when a neighbor falls, moves or is placed beside it. The placed walls use the same code at Home, in live raids and in replay. [Client exports, corner rules and spell trace](../reference/hud/raid-wall-joins.json) · [Native pose comparison through a broken and restored connection](../tests/native-unit-presentation.test.ts)

![Original wall pieces, the same Witch Slap section before and after, and the fourth Earthquake opening the wall](screenshots/raid-wall-breach.webp)

| Four level-one Earthquakes simulated at exactly (25.5, 21.5) | Selected level-ten wall | Intact walls across Witch Slap | Connected pairs |
| --- | --- | --- | --- |
| Before the first cast | 4,000 HP, three neighbors | 250 | 264 |
| After the third cast resolves | About 1,937 HP, three neighbors | 250 | 264 |
| After the fourth cast resolves | Destroyed, zero neighbors | 230 | 239 |

Five surviving walls become endpoints in the exact-center simulation. The production recording follows four screen taps at the same wall through Return Home. All 12 Barbarians stay in the army. In the browser, the saved replay reproduces the connection count from its own live attack. Rewinding restores the original 264, including the three at the target. The original source poses establish the silhouettes and timelines. A physical-device sequence on this layout is still needed for exact ground registration, mixed-level seams and timing between adjacent animated pieces. The following Home comparison covers the same wall art during a move. [Playable breach test](../tests/browser/raid-walls.spec.ts) · [Watch four Earthquakes on Witch Slap](screenshots/raid-wall-breach.mp4)

### Selecting walls and moving a row at Home

The two panels in Clash Ninja’s English February 2025 capture show the same level-16 wall before and after selecting three pieces. The wall’s name and level float above the single piece, with green directional arrows on the field. Selecting three replaces the name and arrows with green footprints under the chosen walls. The dock remains centered at the bottom of the field. A separate level-11 capture shows Add 10 unavailable while Add 1 is still available. Both images are crops. They establish the order, artwork, relative spacing and colors. Measuring the absolute screen inset requires a full device frame. [Level-16 comparison](https://www.clash.ninja/blog/february-2025-update-is-here) · [Level-11 comparison](https://gamingonphone.com/news/clash-of-clans-february-2025-update/) · [Supercell’s Wall Tools announcement](https://supercell.com/en/games/clashofclans/blog/news/get-geared-up-for-the-latest-update--3/)

![The original wall menus, the previous web panel and the updated Home selection and movement states](screenshots/home-wall-selection.webp)

At a common visible button width of 97 pixels, the original first-to-last button center distance is 432.3 pixels for a single wall and 434.0 for three. The 960 × 540 web dock measures 433.2 pixels in both states. The spacing check tolerates 1.5 pixels in the normalized comparison. It covers horizontal spacing only. [Original image dimensions, edge measurements and source files](../reference/hud/wall-selection-layout.json)

| Player action | What to look for in the web build |
| --- | --- |
| Tap the level-16 wall | The dock reads “Wall (Level 16)”. Info, Select row, Upgrade More and the two single-hammer currency buttons appear in that order. The Upgrade More icon uses the selected level’s artwork. |
| Tap Upgrade More, then Add 1 twice | The title ends in “x 3”. The three quantity buttons show −1, +10 and +1 in that order. Both purchase buttons use double hammers. Each shows the full price in its own currency. Unavailable additions keep their plate and wall icon and color the caption red. |
| Pay for the three walls | The February image shows seven million per wall. Client 18.400.21 prices the same level transition at five million. The test village spends fifteen million gold on three eligible walls. The three new levels and remaining elixir survive reload. |
| Select a connected row | The Rotate row plate starts a 90-degree preview. Dragging a selected piece directly picks up the row from that piece. The More actions menu also offers Move row. |
| Move, block, cancel or place the row | Preview pieces retain their individual level, side and corner art. On clear ground the ends reconnect to neighboring walls. A blocked destination colors the moving pieces red and disables Place. Cancel restores the old positions. Confirm writes the whole move once and edit-mode Undo reverses it in one step. |

The plate importer uses the original interface file and English strings. The production comparison uses the same level-16 pieces, viewport, camera gesture and starting balances in both web builds. The green footprint opacity, absolute Home zoom limit, arrow depth through neighboring art, invalid-drop tint and the time between release and acceptance still need a synchronized device recording. Compare those at idle, on the first drag frame, at a blocked tile and after release. [Client assets and strings](../reference/hud/wall-commands.json) · [Selection and upgrade checks](../tests/browser/wall-upgrades.spec.ts) · [Movement checks](../tests/browser/wall-movement.spec.ts) · [Watch the Home interaction](screenshots/home-wall-selection.mp4)

### Earning stars during an attack

Destroying the Town Hall, reaching 50% destruction and reaching 100% destruction each award a star. Watch the center of the field before looking at the lower-right score. In a May 2022 raid, the Barbarian attack earns “Awesome!” near 1m 46.33s, “Excellent!” near 2m 10.83s and “Perfect!” near 2m 28.50s. Each shows one silver star above its caption. They move and shrink together toward the next empty slot. The damage total can already read 100% while two small stars are filled and the third is still on the field. [Archived attack by Stick Figures Studio Production](https://archive.org/details/clash-of-clans-6-attacking-people-online-for-trophies)

![Original and web first, second and third stars, with the earlier web banner and score panel](screenshots/battle-star-awards.webp)

The 18.400.21 client places the 176 × 169-unit `victory_rating_star` inside `star_big`. Its centered Magic caption begins at y = 84 and uses a 30-unit font. The three English texts and the three award sounds come from the same client. A fourth sound accompanies the flight. In the previous web version a brown banner with three small slots read “VICTORY!” after the first star, and finishing the battle removed the final award. [Award extraction](../scripts/import-native-battle-star.py) · [Bounds, captions and cue paths](../reference/hud/battle-star.json)

For the comparison, remove the emulator frame from the archived video and capture the web at the same 1142 × 646 game area. Fitting the pinned star texture to each held pose gives a 177 × 170-pixel face at (482, 238) in the original and a 176 × 169-pixel face at (483, 238) in the web recording. The visible white lettering begins at y = 407 and spans 30 pixels vertically in all six crops. The original widths are 212, 214 and 189 pixels. The web widths are 211, 213 and 188 pixels. Video compression limits the precision of those edges. The panel backgrounds show different villages.

| During play | Expected on the web | How to check |
| --- | --- | --- |
| Destroy the Town Hall first, or reach 50% first | The count advances immediately. One “Awesome!” appears at field center. Deployment stays available. | Start a regular raid or Practice. Keep troops in reserve through the first award and tap a second deployment. |
| Destroy the last building in Payback | Destroying the Cannon earns the first star. Destroying the Hall earns the second and third together. “Excellent!” lands before “Perfect!” appears. The small stars fill on arrival. | Start Payback with three Wizards. Deploy one beside the Cannon and reinforce during “Awesome!”. Watch the 50% meter and the jump to 100%. Check that victory, loot and Return Home happen once. [Packaged gameplay recording](screenshots/battle-star-awards.mp4) |
| Finish with one or two stars, seek in a replay, or enable reduced motion | Ending a partial raid opens its receipt. Scrubbing updates the meter silently. Reduced motion keeps the first award still and opens the final receipt directly. | End a partial raid during the first award. Seek through a recorded star, rewind, play forward and finish the replay. Repeat a three-star raid with the operating system’s reduced-motion preference. [Battle award regressions](../tests/browser/battle-star-awards.spec.ts) · [Replay score checks](../tests/browser/replay-result.spec.ts) |

The regular landscape score now uses the three `overall_damage` registrations. The stars sit 11.5%, 27.6% and 43.7% across the panel, all at 65% of its height. At 1142 × 646 the first slot previously sat 22.7% across. Measuring each child relative to its plate also checks that the flight ends in the right slot when the percentage has one, two or three digits. The panel uses its original 12-unit heading and 20-unit percentage. [Score extraction](../scripts/import-native-payback.py) · [Original score geometry](../reference/hud/payback.json)

The packaged recording includes the game’s effects output. The audio engine started each of the three distinct Ogg awards once at its recorded pitch and played the same flight cue on all three departures. The tutorial Home greeting after Return Home confirms the battle has settled and the player can continue.

**Remaining measurement.** The archived recording uses an older client and repeats frames during the flights. The web uses a 460 ms center hold, a 420 ms accelerating flight, and an 800 ms view of the completed battlefield before the receipt. Record a regular attack on a physical 18.400.21 device at normal speed with sound. Match the first visible frame, caption and face bounds, each slot center, the time the slot fills, both sound onsets and the first victory-ribbon frame. Repeat for separate awards, a simultaneous pair, time expiry and an early End Battle.

### Entering a Goblin Map village

At 2m 53.2s the clouds have cleared over Obsidian Tower. At 3m 26.0s they have cleared over Natural Defense. The camera is stationary in the neighboring frames. Match repeated wall caps across the field to determine tile width and camera center together. The original recording is in Italian. Both web views use the same English account, stage, army, viewport and default settings. The original player has different balances and troops. [Original Goblin Map recording](https://archive.org/details/tutti-i-misteri-dei-goblin-giocatore-singolo-clash-of-clans) · [Measurements and stage identities](../reference/campaign/entry-camera.json)

![Full original, previous and updated scouting frames for Obsidian Tower and Natural Defense. A ring marks the same wall in each view.](screenshots/goblin-entry-camera.webp)

| Ground landmark at 1280 × 720 | Original footage | Previous web build | Updated web build |
| --- | --- | --- | --- |
| Obsidian Tower, north wall center at tile (16.5, 15.5) | (681.4, 153.2), tile width 36.49 px | (604.3, 117.1), tile width 47.54 px | (681.4, 153.2), tile width 36.49 px |
| Natural Defense, north wall center at tile (8.5, 8.5) | (639.7, 139.3), tile width 28.00 px | (651.9, −25.5), tile width 47.54 px | (639.7, 139.3), tile width 28.00 px |

Fifty corresponding wall faces on Obsidian Tower and 86 on Natural Defense supplied the original fits. Their 95th-percentile residuals were 0.49 and 0.37 pixels respectively. At other landscape aspect ratios the web scales the reference view to fill the viewport around the measured world center. The narrow phone check exercises that adaptation at 844 × 390. The scaling rule needs footage at a second native aspect ratio. The guided Payback opening has a separate camera reference. Other villages without a measured entry still need untouched captures. [Camera and deployment checks](../tests/browser/goblin-entry-camera.spec.ts)

On each tap, white clouds cross the map before the field becomes visible. In the 29.97 fps source video, near-white pixels cover at least 96% of the unobstructed game image from 171.605 to just before 172.539 seconds on Obsidian Tower and from 204.471 to just before 205.439 seconds on Natural Defense. The measurement excludes the lower-left webcam. The new web handoff uses the pinned light cloud clip at 60 fps, reaches frame 49 over the map, switches villages while covered, then reveals the field. Selecting an unlocked pin starts loading its terrain. The clouds share a two-second loading allowance between terrain decoding and drawing the new battlefield, props and bases. Beyond it, the usual in-game loading message gives the player access to the scout. Escape during cover cancels entry. Measure actual finger-to-control latency on the pinned device, including a cold asset load. [Watch the packaged trip from map to combat](screenshots/goblin-scouting.mp4)

The original scout shows the placement instruction above the rail, available loot at upper left, village balances at upper right and 0% Overall Damage at lower right. On the web the empty-handed player can inspect a defense or zoom. Selecting a troop reveals the deployment boundary. A legal tap spends one troop, clears the prompt and keeps the chosen camera. Corresponding wall landmarks agree within one pixel in these two 1280 × 720 views. The archived ground colors, forest edge and several building faces differ from the pinned artwork. Trees and stones stay opaque while scouting. The client’s combat-fade flag dims eligible props and their shadows when the fight begins. The pinned NPC shadow exports supply 21 ground faces shared by 44 obstacle and decoration IDs. Match the on-device transition for a troop, a spell and a hero, along with the forest perimeter and raised building art. [Client terrain and prop extraction](../scripts/import-native-payback.py)

### The Goblin Map battlefield

At 3m 19s in the original Obsidian Tower attack, the map name and available loot appear directly over the upper-left ground. The player’s Gold, Elixir and Dark Elixir sit at upper right. The field has an open center while troops fight, with Overall Damage immediately above the lower-right deployment rail. The previous landscape build put the score at the top, drew bars behind the loot, omitted the village balances and displayed an infinity panel in the center. [Original Obsidian Tower attack](https://archive.org/details/tutti-i-misteri-dei-goblin-giocatore-singolo-clash-of-clans)

![Original, previous and updated loot, wallet and damage areas from Obsidian Tower](screenshots/goblin-field-comparison.webp)

The comparison uses the same campaign stage, a live deployment and 0% damage. The English web opponent is Obsidian Tower, shown as Torre di ossidiana in the Italian recording. The available loot in the two captures differs. The web balance increases only for loot the village can receive. Spendable capacity and army limits still apply.

| At 1142 × 642 | Packaged landscape build | Repeat on the target client |
| --- | --- | --- |
| Opponent and loot | The title starts at (60, 14). Loot rows start at (28, 76), with the native currency faces and amounts aligned on their left. | Match two-resource and three-resource stages, depleted storage, a long map name, and zero available loot. |
| Field center and wallet | The untimed center has no visible clock. The village wallet occupies the top right and includes Dark Elixir once unlocked. Timed multiplayer and Practice keep their clocks. | Match the same resource balances, Town Hall, zoom and safe area. Verify the first number change from an actual resource hit. |
| Damage and deployment | The one-row score occupies (943, 443), 184 × 64 px. Its bottom sits 14 px above the rail. The original’s straight rail edge is near y = 517 in the normalized capture, compared with y = 521 on the web. | Match the native row count, card count and deployment-size setting. Compare at 0%, one star and 100%, then with a hero ability selected. [Phone and tablet layout checks](../tests/browser/hud-layout.spec.ts) |

The archived player pans to the forest edge during the fight. That frame measures screen-anchored controls. The two stationary entry frames above establish the initial camera. The gesture speed, stopping distance, moving troops and raised building art still need matched recordings. The local battle-speed button is available beside End Battle on the larger landscape layout.

### Leaving a live battle

The original Goblin Map shows its end-of-battle question at 0% destruction. Two Italian-language attacks show “Terminare battaglia?” with orange “Annulla” on the left and green “OK” on the right at 3m 20.5s and 4m 1.7s. In an English Practice recording, the tutorial-help question uses the same frame and places “Cancel” and “Okay” on the same two controls. The pinned English localization supplies the actual surrender and end-battle wording. [Goblin Map recording](https://archive.org/details/tutti-i-misteri-dei-goblin-giocatore-singolo-clash-of-clans) · [English shared window at 14.3s](https://archive.org/details/clash-of-clans-17-meat-shield) · [Extracted fields, controls and copy](../reference/hud/battle-exit.json)

![Original and web Obsidian Tower end confirmations, followed by the previous and updated zero-star multiplayer warning](screenshots/battle-exit-comparison.webp)

The 450 × 280 client window has a 177 × 81 orange control at (36, 176) and a 174 × 80 green control at (237, 175). Fitting its frame and colored bevels gives a 632 × 393 px panel at (324, 163) in the 1280 × 720 Goblin Map frame. Scaled to the 1142 × 642 web viewport, the expected bounds round to (289, 145), 564 × 350. The packaged campaign capture measures (289, 145), 564 × 351. The English footage supplies a separate check of the background dimming: exposed patches retain about 54% of their previous channel values. [Window and control extraction](../scripts/import-native-battle-exit.py)

| Player action | Behavior in the browser build | Check |
| --- | --- | --- |
| Open at zero stars | Multiplayer shows “Surrender?” with “Chief, are you sure you want to give the order to retreat? Our army will be defeated!”. Goblin Map uses “End Battle?” with “Chief, are you sure you want to end the fight now?”. | Open from a fight already in progress in both modes. Verify Cancel is the first focused action and the board underneath is inert to taps. |
| Cancel with a troop, spell or hero armed | The window closes, focus returns to the exit control, and the selected card remains armed for the next field tap. Opening the previous warning cleared the spell or hero. | Compare Lightning selection before and after Cancel. Repeat with the King and with a Barbarian. [Phone selection checks](../tests/browser/phone-raid-hud.spec.ts) |
| Earn a star while deciding | The field continues. Both the multiplayer control and the open question change to “End Battle?”. The player keeps the same Cancel and Okay elements and focus. If combat reaches 100%, the prompt gives way to the final award or result. | Advance a Lightning strike under the dialog, compare destruction and the replay, and let a three-star fight settle with the window open. [Live progress and replay](../tests/browser/surrender-progress.spec.ts) · [Final award and receipt](../tests/browser/battle-star-awards.spec.ts) |
| Confirm or interrupt the press | Okay settles the current fight once. Resizing during a held confirmation cancels that touch and the player can make a fresh choice. Leaving during scouting follows the scouting route. | Confirm a defeat and a one-star withdrawal. Check the saved result and Home balances, then replay. Hold Okay through a viewport change and release it. |

In the packaged multiplayer recording, the player casts Lightning, opens “Surrender?”, cancels and casts the next spell without selecting it again. Two Dragons then bring down the Town Hall while the window is open. After the warning changes, the player cancels, reopens “End Battle?” and confirms. The receipt and single saved battle log entry both show one star, 15% destruction, 30,000 Gold and 30,000 Elixir. The film follows the player back to the village and includes the game's effects audio. [Watch the 22-second regular attack](screenshots/battle-exit.mp4)

The two archived recordings establish the window geometry and one campaign rule across different interface generations. A continuous same-build English recording is still needed for the multiplayer star threshold, local Practice behavior, opening and press animation, sound onset, the wording if the score changes mid-prompt and the exact exit-to-result-to-Home timing. The web currently updates the open warning when the score changes. The archived campaign clip cuts from the window to the map, so it gives no uninterrupted result transition to measure.

### Ordinary raid victory and defeat

Both original captures place the damage total on the raised middle star, the outcome on the gold ribbon, and credited amounts to the left of their resource icons. The Archer and Wizard silhouettes frame the surviving battlefield. The 1024 × 768 victory shows ten troop slots. The 960 × 640 defeat shows fifteen and adds Dark Elixir above trophies. The ordinary campaign result follows the two observed compositions by aspect ratio. The middle star slightly crosses the top edge in the shorter original. [Original victory, GDC 2014, slide 21](https://media.gdcvault.com/GDC2014/Presentations/Fortugno_Nick_Design_And_Monetization.pdf#page=21) · [Original defeat, figure 3.98](https://upcommons.upc.edu/server/api/core/bitstreams/b8f2e7f9-5251-46a8-b5af-0c3479e64cef/content#page=81)

![Original, previous web and updated web result screens for a three-star victory and a 41 percent defeat](screenshots/ordinary-raid-result.webp)

| Landmark | Original capture | Previous web build | Updated web build |
| --- | --- | --- | --- |
| Victory ribbon | x 197, y 190, 631 × 132 | x 337, y 156, 350 × 64 | x 194, y 188, 636 × 136 |
| Victory middle star | x 425, y 63, 174 × 168 | x 484, y 103, 56 × 56 | x 424, y 63, 176 × 169 |
| First expended troop on victory | x 280, y 526, 48 × 63 | x 494, y 487, 36 × 36 | x 281, y 526, 47 × 63 |
| Return Home on victory | x 441, y 596, 176 × 77 | x 513, y 598, 172 × 48 | x 442, y 595, 174 × 80 |
| First expended troop on defeat | x 101, y 462, 47 × 63 | x 462, y 445, 36 × 36 | x 101, y 462, 47 × 63 |
| Return Home on defeat | x 409, y 532, 176 × 77 | x 394, y 556, 172 × 48 | x 410, y 531, 174 × 80 |

The original measurements enclose visible artwork. The rounded web measurements include each element’s transparent edge. Both web columns use the same village, Maginot Line, and 25 expended Goblins. The comparison accelerates structure damage to reach the two photographed outcomes. The source frames use different armies and award different resources. [Frame measurements and image hashes](../reference/hud/ordinary-raid-result.json) · [Pinned client layout](../reference/hud/screen-layouts.jsonl)

The two ordinary result screens now use the client’s ribbon, star faces, 14-frame award clip, reward icons, divider, glow and Home button. The silhouette artwork uses an alpha mask reconstructed from the two historical captures. Campaign displays the resources actually credited and lists any storage overflow. Local Ladder shows the signed trophy change, final total and league. On smaller displays, Replay, retry and the next campaign scout occupy the lower corner. An army longer than the available strip scrolls horizontally. Its Home and End keys reach the first and last expended cards. [Artwork importer](../scripts/import-native-village-ui.py) · [Silhouette reconstruction](../scripts/import-classic-result-figures.py) · [Geometry, rewards and roster tests](../tests/browser/ordinary-raid-result.spec.ts)

**Playing through the result.** The production phone recording follows a full troop tray through scouting, one spell cast, one troop deployment, surrender confirmation, defeat and Return Home. The receipt records zero destruction, one Barbarian, one Lightning Spell and a loss of 24 trophies. The saved village holds 796 trophies after the attack. Separate browser checks exercise 41%, 8%, 50% and 100% destruction on Maginot Line, producing zero through three stars respectively. They compare both credited currencies with the balances after Return Home. A late-campaign check covers Dark Elixir, overflow and the saved village after reload. [Watch the phone raid and return](screenshots/phone-raid.mp4) · [Dark Elixir check](../tests/browser/dark-campaign-loot.spec.ts)

The May 2022 Barbarian raid shows the last hit, the three-star field, the result, light clouds and Home in one take. At 2m 30.17s the result reads 0% and the reward counters have just appeared. The damage and rewards rise together. By 2m 32.10s they read 100%, 1,344 gold, 2,484 elixir and 12 trophies. The emulator repeats intermediate frames. Two smoother Practice recordings supply the timing used on the web. A quadratic ease-in and ease-out brings the counters from zero to the earned amount in about one second. Each earned star starts its own clip roughly 0.6 seconds after the preceding one. Reduced motion shows the final values immediately. [Original multiplayer attack](https://archive.org/details/clash-of-clans-6-attacking-people-online-for-trophies) · [Frame samples and source hashes](../reference/hud/raid-result-motion.json)

**Next comparison.** On client 18.400.21, record a loss, a one-star withdrawal and a three-star victory with the same army. Compare the first audible cue, wallet changes, league bonus, release of the Home button and the first usable Home frame. Repeat with full Dark Elixir storage, a siege deployment and a hero ability. The archived recording includes network wait and dropped frames during the return. The target device's cloud dwell and camera restoration remain open.

### Regular opponent and spent army

Two different opponents appear in the May 2022 multiplayer recording. The upper-left name changes from pippo to mateo088. At 7m 26.5s the second battle shows 89% damage, two earned stars and one centered card for fourteen Giants. The card shows x14 above the portrait. Return Home is centered directly below it. The corner wallet shows Gold and Elixir. The player in this recording also earns 17 trophies and has a Bronze III league bonus panel. [Original regular battles](https://archive.org/details/clash-of-clans-6-attacking-people-online-for-trophies)

![Regular multiplayer result compared with the previous and updated Find a Match result on Arrow Head](screenshots/regular-victory-comparison.webp)

In the matched web example the defender is Arrow Head, the two-star score is 89% and the single card shows fourteen level-one Giants. The web retains the defender’s name, shows the unranked badge and centers the card and Return Home at x = 571 on a 1142-pixel field. The web's regular opponent pays 60,000 each of gold and elixir. Its unranked rules grant zero trophies and no league bonus. The older league economy and the local opponent explain the different reward rows and battlefield. Matching an unranked opponent on the target build remains open. [Regular battle rules](../src/game/model.ts) · [One-star end-to-end check](../tests/browser/regular-battle.spec.ts)

The 844 × 390 walkthrough follows a different opponent, Brute Force. Fourteen Giants are deployed and the fixture advances damage on eight of its thirteen buildings. The Town Hall still stands. The player taps End Battle, confirms Okay, sees the 61% one-star receipt and returns to the same village. The clip records the live web controls and transition with audio omitted. [Play the withdrawal through Return Home](screenshots/regular-withdrawal-home.mp4)

### Friendly defeat and one-star victory

The June 2022 friendly challenge ends with the defender at 6% damage. Three empty star sockets stay above the gold Defeat ribbon. The top corners retain the defender and attacker labels. Four cards sit between the ribbon and a single centered Return Home button. The field tray shows the player spending Balloons first, then Wizards and Giants. Lightning is used before the Giants but appears after all three troop types in the result. The web’s own-village attack uses this no-loot layout. It identifies the local village and army in the two corners. [Original friendly challenge, 5m 19s](https://archive.org/details/clash-of-clans-12-friendly-clan-challenges-home-base) · [Withdrawal and Home checks](../tests/browser/ordinary-raid-result.spec.ts)

![Original friendly defeat and the previous and updated web result at six percent damage](screenshots/friendly-defeat-comparison.webp)

| Landmark | Original game, 1142 × 644 | Web, same size |
| --- | --- | --- |
| Troops expended | Nine level-two Balloons, ten level-two Wizards, ten level-two Giants, two level-four Lightning spells | Same types, order, levels and counts |
| Four-card strip | Approximately x = 470–671, y = 359–424 | x = 471–671, y = 360–424 |
| Return Home | Green face centered at x ≈ 570, y ≈ 494 | Button centered at x = 571, y = 495 |
| Return transition | Clouds begin covering the result near 5m 22.0s. More than 95% of the frame is bright near 5m 22.4s. Home emerges near 5m 24.0s. | The test follows a real Return Home tap and checks gold, elixir, trophies, troops and spells after the village reappears. Native first-input timing remains open. |

The three panels use different villages. The original is a clan challenge. The two web panels show the same local own-village battle and the same damage and army. A second archived raid settles at one star and 61% damage, with 44,880 gold, 100,149 elixir, 3 Dark Elixir and 9 trophies. It establishes the settled victory face and reward order for that older regular raid. The release and exact withdrawal gesture are unidentified. The browser check separately ends a live battle at 61% with the Town Hall standing and checks the resulting one-star score. [Original one-star raid, 2m 55s](https://archive.org/details/ClashOfClansAttackPekka)

### Returning Home from a completed battle

In the first regular raid the player pans until most of the Home view is open ground. At 2m 47.4s, after the result, the village buildings are back in their opening positions. The second raid returns to that same position at 7m 29.8s. Matching the ground and buildings across both returns gives a scale ratio of 1.000 and a shift below a quarter of a pixel. Before the second raid, those features sat 12 pixels to the left and 105 pixels lower. Balloon Parade also returns at the same scale after a different Home pan. The friendly recording already starts the attack from the view it returns to, so it gives no way to distinguish camera behaviors. [Regular raid](https://archive.org/details/clash-of-clans-6-attacking-people-online-for-trophies) · [Balloon Parade](https://archive.org/details/clash-of-clans-10-balloon-parade) · [Camera measurements](../reference/hud/result-return-home.json)

![Two rows show the panned Home village before a regular attack and the returned Home village in the original game, previous web build and updated web build](screenshots/return-home-camera.webp)

The web panels use the same Town Hall 3 village, pan and zoom. At 1142 × 644 a tile spans 56.4 pixels, matching the regular recording's wall spacing. The previous build returns to the forest. The updated build brings the Town Hall back into view with the same zoom. Leaving a regular scout before deployment still restores the saved pan. The original village has a different layout. Record a matched save on 18.400.21 to establish where the Hall should land within the frame at different zoom levels. [Touch and camera checks](../tests/browser/result-return-home.spec.ts) · [Watch the web receipt through Town Hall selection](screenshots/result-return-home.mp4)

| Original return | Cloud frames per second, closing | Cloud frames per second, opening | Nearly stationary full cover |
| --- | ---: | ---: | ---: |
| Regular raid with Giants | 92 | 46 | 1.57 s |
| Friendly challenge | 106 | 53 | 1.13 s |
| Balloon Parade | 97 | 49 | 0.57 s |
| Meat Shield | 101 | 42 | 1.93 s |

The rates count **authored animation frames**. The recordings repeat some display frames. Compositing the pinned cloud artwork over the still result or Home view puts 1120–1142 artwork units across the 1142-pixel game area. The previous web transition used 1024. Regular results, own-village results and fixed-army lessons now close at 100 authored frames per second and open at 50. At this viewport the new crop spans 1135 units. The transition holds its fully painted frame for at least half a second while the village camera and terrain settle. That minimum reflects the quickest archived return. The longer waits vary by recording. [Source hashes, timing method and measurements](../reference/hud/result-return-home.json) · [Friendly challenge](https://archive.org/details/clash-of-clans-12-friendly-clan-challenges-home-base) · [Meat Shield](https://archive.org/details/clash-of-clans-17-meat-shield)

![Closing clouds in the original friendly challenge and the previous and updated browser cloud layers, all over the same result image](screenshots/result-cloud-comparison.webp)

Both web columns composite the browser's actual cloud layer over the same still from the original friendly result. At 5m 22.08s the edge of the cloud meets the Defeat ribbon. For that frame, the mean absolute RGB difference from the recording drops from 18.0 to 6.8 on a 0–255 scale. On the following illustrated frame it drops from 11.3 to 4.4. The measurement excludes 18 outer pixels horizontally and 12 vertically. Compression, emulator overlays and movement behind the clouds contribute to the remaining differences. These numbers describe the pictured cloud frames only. [Archive and measurement details](../reference/hud/result-return-home.json)

The web keeps the covered village from accepting taps or zoom shortcuts until the opening clip passes frame 31, where the measured mean cloud opacity exceeds 96%. The touch check taps the Town Hall while it is covered, then taps the same building after the clouds clear. The recording confirms the visible return. It contains no synchronized native touch trace establishing the first frame on which the original game accepts a tap. For sign-off, capture touches on the matched device during both a warm and a cold return, including the first successful selection and its sound. [Browser interaction check](../tests/browser/result-return-home.spec.ts)

**Home music across consecutive battles.** The regular recording begins during part 3 of the Classic Home theme. The first raid returns to part 1, the second to part 2. Before the friendly challenge, part 2 is playing and the return starts part 3. Meat Shield moves from part 1 to part 2. Comparing the recording with the original music files puts the beginning of the new track at 7m 27.717s on the second regular raid, 5m 23.131s on the friendly challenge and 2m 32.578s on Meat Shield. All three occur while the field is covered. Balloon Parade's audio provides no matching passage. [Source recordings and offsets](../reference/hud/result-return-home.json) · [Original music files](../reference/music/catalog.json)

Previously every completed battle sent the player back to the beginning of part 1. Classic Home now advances from the last part that actually played. An interrupted download or rejected playback cannot consume a part. The regular, friendly and lesson transitions request village music at the start of the opening clouds, while the screen is still covered. The half-second minimum covered interval, local decoding and audio output latency affect the audible onset. The 844 × 390 browser walkthrough includes the live game mix. The second Home track can be matched in the audio about 1.08 seconds after the first closing frame. The second regular raid in the archive gives about 1.06 seconds. These are different villages and outcomes. The target-device recording still needs to establish the exact offset. [Listen to the return and Town Hall selection](screenshots/result-return-home.mp4) · [Playlist checks](../tests/music.test.ts) · [Live transition check](../tests/browser/result-return-home.spec.ts)

### Finishing a guided Practice attack

Balloon Parade's recording shows 27 level-two Balloons, 100% destruction and an intact wall enclosure. A centered **Great job!** window offers another attempt without deployment steps. Cancel closes the question at approximately 2m 5.07s. The completed field remains visible until the result starts at 2m 7.07s. The same interval appears in Giant Smash, Meat Shield and Hog Rush. The web holds the completed field for two seconds after Cancel. Okay starts the same level with a fresh supplied army and the guide turned off. A player who skipped the guide or earned fewer than three stars proceeds directly to the result. [Balloon Parade](https://archive.org/details/clash-of-clans-10-balloon-parade) · [Giant Smash](https://archive.org/details/clash-of-clans-9-giant-smash) · [Meat Shield](https://archive.org/details/clash-of-clans-17-meat-shield) · [Hog Rush](https://archive.org/details/clash-of-clans-20-hog-rush)

In Giant Smash, the packaged combat loop matches the recorded audio through the Great job question and the exposed field after Cancel. The packaged victory music begins near 3m 30.970s as the result appears. Its onset is 3m 20.106s in Hog Rush and 2m 29.079s in Meat Shield. These times come from correlating the opening two seconds of the client track against mono audio sampled at 8 kHz. The web keeps combat music through the question and starts the result track on entry. Finishing still triggers victory haptics. The village’s Town Hall upgrade jingle has been removed from battle results. [Giant Smash](https://archive.org/details/clash-of-clans-9-giant-smash) · [Hog Rush](https://archive.org/details/clash-of-clans-20-hog-rush) · [Meat Shield](https://archive.org/details/clash-of-clans-17-meat-shield) · [Client music](../reference/music/catalog.json)

![Original and updated guided finish over the completed Balloon Parade battlefield](screenshots/practice-finish-question.webp)

In landscape Practice, the name and available loot sit over the upper-left ground, the village balances sit at the upper right and the three-star damage meter stays above the troop tray. On the recorded game area the Gold meter begins at approximately (960, 24), Overall Damage at (952, 443) and the used Balloon card at (142, 527). The web elements begin at (958, 24), (949, 443) and (146, 527). The timer remains available to assistive technology. The finished guide retains the client's yellow Exit Tutorial plate above End Battle while the input is blocked. The original and web cameras show different parts of the village. [Phone HUD artwork](../scripts/import-native-phone-raid.py) · [Practice field and result checks](../tests/browser/training-result.spec.ts)

![Original Balloon Parade, previous web and updated web at the same viewport with 27 level-two Balloons](screenshots/practice-result-comparison.webp)

The pinned `end_of_battle_screen_training` export places the occupied troop cards 104 units higher than on the ordinary loot result. Its Play Again control supplies the purple artwork. The original recording places that button on the left and Return Home on the right. The web displays the level name, the village balances, the centered expended cards and the two actions in those positions. The Archer and Wizard silhouettes use masks recovered from three recordings of different villages. [Pinned layout](../reference/hud/screen-layouts.jsonl) · [Foreground extraction](../scripts/import-practice-result-figures.py)

| Balloon Parade landmark | Original visible bounds, x / y / width / height | Updated web element, x / y / width / height |
| --- | --- | --- |
| Level-two Balloon card | 550 / 360 / 47 / 63 | 548 / 360 / 47 / 63 |
| Play Again | 385 / 456 / 174 / 77 | 384 / 455 / 174 / 80 |
| Return Home | 587 / 456 / 170 / 77 | 584 / 455 / 174 / 80 |

Bounds use the 1142 × 644 game area inside the emulator. The web boxes include the textures' transparent pixels. Both web builds use Balloon Parade and spend all 27 Balloons. The comparison accelerates structure damage and leaves the walls standing. The screenshot uses the original wallet values. The recording follows a guided finish, Cancel, the completed field, the result and Return Home. Browser checks also take Okay and Play Again, retry with the guide, rotate before returning and verify the Home army, balances and remaining map loot. [Watch the web finish](screenshots/practice-result-return.mp4) · [Result geometry and payment checks](../tests/browser/training-result.spec.ts) · [Guided and unguided retries](../tests/browser/practice-mode.spec.ts)

The result artwork settles toward the center for about one third of a second. Matching the photographed title and buttons against their final pose gives scales of 1.35 at 2m 7.20s, 1.16 at 2m 7.27s and 1.00 at 2m 7.40s. The recorded damage reads 17% at 2m 7.70s, 51% at 2m 7.90s and 100% at 2m 8.40s. The final star begins its glint after the count finishes. The timings come from the 2022 recording. The rear camera, button shading, audio alignment, network-dependent return and visibility rules for the pinned client's Watch Replay and Next Level controls still need a matching 18.400.21 device capture. [Animation measurements](../reference/hud/raid-result-motion.json)

### Completed raid replay

Supercell developer Jonas Collaros showed a completed replay with the defender’s available loot at the left, the attacker’s loot gained at the right, 90% total damage and two earned stars between them. The bottom strip lists the units used. In the 18.400.21 `end_of_replay_screen` export, the defender and attacker panels sit about 377 source units to either side of center. The three stars share y = −77 and their centers are just 31 units apart. This gives replay completion a different scoreboard from the large raised center star on an ordinary victory. [Supercell’s replay demonstration, slide 27](https://media.gdcvault.com/gdc2015/presentations/Collaros_Jonas_Clash%20of%20Clans.pdf#page=27) · [Pinned replay layout](../reference/hud/screen-layouts.jsonl)

![Completed replay in the original game, the previous web build and the updated web build](screenshots/completed-raid-replay.webp)

**What the player sees.** Reaching the end replaces the live enemy panel, clock and damage meter with two named columns over the final battlefield. The resource icons face inward. A row of three small stars sits below total damage, and the expended troops and spells sit below both armies. The dark unearned star and the seven award poses come from the replay clip’s eight frames at 24 fps. Reduced motion goes straight to the final pose. The live star announcement clears on the first completed frame so the damage and score stay visible. On a 1024 × 768 tablet, the web playback controls went from 197 to 56 pixels tall. On an 844 × 390 phone, the timeline, playback speeds and return button share one 56-pixel row. All replay actions keep a 44-pixel touch target. The narrow landscape and portrait layouts use more rows. [Replay artwork importer](../scripts/import-native-village-ui.py) · [Layout and source colors](../src/ui/replay-result.css)

| Recorded state | Defender column | Attacker column | Center and army |
| --- | --- | --- | --- |
| Maginot Line with 123 elixir storage free | 8,000 gold and 2,667 elixir remaining | 0 gold and 123 elixir gained | 50% damage, one earned star, three Wizards and eight level-9 Lightning Spells |
| Local Ladder loss with two trophies in the village | Opponent’s recorded trophy rating | Actual change of −2 | The recorded damage, stars and deployments |
| Same Ladder battle opened as a shared file | Same opponent rating | Shared army and the recorded trophy stake | Same battlefield and result |
| Practice battle with no deployments | Your village | Your army for an unnamed chief | 0%, three unearned stars and an empty expended army |

In the campaign example, the defender lost 5,333 elixir. Of that, 123 fit in the attacker’s storage and 5,210 overflowed. The score uses separate recorded values for each column. New local log entries keep the chief name from the attack. Earlier records without a name display “Your army.” Shared replay files omit the chief name. The Ladder opponent has a recorded rating and stake. The web game has no saved defender-side trophy transaction or clan badge for that opponent. [Result display](../src/ui/hud.ts) · [Local battle settlement](../src/game/model.ts) · [Shared file format](../src/game/replay-file.ts)

**Playing through the result.** The production recording opens the saved Maginot Line attack from Battle Log on an 844 × 390 phone viewport, plays through the last hit, rewinds, plays to completion again and returns to the same log entry. The browser tests also check both armies, resource balances, raid history and focus after playback. The four checked viewport sizes are 1024 × 768, 844 × 390, 568 × 320 and 320 × 568. [Watch the replay and return](screenshots/raid-replay-return.mp4) · [Campaign, Ladder, shared file and Practice checks](../tests/browser/replay-result.spec.ts)

**Next comparison.** Collect a continuous 18.400.21 phone recording from the Home Battle Log button through the first attack row, replay, completion, and return. Capture a clan opponent and a three-resource raid. Measure the native control positions, the last-hit-to-score delay, star sequencing and the first actionable log frame. The historical slide shows another army and camera, and the exported star clip provides pose timing only. The target-device capture is still needed for those comparisons. For the Battle Log itself, capture the empty state, a mix of victories and defeats, an unavailable replay and a scrolled return. The pinned `battle_log_2026` has a 59-frame timeline with named appearance, sound and idle states. [Pinned screen layout](../reference/hud/screen-layouts.jsonl)


### Battle Log and the return from a replay

The 18.400.21 client’s `attack_log_item_2025` frame is 871 × 201 source pixels. Two names and a versus label sit above the army wells on the left. The Replay, Stats and share controls sit below them. The result panel begins 66.4% of the way across the row. It has a dark reward column, three small stars, destruction and the age of the attack. The frame at upper left below shows the exported art before the client fills its text and army slots. The other three panels show a saved web attack. [Pinned Attack Log layout and text](../reference/hud/screen-layouts.jsonl) · [Artwork import](../scripts/import-native-attack-log.py)

![Authored client row, a saved web attack and the same phone Battle Log before and after](screenshots/attack-log.webp)

| Web viewport | Previous row height | Current row height | Previous Replay top | Current Replay top |
| --- | ---: | ---: | ---: | ---: |
| 1024 × 768 | 307 px | 207 px | 465 px | 261 px |
| 844 × 390 | 307 px | 181 px | 404 px | 206 px |
| 568 × 320 | 291 px | 146 px | 412 px | 175 px |
| 320 × 568 | 379 px | 173 px | 471 px | 184 px |

**Opening and reading an attack.** On both landscape phones the first Replay button is now fully visible when the log opens. Each row uses the source win or loss face and shows the saved stars, damage, opponent and credited resources or trophy change. A saved two-trophy Ladder loss still shows −2 after the chief changes name. A long army scrolls separately from the vertical history. The levels come from the saved attack and a missing recording carries its reason. Portrait rearranges the row to keep Replay, Stats and share at least 44 × 44 CSS pixels. The web checks cover all four sizes in Chromium, Firefox and WebKit. [Attack row checks](../tests/browser/attack-log.spec.ts)

**Opening Stats and returning.** The web Stats button expands the local battle receipt in the selected row. On the recorded Maginot Line attack, 123 elixir fit in storage and 5,210 overflowed. The production phone recording opens an older attack, expands Stats, watches the replay through the final hit, rewinds and returns. Returning restores the log’s scroll position and keyboard focus on that attack’s Replay button. Separate checks exercise preparing a campaign or Ladder rematch and opening a shared recording. [Phone recording](screenshots/raid-replay-return.mp4) · [Scroll and rotation checks](../tests/browser/replay-tools.spec.ts) · [Campaign rematch](../tests/browser/campaign-scout-army.spec.ts) · [Ladder rematch](../tests/browser/ladder.spec.ts)

**What remains to match.** The same client archive contains the tabbed `battle_log`, the 900 × 735 `battle_log_2025` shell and the 59-frame paged `battle_log_2026`. The selected shell, transition, first actionable frame and empty history need a recording from the target build and account. The published ranked-defense frame shows a different entry type. The web stores local attacks and receipts. Matching the original defense history, clan identities, avatars, sharing destination and full Stats screen needs examples of each screen and the corresponding game data. [Ranked defense example](https://akarigaming.com/new-base-th18-leo-rank-5k3-5k4-huyen-thoai-co-may-phong-dung-nham-clash-of-clans-2685.htm) · [Separate attack, defense and shell exports](../reference/hud/screen-layouts.jsonl)

### Watching an attack in progress

Two published gameplay frames show the defender and available loot at upper left and the attacker and loot gained at upper right. The Queen Walk frame shows 1m 26s remaining at 17% destruction and 2× playback. TRB Dima’s frame shows 1m 56s remaining at 13% and ½× playback. Both put the remaining time above the troops, the damage and red Replay label at lower right, and a context-specific exit at lower left. Both show a read-only remaining army along the lower edge. The lower web comparison follows a saved campaign attack at the same timestamp before and after changing the controls. [Queen Walk gameplay frame](https://gamingonphone.com/guides/clash-of-clans-queen-walk-guide-with-tips-and-tricks/) · [TRB Dima gameplay frame](https://pbs.twimg.com/ext_tw_video_thumb/2038062371436969984/pu/img/d-NuXt95nOpr4vqt.jpg) · [Current web playback](screenshots/raid-replay-return.mp4)

![Original live replay frames and the same web replay before and after at 41% destruction](screenshots/live-raid-replay.webp)

**What changed during playback.** The opponent and saved attacker name now occupy opposite upper corners. The available and gained loot update on every recorded hit. Lower down, the clock shows the time left in the recording, and the damage, stars and red Replay label sit together at the right. A shared recording uses the shared-army label. Practice and Ladder omit the currency columns. The live values follow the recording when the player scrubs in either direction. [Playback implementation](../src/ui/hud.ts) · [Phone recording](screenshots/raid-replay-return.mp4)

**One attack at three timestamps.** In the 844 × 390 Maginot Line recording the defender starts with 8,000 elixir. At 12 seconds the first storage hit has removed 2,666. The left column shows 5,334, the right column shows the 123 that fit in the attacker’s storage, and the damage reads 41%. Seeking back to the beginning restores 8,000 and zero. At the final hit the defender has 2,667 left and the total is 50%. Chromium, Firefox and WebKit exercise that seek and the four viewport sizes. [Live and final receipt checks](../tests/browser/replay-result.spec.ts) · [Countdown after rewind](../tests/browser/battle-clock-end.spec.ts)

**Army and playback controls.** “Troops Available” now lists the recorded army. A used spell or the last troop of its kind stays in its slot and turns gray. In the test attack, one of two Wizards deploys, the King uses his ability and the only Lightning Spell is cast at two seconds. Seeking past those actions shows one Wizard, a used ability and zero spells. Rewinding restores both Wizards, the ready King and the spell. The roster is read-only throughout. [Army and rewind checks](../tests/browser/replay-roster.spec.ts)

![Original and web army strips, followed by the same phone replay before and after](screenshots/replay-army-controls.webp)

**Where the controls land.** At 960 × 540 the centers of the web play and speed buttons are about (854, 497) and (921, 497). The painted green interiors in the Queen Walk frame center near (854, 495) and (918, 495). At 844 × 390 the compact controls use 69 pixels of height. The earlier toolbar used 100. Play, speed, return, the seek slider and Replay tools each retain a hit area of at least 44 × 44 pixels down to 320 pixels wide. In a short landscape viewport the army scrolls sideways. A taller tablet can place spells on a second row and fit more of the army across the first. [Published frame measurements](../reference/hud/live-replay.json) · [Original client exports](../reference/hud/screen-layouts.jsonl) · [HUD and responsive sizing](../src/ui/live-replay.css)

**Playback and return.** The green speed button cycles through 1×, 2×, 4× and ½×. The slider sits under the countdown. Tapping the red Replay label opens the event timeline, restart, individual speeds and file export. The completed score exposes those tools immediately. Back to log restores the entry that opened playback. The published examples show War Map or Return Home for their respective entry points. The target build still needs a recording of the full speed cycle, pressed artwork and return for each supported entry point. [Playback checks](../tests/browser/replay-tools.spec.ts) · [Phone recording](screenshots/raid-replay-return.mp4)

| Player action | Comparison to make |
| --- | --- |
| Open a local or shared replay | Capture the two clan identities and badges, starting army and first countdown frame. Repeat with a campaign, Ladder, shared file and practice attack on a matched client. |
| Watch the first deployment | Compare the precise remaining count, zero-count card appearance and first frame that shows damage. Check the read-only troop, spell and hero slots after a backward seek. |
| Pause and change speed | Compare the original pause and speed button bounds, pressed states, speed sequence and resumed clock. In the pinned HUD the pause registration point is 128 source units left of speed and half a source unit higher. Both share the same face. Pause switches its play and pause children, while speed fills its own text field. Verify the scale against a matched phone. [Replay control exports](../reference/hud/screen-layouts.jsonl) |
| Finish and return | Measure the delay from the last damaging hit to the completed score. Compare the final resources and stars, then the first actionable log frame and exact return position. |

### Town Hall idle and scouting

A level-14 Town Hall disappeared and then exploded in the background of a Home walkthrough. Its original 182-frame clip contains several actions. At 30 fps, frames 1–55 are dormant, 56 starts activation, 81 begins the armed idle, and 143–181 contain destruction. Playing the whole export on repeat made a healthy building appear destroyed about every six seconds.

![A healthy Town Hall previously disappeared during Home playback and now stays standing](screenshots/home-townhall-idle.webp)

The Home and scouting renderers now loop the dormant segment until the defense has a battle state. The regression checks every source frame for levels 12–17 twice, including the longer idle on level 12. The live field check samples a healthy level 14 at seven clock positions, including the previous blast and final frames. In a battle that activates the weapon, its recorded activation and attack still determine the displayed segment. [Original village art](../public/assets/village-native/townhall/graph.json) · [Source frame checks](../tests/native-battle-art.test.ts) · [Live Home regression](../tests/browser/townhall-tiers.spec.ts)

### Returning Home field taps

The original Classic Home screenshot leaves the village visible immediately to the left of Edit and Settings. At 956 × 440, the earlier web HUD placed three 44 px camera buttons across that area. On Home they are now available through **Settings → Village camera buttons**. The preference survives reload and village backup. The layout editor also provides these buttons. Pan, pinch, wheel and keyboard zoom work with the Home buttons hidden. [Original full-phone capture](https://clashofclans.inbox.supercell.com/lqe2co20rkhw/4MmuEwacattLD2Qhq1BVSm/445de862a05273c933fa49d5a6d4501c/old_hud_coc.PNG) · [Touch and preference regression](../tests/browser/home-camera-input.spec.ts)

![Original, previous and updated landscape controls with the same narrow-phone Cannon tap shown before and after](screenshots/returning-home-controls.webp)

At 320 × 640, a returning Town Hall 8 at (16, 22) has a level-seven Cannon at (24, 24). The projected tap rounds to (248, 426). Previously it landed on Center village and left the Cannon unselected. The same tap now opens its Info and Upgrade actions. Edit and Settings keep their 44 × 44 targets at (212, 335) and (264, 335) in this fixture. Portrait is a web adaptation. For landscape sign-off, repeat on a matched native village at both zoom limits and measure control pressed states, the first selected frame and the duration of the command-row entrance.

### Home resource display

The published Home screenshots show two long meters for Gold and Elixir, a shorter Dark Elixir meter, and Gems with a green plus on the left. The earlier web display used equal-width meters, a capacity caption over each amount, and a separate button on the right of every row. Both web columns below use the same local Town Hall 16 village and the balances printed in each original. The original villages’ exact capacities and camera positions are unknown. [Supercell’s full screenshot](https://clashofclans.inbox.supercell.com/lqe2co20rkhw/4MmuEwacattLD2Qhq1BVSm/445de862a05273c933fa49d5a6d4501c/old_hud_coc.PNG) · [March 2025 full screenshot](https://i.redd.it/zsrp5mkqypoe1.jpeg)

![The original game, earlier web build and updated web build show the same balances at two landscape phone sizes](screenshots/classic-home-wallet.webp)

| Currency icon at 956 × 440 | Original center | Earlier web center | Updated web center |
| --- | --- | --- | --- |
| Gold | (876.2, 21.3) | (910.0, 28.5) | (876.0, 21.5) |
| Elixir | (876.3, 56.3) | (910.0, 61.5) | (876.3, 56.4) |
| Dark Elixir | (877.0, 90.5) | (910.0, 94.5) | (876.8, 90.5) |
| Gems | (876.7, 123.7) | (910.0, 127.5) | (876.5, 123.7) |

**Layout and live balances.** The source has two top-right layouts. When Dark Elixir appears, the gem row moves down 58 source units. Its plus moves two units right. The web also supports an older save holding Dark Elixir below the ordinary Town Hall threshold. Tests compare icon and plus bounds with both original frames, check the printed light pixels of the balance text, and exercise empty, half-full and full storage. Counts refresh with spaces between thousands. [Phone measurements](../reference/hud/classic-home-frame.json) · [Classic scene placements](../reference/hud/screen-layouts.jsonl) · [Browser checks](../tests/browser/native-hud.spec.ts)

**Collection and input.** Each storage meter uses the original 200 fill states. The 25-frame resource credit animates the currency icon while the amount and its touch area stay in place. Reduced motion keeps it still. The native artwork has a capacity label that is absent in both idle reference frames. The web keeps capacity available in the storage shortcut’s description. Tapping a storage row still opens Treasure; the green gem plus opens the local gem-earning Achievements. The mobile screenshots also have a brighter highlight on the full Gold meter. Compare that highlight at the same rendering scale and over the same ground. A matched recording is needed for native tap destinations, the capacity label’s reveal, the timing of the flight into the counter, and the sound at credit. [Original artwork importer](../scripts/import-native-village-ui.py) · [Motion and collection](../tests/browser/visual-feedback.spec.ts) · [Treasure route](../tests/browser/treasure.spec.ts)

### Collecting from mines, pumps and drills

The pinned resource table names a separate field icon for gold, elixir and dark elixir. All three have ready and full artwork. The building table supplies an icon threshold for each level. The old web village showed a hand-drawn marker at 100 stored units for every producer. The current icons use the matching level and the producer’s internal capacity. A full village storage can still leave a ready producer on the field. Returning Home shows News beside Shop. The optional bulk Collect control appears with Village shortcuts. The older collection lesson reveals its action until the first successful harvest. [Target exports and per-level values](../reference/hud/collection-bubbles.json) · [Importer](../scripts/import-native-collection-bubbles.py)

| Level-one producer | First ready icon | Full icon |
| --- | ---: | ---: |
| Gold Mine | 6 gold | 1,000 gold |
| Elixir Collector | 6 elixir | 1,000 elixir |
| Dark Elixir Drill | 1 dark elixir | 160 dark elixir |

At 200 gold per hour a level-one mine reaches its ready threshold in 108 seconds from empty. The earlier universal threshold took 30 minutes. The first Gold Mine’s icon is now anchored to the measured opening view. The historical capture has a tile width of 62.5 px and puts the icon pivot approximately 45 px above the mine’s ground center. The after-image below uses a returning save with a stocked level-one mine. The original greeting dims the field. [Published original, figure 23](https://oulurepo.oulu.fi/bitstream/handle/10024/12454/nbnfioulu-201802131231.pdf?isAllowed=y&sequence=1)

![Gold Mine icon in the original, previous and updated games at the same tile scale, with six source icons and a two-mine collection example](screenshots/home-resource-collection.webp)

Tapping a field icon collects transferable units from producers of the same resource, including a mine below its own icon threshold. The packaged-build checks start with 150 and 8 gold, 1,000 elixir and 8 dark elixir. One gold tap credits 158 gold. The next two taps credit 1,000 elixir and 8 dark elixir. All three balances survive reload at 956 × 440, 852 × 393, 568 × 320 and 390 × 844 in Chromium and WebKit. A further regression covers a third mine with 5 gold, an upgrading mine, other currencies, and selection after the tap. The selected building’s explicit Collect command still targets that building. Compare that command on the native client, along with overlap between two icons, anchors at later building levels, bubble motion and sound timing. [Collection behavior history](https://clashofclans.fandom.com/wiki/Gold_Mine/Home_Village) · [Touch regressions](../tests/browser/village-collection.spec.ts)

A tap on a stocked building also collects that resource. A second tap on the drained building selects it. The building remains selectable in Edit mode or with a full wallet. Starting a supported producer upgrade transfers the amount that fits, empties that producer and leaves other producers alone. An invalid upgrade leaves the balance and the producer intact. A Hammer follows the same rule. Existing upgrades loaded from a save keep their recorded balances. [Gold Mine gameplay](https://clashofclans.fandom.com/wiki/Gold_Mine/Home_Village) · [Elixir Collector gameplay](https://clashofclans.fandom.com/wiki/Elixir_Collector/Home_Village) · [Dark Elixir Drill gameplay](https://clashofclans.fandom.com/wiki/Dark_Elixir_Drill) · [Upgrade accounting checks](../tests/collector-production.test.ts)

| Field feedback | Gold | Elixir | Dark elixir |
| --- | --- | --- | --- |
| Emission window | 150 ms | 200 ms | 200 ms |
| Particles per producer | 20 coins | 30 droplets | 30 droplets |
| Individual lifetime | 300–1,300 ms | 500–1,200 ms | 500–1,200 ms |
| Source art | One coin export | Ten pink variants | Ten dark variants |
| Amount color | `#f8f887` | `#e790e7` | `#c9b9f6` |

The world-space emitters stay over their producers as the player pans. The matching wallet counter and floating amount identify what was credited. A screen reader receives the successful field total. Storage-limit messages remain visible. Reduced motion retains the credit and amount while suppressing particles. Record a same-level mine, pump and drill at the same zoom to measure maximum height, spread, bounce, fade and the frame of the wallet update. The two elixir rows also name Sirius effects. Which renderer the original device chooses remains open. [Source effects and timelines](../reference/hud/collection-effects.json) · [Particle and wallet checks](../tests/browser/visual-feedback.spec.ts)

### Selected Cannon on a returning village

A July 2017 capture shows a level 7 Home Village Cannon with two actions along the bottom. The current build draws its two plates and emblems from the English target client’s `iphone_buildingbutton_info` and `iphone_buildingbutton_upgrade` exports. The title and price are live text. Both web builds use the same saved village with another Cannon already geared, which leaves two primary actions on the selected Cannon. An eligible Cannon adds Gear Up with its own original plate and price. Four green arrows and the two-line name follow the selected Cannon while the action row stays on screen during a pan. The physical camera, buildings and balances differ between villages. Compare the two controls at the same screen size. [Original gameplay capture](https://a-afandi.blogspot.com/2017/07/cara-upgrade-gear-up-cannon-to-double-clash-of-clans-town-hall.html) · [Frame, source digest and fit](../reference/hud/selected-cannon.json)

| At 960 × 540 | Original reference | Earlier web | Updated web |
| --- | --- | --- | --- |
| Info center | 428.2, 473.2 | 364.4, 252.5 | 427.4, 473.2 |
| Upgrade center | 533.5, 473.2 | 521.6, 252.5 | 532.7, 473.2 |
| Info plate size | About 98 × 98 px | 41 × 59 px | 98.3 × 97.6 px |
| Title ink, “Cannon (Level 7)” | 218 × 19 px | Name and level on separate lines | 218 × 19 px |

![Original, earlier and updated Cannon selection with the web upgrade review](screenshots/selected-cannon-controls.webp)

| Player action | Behavior checked | Remaining comparison |
| --- | --- | --- |
| Select → Info → Back | The same Cannon stays selected and Info regains keyboard focus. The bottom menu stays fixed as the player pans. | The separate Info panel now has a 2024 full-frame comparison below. Record its page transition, preview and Back on 18.400.21. |
| Select → Upgrade → Close | The review shows the next level, hitpoint and damage increases, price and build duration. Closing it keeps the gold and builder count and returns focus to Upgrade. | Compare the target client’s review dimensions, stat bar lengths, resource formatting, pressed face, entry motion and sound. |
| Confirm the cost or decline a shortfall | One successful payment starts one timer and takes one builder. The new state survives reload. A cancelled gem offer returns to the same level’s review. The mounted Cannon keeps its native size as its next level loads. | Compare the pressed states with a full builder queue, held magic items, an eligible Gear Up and the first completed-upgrade frame. The captured 2017 cost was 400,000 gold. The pinned client charges 160,000 for level 8. |

Move and Close are available under More Cannon actions in the web build. Direct touch movement, command order in each alternate mode and the first frame after a mode switch still need full-screen recordings from the target client. Other buildings still use their existing selection cards. Verify an Archer Tower, a Gold Mine and a Town Hall as distinct next cases because each exposes different actions. [2024 Cannon Info reference](https://www.sportskeeda.com/esports/cannon-clash-clans-modes-best-uses) · [Browser regression](../tests/browser/cannon-selection.spec.ts)

### Cannon Info and upgrade from the village

Open Info on an idle level-seven Cannon. The August 2024 image shows the facing of the barrel, three Barbarians, five visible stat tiles, a level progress bar and three footer controls. The target client’s `info_screen_new` export identifies the building video frame, stat area, page switcher, magic-item button, upgrade button, timer and close button. At the original aspect ratio the web panel keeps all six measured regions on screen. Portrait stacks the preview above the stats and keeps the footer visible. [Original image](https://staticg.sportskeeda.com/editor/2024/08/3f5ed-17242353714357-1920.jpg) · [Article](https://www.sportskeeda.com/esports/cannon-clash-clans-modes-best-uses) · [Original rectangles and source digest](../reference/hud/cannon-info.json) · [Source client layout](../reference/hud/screen-layouts.jsonl)

| Region at 960 × 540 | Original bounds (x, y, width, height) | Production bounds | Largest edge difference |
| --- | --- | --- | --- |
| Info frame | 75, 15, 791, 512 | 75.5, 15, 791, 512 | 0.5 px |
| Grass preview | 82, 86, 350, 425 | 82.5, 86, 350, 425 | 0.5 px |
| Stats panel | 438, 86, 418, 345 | 438.5, 86, 418, 344.7 | 0.5 px |
| Hammer | 439, 437, 139, 70 | 439.3, 436.9, 138.7, 69.6 | 0.5 px |
| Gold upgrade | 583, 437, 155, 70 | 583.5, 436.9, 153.7, 69.6 | 0.8 px |
| Upgrade time | 742, 437, 114, 70 | 742.7, 436.9, 112.8, 69.6 | 0.7 px |

The painted source edges can be read to about two pixels. These measurements cover the control boundaries. Interior artwork, ink and motion have their own comparisons.

![Original, updated and earlier Cannon Info with compact landscape and portrait views](screenshots/cannon-info-comparison.webp)

A nine-second production recording follows the player from the selected Cannon into Info, across both pages and back to the village. [Watch the walkthrough](screenshots/cannon-info-walkthrough.mp4)

| Player action | Verified behavior | Remaining comparison |
| --- | --- | --- |
| Tap Info | The default page shows 730 hitpoints, 40 damage per second, nine tiles of range, Single Target and Ground. The level bar shows 7 of 21. The web uses the selected level and geared state to choose the barrel and stat values. | Capture the same state at the same zoom on 18.400.21. Measure text baselines, tile bevels, turf, health bar, HUD dimming and frame edges. |
| Watch the preview | The display uses the selected Cannon mesh at a forward angle, the native Barbarian’s 16 run frames and 22 attack frames at 24 fps, and the weapon’s attack interval. Reduced motion holds a still frame. Viewing the demonstration preserves the army, Cannon hitpoints, builder count and gold. | Record the native opening frame, spawn paths, recoil, projectile travel, contact timing and restart. The playback is reconstructed from the source art and a still. |
| Change pages and return | Tap the sword or text icon, swipe the stat area or use the arrow keys on the page controls. Details keeps the original description and the current and next level comparison. Close returns to the same Cannon. Reopening starts on Stats. | The published image shows only the default page. Compare the description page’s content, native paging gesture, transition and return focus. |
| Use the footer | A disabled Hammer, an affordable upgrade and the duration are all visible on entry. A missing-gold offer can be dismissed back to the same page. A held Hammer asks for confirmation before consumption. A paid upgrade starts one builder timer and survives reload. A finished upgrade updates the level, barrel and progress bar. | Record the first tap on an owned Hammer, a full builder queue, a running upgrade, a Town Hall gate and a max-level Cannon. The historic image shows 240,000 gold and 7h. The target economy gives 160,000 gold and 3h. |

The packaged-build check selects the Cannon directly from the village at 320 × 640, 390 × 844, 568 × 320, 844 × 390, 956 × 440 and 960 × 540. It opens both Info pages, closes and reopens the screen, pays for an upgrade and verifies the saved gold balance after reload. [Returning Home input comparison](#returning-home-field-taps)

The landscape reference gives an outside rectangle of approximately 791 × 512 pixels at 960 × 540. The earlier web dialog measured 820 × 520 and showed the header and comparison table, with the footer below the fold. Keep the per-control rectangles alongside the paired images so later changes can be checked against the same frame. [Touch and geometry tests](../tests/browser/cannon-selection.spec.ts) · [Level and timer regression](../tests/browser/cannon-art.spec.ts)

### Classic scenery and Home camera

Supercell’s Classic Home capture contains two independent rows of consecutive wall caps. Their source-pixel steps are (24.77, −18.60) and (24.76, 18.54). Across a full ground tile this gives approximately 16.5 × 12.4 px on a 956 × 440 viewport. In the earlier web build, zooming out stopped at 18.92 px wide. The same village now reaches 16.5 px through a two-finger pinch and still accepts a Town Hall tap. A line of six walls in the web comparison spans five diagonal steps. The original and web villages have different layouts and wall levels. [Original frame and measurement method](../reference/hud/returning-home-camera.json) · [Pinch and selection test](../tests/browser/home-camera-input.spec.ts)

![Original wall spacing, previous web limit and updated web limit rendered at the same enlargement](screenshots/returning-home-camera-range.webp)

The returning web camera still enters at 35.51 px per tile at this viewport. The published frame does not identify the original entry zoom or either native limit. The next camera recording needs the target build, a known arrangement of buildings, the visible shoreline, both pinch endpoints and a return from a raid.

The original Home field, forest, waterfall and beach now render together behind the village. For the next comparison, place the same Hall, mine and two distant trees on screen in the original and web builds. At entry, minimum zoom and maximum zoom, measure the Hall’s ground contact, tile width and height, distances to the HUD, and which parts of the shore remain visible. Pan to each edge and repeat a pinch around the mine. The field now displays each 56 × 42 source tile as 64 × 48 world units. The grid, placement previews, unit ground positions and tap coordinates use the same angle in Home, practice and raids. Capture the water at rest and after a pan to establish animation timing. [Scenery source](../reference/scenery/classic.json) · [Terrain and camera](TERRAIN-CAMERA.md)

![Earlier implementations showing the scenery replacement and its wider view on the former 2:1 grid](screenshots/classic-village.webp)

Both earlier frames below show the same fresh web village at 844 × 390, after the three greeting lines. In those builds the Town Hall stays centered while the mine and Castle move farther apart vertically. The buildings retain their sprite proportions. Compare this view with the same original-device frame to resolve the absolute zoom, sprite scale and precise camera position.

![Earlier and current web Home Village with original tile locations at both projections](screenshots/classic-field-projection.webp)

## Shared layout, typography and input

- On landscape phones, align the original and web captures by viewport, safe area, scenery, language and progression. Establish the logical UI scale from at least two widely separated fixed controls. An atlas pixel, scene unit and CSS pixel can have different sizes. Fit the same transform to an independent third control and report the residual in screen pixels.
- Compare the whole control, including face, label baseline, stroke, shadow, icon crop, hit area and pressed state. Check long building names, large resource counts, locked controls, disabled costs, capped storage and countdowns crossing a minute. Use the bundled text-field metadata and English strings where they exist.
- For each page record the opener, the default selection, the first useful action and every destination on confirm, cancel and Back. Check where scrolling, selected items and the camera resume. Test taps on the edge of a button, a scroll that begins on a card, and an interrupted press.
- For transitions record the last interactive frame on the way out, the first visible frame on the way in and the first accepted input. Check the sound onset, pressed feedback, screen dimming, HUD reveal and any cloud cover against the same event. On compact screens keep essential targets reachable. Keyboard navigation and reduced motion are web adaptations with their own checks.

## Village, Shop and building

| Player state | Native evidence to start with | Work and acceptance |
| --- | --- | --- |
| Cold launch, village entry and resume | Fresh Home layout and opening mission delay fields | Record the first visible village frame, first usable input and each HUD reveal. Compare cold and warm starts. Returning to an existing village must recover its selection and progress according to the observed flow. |
| Guide, Goblin and tutorial actions | `tutorial_friendly`, `tutorial_friendly_scared`, `tutorial_enemy`, opening rows | Capture each speaker, side, bubble, line wrap, dimmed area, enabled target and cue. During Cannon placement a touch in the world must actually place the building. Verify defense, repair and Wizard grant once across reload. |
| Idle Home and resource HUD | `ui_top_left`, `ui_top_right`, `ui_bottom_left`, `ui_bottom_right` | Match initial camera, building scale, collect bubbles, counts, shield, builder occupancy, button grouping and unlock visibility. In the bottom-right source group, Settings and Edit share the same horizontal origin and sit above Shop. Check all three against a phone capture. |
| Selected building, placement and move | Home layout, `village_object_info`, building and obstacle footprints | Compare name/level, ranges, valid and blocked cells, occlusion under the finger, confirm/cancel offsets and edge pan. A failed placement leaves balances and builders unchanged. Check purchased buildings, existing buildings, a run of walls and an obstacle. |
| Shop `shop` | `shop2`, `iphone_shop2`, `iphone5_shop2`, `shop_category`, `shop2_item` | Record entry tab, category order, scrolling direction, number of visible cards and world visibility. Verify the Cannon card in affordable, capped-count and locked states. Compare title, information button, preview, available count, timer, currency and price with the named slots. |
| Building details `info` and Town Hall `progression` | `info_screen_new` and its Town Hall information, portrait and upgrade slots | Compare current and next level, health and damage units, max level, price, builder time and prerequisites. Check select → Info → Upgrade → village and the navigation after declining. Verify which portions of the web progression view have an original counterpart. |
| Builder menu `builders` and village building list `buildings` | Opening mission 13, existing builder suggestion data | Compare a free builder, one busy builder, all busy and a completed job. Tap a suggestion and check world focus and action availability. Verify which list the original opens from the builder counter. Keep keyboard-only building selection reachable independently. |
| Edit mode, layouts `layouts` and merging `merge-confirm` | `layouts_window`, `layouts_content`, source merge costs | Select, move, undo, save, switch layout and cancel. Confirm the active layout and camera survive a return. For a merge, identify both buildings and verify preview, cost and cancellation. Obtain the defense-specific confirmation capture before choosing a popup skin. |
| Resource shortfall `shortfall` and packs `treasure` | `pop_up_gem_purchase_new`, Shop currency slots and pinned gem prices | Capture enough, insufficient and exactly sufficient gems. Match the displayed shortfall and the resulting item or job. Cancel returns to the initiating screen. A purchase repeated after a slow response can debit only once. |
| Treasury `treasury` and Star Bonus `star-bonus` | `treasury_window`, `treasury_resources_content`, `starbonus_info_popup` | Cover ruined Castle, rebuilt Castle, empty, partial and overflowing collection. Compare availability, amounts in each store, target of the collection animation and the next bonus timer. |

## Army and progression

| Player state | Native evidence to start with | Work and acceptance |
| --- | --- | --- |
| Army overview and editor `army` | `training_screen_2025`, `iphone_training_screen`, `content_army_2025`, `edit_army_content_2024`, `train_item_2025`, `army_training_troop_2025` | Compare the overview, editing, troop/spell capacity, selected tab and primary Attack action for empty and full armies. The source distinguishes default/wide and editing scroll regions. Check which shows at the target aspect ratio, card size and the result of tapping or holding a portrait. |
| Troop and spell pages `troop-info`, `spell-info` | `troop_info` includes distinct character, spell and Clan Castle spell slots | Check portrait crop, level badge, stats, labels, upgrade eligibility and Back to the same roster card. Run a locked troop, an unlocked troop, a boosted troop and a spell with a duration. |
| Saved armies `army-presets`, recipes `cookbook`, apply confirmation `recipe-confirm` | `content_army_presets_2025`, `army_preset_item_2025`, `army_preset_item_empty_2025`, `army_preset_item_community`, recipe records | Cover an empty preset, save, equip, rename and over-capacity or partly locked composition. Check order of units, quantities and that cancellation preserves the current army. Compare the Cookbook tab and the selected recipe with the same Town Hall and recipe availability. |
| Laboratory `research` | `new_research_screen_2`, `research_content_2` | The picker, level review, active timer, gem Finish, Book, Hammer and busy-job confirmations are playable. Verify the payment transition on the pinned client and capture natural completion and the optional second researcher. |
| Hero Hall `heroes`, Hero’s Journey `journey`, equipment `blacksmith` | `blacksmith_inventory_popup` names resources, scroll area and close. Hero and journey entry still need device evidence. | Check locked and recruited heroes, active roster slots, equipment equipped in each slot, insufficient ore and an upgrade. Trace switching heroes and backing out to the same hero. Compare the exact point when a journey reward becomes claimable. |
| Pets `pets`, Helper Hut `helpers`, Crafting Station `crafting` | `pet_hero_assign_window_03`, building-specific data and menus | Assign, replace and clear a pet. Assign a helper to a live job, observe its cooldown, then reopen. Select an available crafting option and test a locked one. Match availability, confirmation, progress display and home-building feedback individually. |
| Magic items `magic-items`, trader `trader`, Epic Equipment `trader-equipment` | `magic_item_selection`, item, trader and equipment data | Capture empty inventory, at capacity, use, sale, valid purchase and unavailable purchase. Compare prices and item order at the same offer rotation. Verify count, effect and currency once after returning home. |
| Early challenges `starter` and achievements `achievements` | Opening progression and `window_achievements` | Capture locked, in progress, claimable and claimed states. Match order, progress bar, reward badge, collection feedback and where the player returns. Distinguish account progression from village state when choosing a reference account. |

## Attack, battle and return

| Player state | Native evidence to start with | Work and acceptance |
| --- | --- | --- |
| Attack entry, Single Player and map `campaign` | `hud_button_fight`, `attack_menu_2025`, `content_singleplayer_2025`, four hotspot states and 90 NPC coordinates | Record the very first screen after tapping Attack on fresh and developed accounts. Compare mode order and selected mode, map extent, marker faces, stars, labels, initial scroll and selected-village affordance. Check Payback, a locked neighbor and a distant completed village. Relocate the web list and local-mode shortcuts where they displace the primary action. |
| Village scouting `campaign-scout`, ordinary opponent search and Practice | Native village layouts, Practice lesson data and visit HUD exports | Compare initial center/zoom, available loot, timer, defense inspection and start/cancel controls. Check normal search, next opponent when allowed, exit before deployment, a locked target and a Practice target with a fixed army. Track local opponent substitution separately from native opponent availability. |
| Practice cargo `practice-cargo` | Local simulation and the captured reinforcement/army overview for comparison | Check quantity, capacity, selection, use in exactly one Practice fight and return to the original loadout. Record this local control as an extension unless the same native entry is observed. |
| Deployment, active battle and guided Practice | `attack_menu` names a scrolling item area, hero slots and a next-match slot. Battle and Practice sources supply the actors and rules. | Compare tray one- and two-row arrangements where observed, selected unit, empty stack, spell radius, ability activation, illegal placement, long press and drag. In Giant Smash, try the wrong unit and wrong tile before the prescribed Giant and Wall Breaker. |
| Combat events | NPC and troop records, attack and damage timelines, `attack_time` | For the same deployment record first target, walk to range, wind-up, projectile release, impact, damage, retarget and destruction. Compare smoke, sound and health bars to the event that causes them. Check the exact trigger for each star and when attacking becomes impossible. |
| End battle confirmation `surrender` | [Original frame, English copy and tested exits](#leaving-a-live-battle) | Compare the multiplayer zero-star warning, first-star change and final press on the target phone. Verify the timing and sound through the result and Return Home. |
| Win, defeat and Practice result | `end_of_battle_screen`, `end_of_battle_screen_training` | Compare star sequence, ribbon title, damage, available loot rows, troops used and the primary Home action. The source places the outer stars roughly 123 scene units to either side of center and the middle star about 43 units higher. Use the appropriate parent scale before comparing device pixels. |
| Battle log `battle-log`, replay, replay end and return | `battle_log_2026`, `replay_hud`, `end_of_replay_screen` | Compare row order, summary, replay entry, transport, speed, pause and return. Watch one victory and one defeat through completion. Match the same battle events and final score. Seeking, reopening and replay completion must leave village rewards unchanged. |

## Global and web-specific screens

| Player state | Native evidence to start with | Work and acceptance |
| --- | --- | --- |
| Settings `settings` | `settings`, `settings_window`, `settings_content` | Check title, groups, language-dependent wrapping, sound and music switches, and the separate close/back targets. Check opening Settings, changing sound, returning to Home and reloading. Retain web-only display and accessibility preferences in a clearly reachable place. |
| Help `help` and backup confirmation `import-confirm` | Native help and settings entry points require a device capture. Backup replacement is a web workflow. | Check discoverability, the close destination and focus. Preview a replacement in a disposable profile, cancel and verify the same village and settings scroll position. Keep recovery actions out of the ordinary attack path. |
| Alerts, errors and overlays | `popup_template_buildingblocks`, `pop_up_window_ok_close` and the actual screen that raises the message | Exercise insufficient funds, duplicate input, invalid tile, unavailable troop and full storage at the originating control. Check stacking with panels, where the explanation appears, its duration and the state after dismissal. Also check loading, empty, interrupted and recovered states of the underlying page. |

## Review order and evidence

1. Record a native and a web opening through Payback. Align the Town Hall, first Cannon placement, Goblin arrival, Wizard selection and first impact. A disagreement in the map or unit type comes before differences in button shading.
2. Record an ordinary returning-player raid and a building purchase using the same army and village state wherever possible. Extract Home, Shop, Army, Attack, scout, deployment, results and Home again from this continuous run so transitions and return destinations are measurable.
3. Repeat the conditional screens with early, middle and developed villages. For each row record build/device, entry gesture, save conditions, stable frame, first differing event, and the consequence for the player. Keep native comparisons traceable even when a UI source export has been identified.
4. For a static difference, report the position or size in pixels at the matched viewport. For a motion difference, report the frame and elapsed milliseconds. For a rules difference, report the tile, state transition, counter or balance. Retain a regression that fails on that specific difference once it is fixed.
