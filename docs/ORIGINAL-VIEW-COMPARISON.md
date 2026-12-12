# Clash of Clans reference comparison

## Home Village reference selected for this review

Supercell's [8 October 2026 interface article](https://supercell.com/en/games/clashofclans/blog/news/weve-revamped-the-clash-of-clans-user-interface/)
contains a [redesigned Home Village](https://clashofclans.inbox.supercell.com/lqe2co20rkhw/5isEdww9TZYgClyfbnrLdv/cb486532b84c6030adf7d23399e87cea/New_HUD.PNG)
and the previous version. The article includes 14 inline images, one of
which repeats the filter example. The [15 October follow-up](https://supercell.com/en/games/clashofclans/blog/news/a-word-on-the-new-home-village-screen/)
discusses the released interface and subsequent feedback. The design selected
for comparison is the October redesign. Neither article establishes the
exact version of the installed client that produced each screenshot.

| Area | Published reference | Current browser game |
| --- | --- | --- |
| Home | The two main actions are Battle and Build. | The two existing corner buttons now read Battle and Build. The local map and construction icons are unchanged. |
| Battle | Army editing and past attacks are accessible in the battle area. | Battle opens Campaign. Manage Army and the log button open their existing views. Back from the log returns to Campaign. |
| Construction | Construction and several forms of progression share a destination. | Build opens the existing catalog. Upgrades opens the builder queue, Layouts opens saved layouts, and Shop opens Weekly Deals. The browser keeps separate research and hero screens. |
| Other village tools | The article describes changes to profile, social, shop and inventory navigation. | The browser keeps its settings, camera, activity shortcuts and army tray. Its solo play and local records differ from the online game's social and multiplayer services. |

The [route checks](../tests/browser/village-destinations.spec.ts) exercise
the corner buttons and returns on five screens. The 1434 × 660 and 956 × 440
viewports share the aspect ratio of the 2868 × 1320 reference. The smaller
phone cases cover a narrow portrait view and short landscape screens. The
checks also verify the first map preview does not cover the village name.
They measure layout and navigation, not similarity to the source pixels.
No external screenshot is included in the game.

## Home Village space on small screens

**Settings → Display → Compact village** hides the village troop cards and
keeps the Manage Army button and housing count. It defaults to off. The
[settings checks](../tests/browser/settings-iteration.spec.ts) exercise both
portrait and landscape and verify that the deployment tray remains in battle.

| CSS viewport | Default controls | Compact controls |
| --- | ---: | ---: |
| 1434 × 660 | 22.1% | 12.6% |
| 956 × 440 | 28.3% | 16.4% |
| 869 × 400 | 33.4% | 19.9% |
| 717 × 330 | 44.6% | 29.2% |
| 568 × 320 | 50.6% | 37.9% |

These local estimates use the developed village in Chromium at 2× display
scale with the tutorial dismissed and camera recentered. Each measurement
samples a grid every two CSS pixels and counts points inside a visible
button, troop tray, resource bar, player panel or village status panel once.
Transparent corners count as covered. Text and art outside those rectangles
are excluded. The percentages measure the space used by the browser game's
controls. They do not measure visual similarity to Supercell's screenshots.

## Store image review

The [US App Store listing](https://apps.apple.com/us/app/clash-of-clans/id529479190)
reported version **19.32.18** at review. Its eight iPhone images are promotional
compositions. The [local manifest](../reference/full-client/manifest.json)
identifies **18.400.21**. The full archive and an executable original client
were absent from this checkout. Store artwork is not proof of the build that
produced it. No comparison below assumes the two releases have identical UI.

### What the promotional pictures support

| View | Supercell image | Local observation | Confidence |
| --- | --- | --- | --- |
| Home village | [Progression][2] shows three villages at different levels, with the central portion of each base visible. | At 568 × 320, the developed village shows side tools, resources, and the default army tray. A temporary pet notification overlapped Manage Army. | The obstruction is a local bug. Cropping and the illustrated foreground prevent a camera or spacing comparison. |
| Army | [Tactics][1] shows a partial army interface behind a chat panel. [Strategy][4] and [Upgrades][7] showcase unit portraits. | The Army drawer combines search, category controls, shortcuts and training cards. | The images do not establish the whole army screen or the order of interactions. |
| Combat | [PvP][3] shows a dense walled base during an attack. [Clan war][8] shows a war map. | The audited opening campaign battle is a sparse encounter. The local campaign selector lists villages with separate scouting actions. | These are different modes and stages. Neither is a matched screenshot pair. |
| Buildings and ranks | [Defense][5] illustrates three upgrade levels. [Ranked][6] shows a progression of badges. | Building details and advancement are separate local dialogs. | The promotional composites do not show either complete dialog. |

## Coverage of the 35 local dialogs

The [browser inventory](../tests/browser/ui-control-audit.spec.ts) exercises the
following destinations. The store set has no verified, full-screen original capture at
the same viewport, progression and state.

| Local destinations | Evidence available |
| --- | --- |
| Campaign, Scout, Practice cargo, Battle log, Surrender | [Campaign records](../reference/campaign/README.md) cover 90 villages and 17 supported Challenges. The extra 47 fan-made stages are a local addition. |
| Builders, Buildings, Building details, Progression, Merge details, Merge confirmation, Crafting, Helpers | [Builder labels](../reference/builder-menu/catalog.json) and [catalog records](../reference/full-client/catalog.json) provide text and individual assets. |
| Hero Hall, Journey, Equipment, Pets, Research, Troop info, Spell info | Catalog entries establish individual items. They do not establish panel layout. |
| Quick armies, Cookbook, Recipe confirmation, Import confirmation | [Army records](../reference/army-codes/README.md) support composition and recipe checks. |
| Magic items, Trader, Trader equipment, Treasury, Starter, Shortfall, Treasure | The eight store images show no equivalent purchase or balance dialogs. |
| Settings, Achievements, Help, Layouts | [HUD records](../reference/hud/README.md) identify the Settings graphic. They do not establish the settings window or these other views. |

The same HUD records document a confirmed visual difference. The browser
uses its own Battle button face around the existing map icon. The mobile
control tests measure reachability and positioning inside this browser game.
They cannot establish pixel parity with the original client.

[1]: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/72/e5/04/72e504d4-7550-74a7-a493-1e1a05a90e91/COC_enUS_V1_SS1_iOS_6.9_2796x1290.jpg/320x480bb.jpg
[2]: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/a2/eb/93/a2eb93cf-39ec-dc0f-32e4-b4a91971fe6d/COC_enUS_Progression_Update2026V3_SS1_iOS_6.9_2796x1290_Phiture.jpg/320x480bb.jpg
[3]: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/e5/41/5a/e5415a53-1236-d21f-e012-3f8138aa666a/COC_enUS_Progression_Update2026V3_SS2_iOS_6.9_2796x1290_Phiture.jpg/320x480bb.jpg
[4]: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/4a/08/45/4a084581-0152-c838-69fd-e421626a774f/COC_enUS_Progression_Update2026V3_SS3_iOS_6.9_2796x1290_Phiture.jpg/320x480bb.jpg
[5]: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/4a/20/6b/4a206b2d-0d52-f27a-749f-cfc04b627a51/COC_enUS_Progression_Update2026V3_SS4_iOS_6.9_2796x1290_Phiture.jpg/320x480bb.jpg
[6]: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/ac/67/d9/ac67d9b1-ba77-9c1f-3964-5839304e58ad/COC_enUS_Progression_Update2026V3_SS6_iOS_6.9_2796x1290_Phiture.jpg/320x480bb.jpg
[7]: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/71/23/ea/7123ea8d-3e56-e395-da15-0205a7c099d4/COC_enUS_Progression_Update2026V3_SS5_iOS_6.9_2796x1290_Phiture.jpg/320x480bb.jpg
[8]: https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/d6/3e/37/d63e371d-d2ff-ab05-952b-4cfb4d279212/COC_enUS_Progression_Update2026V3_SS7_iOS_6.9_2796x1290_Phiture.jpg/320x480bb.jpg
