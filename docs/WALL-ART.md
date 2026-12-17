# Wall artwork and connections

The Home Village has 20 wall levels. Each post uses its own frame-zero portrait while the level's live scene loads. The wall row preview and single placement preview use the same crop, scale and ground anchor as the placed post. Level 1 uses a single texture key, `wall`.

The village renderer selects the arms and corner cap from the APK exports according to the four neighboring tiles. It assigns the two rear links to the current tile. Levels 1 through 8 have four arm combinations. Levels 9 through 20 add four corner combinations. Moving rows use these same exports and remain separate from stationary walls until placement. Each portrait briefly shows an isolated post while the connected meshes load.

Run `python3 scripts/native-full-catalog.py "$APK" --check` to reproduce the portraits and their [registered origins](../reference/full-client/world-portraits.json). The catalog covers the first 19 posts and the world index adds the expansion level. The tests in `tests/browser/wall-art.spec.ts` cover the full level range, row movement, upgrades, damage and context recovery.
