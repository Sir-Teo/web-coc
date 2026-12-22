# Starter Challenges

The live game gives Town Halls 2 to 6 a free reward track, which the wiki calls the [Starter Challenges](https://clashofclans.fandom.com/wiki/Starter_Challenges) (revision 615217, read through the MediaWiki API on October 6, 2026) and the client titles the **Starter Pass**. Completing challenges earns points, and points unlock 26 reward tiers that can be claimed at any time. It is not time-limited: it ends when the Town Hall reaches 7, and then every tier not yet claimed is granted, even if its points were never earned. The pass first appears after the Town Hall 2 upgrade completes. [Supercell’s original release notes](https://supercell.com/en/games/clashofclans/blog/release-notes/full-patch-notes-th14-update/)

## Source

`python3 scripts/import-native-starter-challenges.py` reads the pinned client's tables into `reference/starter-challenges/catalog.json`; `--check` verifies it reproduces.

- `logic/starter_pass.csv` lists the 60 challenges in order, each with the Town Hall that reveals it (`TownHallUnlock`, one below the Town Hall named in the task: TH2 tasks read 1). Its first 26 rows also carry the tiers: `TierScores`, `RewardType` and `RewardAmount`.
- `logic/starter_pass_tasks.csv` gives each challenge's type and how its progress counts (`Best` or `Accumulative`), its points (`Score`), its targets (`Quantity`, `Quantity2`) and its subject (`Data1`: a building, troop or resource).
- `localization/texts.csv` gives the titles and descriptions, with the client's `<num>`, `<num2>` and `<building>` filled in. Building names come from their `TID` in `logic/buildings.csv`.
- The panel's title is the client's own "Starter Pass", with its line "Starter Pass ends when you reach Town Hall 7".

The 60 challenges are worth 5,600 points, as the wiki states. The tiers run from 100 to 5,000 points and pay Gold, Elixir, Gems and magic items, ending with a Book of Building. The client pays 250,000 Gold and 250,000 Elixir at 3,000 and 3,200 points, where the wiki's table says 200,000; this game follows the client.

## Supplied Android package

Run `python3 scripts/import-apk-starter-pass.py "$APK" --check` to verify the
[19.32.20 display records and hashes](../reference/starter-challenges/ui-19.json).
Omit `--check` to regenerate the images and the record. For this importer,
Python 3.12 with the macOS Pillow 11.3.0 wheel and the remaining dependencies
from `scripts/native_art/requirements.txt` reproduced all 21 PNGs and the
manifest byte for byte. Use an isolated environment for this version.
PNG compression can change the hashes even when all pixels match.

- The package places `button_battle_pass` beside Battle in `ui_bottom_left_02`.
  The web village uses the silver frame of `hud_button_seasonpass` for the free
  track. In narrow portrait layouts it sits below Battle to clear Edit.
  Awards remains a second entry point. The profile and dialog reuse the
  silver frame of `hud_icon_season_pass` for the pass emblem.
- In `ui/sc/goldpass_ui.sc`, `sp_reward_component` supplies a 250 × 270 slot,
  the reward frame, claim button, reward name and checkmark. Its quantity
  plate scales from 100 × 30 to 120 × 36 and sits at (0, 14.75). The text
  starts 26.7 units into the unscaled plate to clear the package icon.
- The shared `ui/seasonpass/seasonpass_rewards_view.json` declares a
  horizontal scroll area with left and right buttons. The button timeline
  names three states, `check`, `drop` and `trophy`. The progress bar uses a
  20-unit track with a one-unit inset for the fill. The left frame of
  `gp_current_points` supplies the points badge.
- The web game uses these shared components for its single free track. The
  APK does not establish which screen a live Starter Pass uses. On the web,
  each arrow reveals the nearest tier beyond the visible edge. A check
  indicates a claimable reward, a drop indicates missing points and the
  trophy covers other states. The tier selector, focus rules and these
  mappings are local decisions. Android launch still stops during native
  loading before the pass can be observed.
- `logic/resources.csv` names the Gold, Elixir and Gems icons. The task table
  matches the pinned task file byte for byte. Its 60 mapped tasks share 48
  distinct icons on a single sheet rendered at import time.
- `logic/starter_pass.csv` in 19.32.20 contains only headers. The 18.400.21
  catalog still supplies reveal levels and all 26 payouts. The unassigned
  rows `TH5_Home_UpgradeElixir`, `Daily_Battle` and `Daily_Donate` do not
  contribute points.

`tests/browser/starter-hud.spec.ts` checks touch access, claim counts, return
focus, the Town Hall range and the full set of task icons.
`tests/browser/starter-pass-iteration.spec.ts` checks button states, changes
to storage, horizontal scrolling, rotation and the fit of the 1,000,000
quantity on the package plate.

## How progress counts

Each Town Hall reveals its challenges, and revealed challenges never expire. A challenge is done when its progress reaches its quantity, and its points count from then on. The table names no prerequisites, so every challenge of a revealed Town Hall shows at once; the wiki says some are revealed by completing others.

| Type                                                                    | Counted from                                                                                                                      |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Upgrade Building (24)                                                   | The village: how many buildings of the kind stand at the level or above.                                                          |
| Repair Clan Castle                                                      | Whether a Clan Castle stands.                                                                                                     |
| Claim Achievements                                                      | Achievement tiers claimed.                                                                                                        |
| Single Player stars                                                     | Stars on the Goblin campaign map, as the achievements count them.                                                                 |
| Start building upgrades, research, wall upgrades, obstacles, collection | Each one as it happens, after the challenge is revealed.                                                                          |
| Loot (total)                                                            | Gold and Elixir looted in campaign raids and regular battles, before storage limits.                                                                  |
| Loot in a single battle                                                 | Unavailable. The target is 250,000 Gold. Eligible local opponents before the pass ends hold at most 200,000. |
| Multiplayer stars, ruins, deployed housing, stars with a troop          | Regular battles and Ladder matches, as for multiplayer achievements.                                           |

The four clan challenges remain unavailable (join a clan, request reinforcements, donate troops and spells). Speedy Stars counts stars earned in live regular battles or Ladder matches before 60 seconds of combat simulation time, with progress awarded at settlement. Scouting, Campaign, Practice, and existing recordings give no Speedy Stars progress.

The two Practice Mode ones ("Win 3x/9x total Stars from Practice Levels") count the best stars on each [Practice level](PRACTICE-MODE.md).

They only cost points, since Town Hall 7 grants every tier anyway.

## Rewards

A tier can be claimed once its points are earned. Gold and Elixir need room in the storages for the whole amount ("Storage Full" otherwise). Gems are added, and a magic item beyond its limit is sold for its gems, as the Trader does. When the Town Hall goes from 6 to 7, every unclaimed tier is paid: resources up to the storages' room, items sold when there is none. A balance already above the room is never lowered, and a village already past Town Hall 7 never sees the Starter Pass.

The Awards button's badge counts claimable tiers with the achievements, and the profile shows a Starter Pass card (points, claimed/ready tiers and a Challenges button) while it runs. The active panel distinguishes the 5,000-point final reward threshold from the actual total earned (up to 5,125 points from the 55 supported challenges), and lists all 26 reward tiers and revealed challenges by Town Hall, done ones last. The track scrolls sideways with a direct reward-tier selector and Find ready reward action; each challenge group is also reachable by selector. A tier shows its exact reward, point or storage requirement, current room, and whether an item will be kept or sold for gems. The Claim action rechecks that displayed payout, records the actual receipt, and retains the tile's position/focus. Storage and item capacity changes patch the mounted controls. The reward and challenge controls are thumb-sized. When Town Hall 7 finishes while the page is open, the final receipt records the actual remaining tiers granted, including resource amounts that did not fit and the gems from item sales. The profile entry then disappears. An already-ended or older imported village never receives the grant a second time. The receipt and explicit payout review are local UI choices, not documented native-client behavior. Whole-unit resource grants leave fractional room below one unit unused.

## Saves

`starter` holds the counted progress by challenge, the claimed tier indices and, once Town Hall 7 is reached, `ended`. Validation rejects unknown challenges, negative or fractional counts, unknown or repeated tiers.

## First visit and reward review

The [mission export](../reference/campaign/opening-raid-19.json) records a
downward arrow at the village pass launcher, followed by an upward arrow at
`UI:Popup.tab1` in the battle pass screen. Run
`python3 scripts/import-apk-opening-raid.py "$APK" --check` to verify both.
The APK calls the second mission `starter challenge rewards`.

New guided villages see the launcher hint after the Builder prompt clears.
Opening the pass from either entry shows Challenges and highlights Rewards.
Closing before selecting Rewards keeps that hint for the next visit, even
after reload. Later visits open Rewards. This ordering and dismissal policy
are local choices. The offline village has no live season activation flag.
Skipped and existing villages retain direct access to Rewards. At Town Hall
7 the hints expire and the automatic grant receipt replaces the tabs.

When the Town Hall upgrade finishes offline, automatic rewards use storage
available at its deadline. Earlier jobs and jobs finishing at the same
instant count before payout. Later jobs cannot recover overflow. The tie
rule is a local choice. Reordering buildings in a save leaves the receipt
unchanged. Every grant uses the actual balance after the preceding grant.

The keyboard arrows switch tabs. Ordinary tab switches retain the task and
reward controls and the horizontal reward position. Idle ticks skip the
challenge and reward calculations. A claim always checks current points,
storage space and item conversion again.

## Tests

`tests/starter-challenges.test.ts` checks:

- the client totals, and the subjects every challenge names;
- that each Town Hall reveals its set;
- building progress read from the village;
- upgrade and collection counting;
- campaign loot against ladder-only multiplayer counts, including the Archers challenge;
- tier claims, the full-storage refusal and the Town Hall 7 grant;
- that a Town Hall 8 village gets nothing and keeps its balance;
- save validation.

`tests/browser/starter-challenges.spec.ts` runs at 390 and 1440 px. It opens the panel from Awards, claims a tier and checks the touch-sized Claim button, the sideways track and the page's own width. `achievements.spec.ts` now counts Starter Pass tiers in the Awards badge.

The [Starter Pass page audit](history/UI-PAGE-ITERATIONS.md#34--starter-pass)
checks all reward and challenge states, navigation and completion behavior.
