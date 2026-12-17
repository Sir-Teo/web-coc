# Army Camp artwork

All 14 camp levels use the supplied base and body at frame zero while the village scene loads. The crop origin places the fire pit on the same tile as the live scene even when the spit projects to one side. The camp retains its four-tile width and the existing troop gathering routes. Ruins keep their own display widths.

Run `python3 scripts/native-full-catalog.py "$APK" --check` to verify the source images and their [registered origins](../reference/full-client/world-portraits.json). The browser checks in `tests/browser/camp-art.spec.ts` cover the level gallery, movement, upgrades and troop gathering.
