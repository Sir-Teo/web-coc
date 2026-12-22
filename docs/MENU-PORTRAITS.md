# Menu portraits

The catalog renders each building at one pixel per source unit, and the map registers against those exact sizes. The menus drew the same files much larger: a level 1 Wall is 42×47 pixels and a Shop card on a Retina desktop draws it 396 pixels tall, 8.4 times its size. `scripts/menu-portraits.py` bakes a second set for the places that draw a building large.

- Shop cards, a building's Info and Upgrade windows, the bar of a selected building, the merge windows, the Star Bonus tiers and the Hero Hall use `public/assets/menu-portraits`. `src/ui/large-portrait.ts` chooses the file.
- Lists of small icons keep the catalog's files, which are large enough there and take less memory. Walls, Bombs and Spring Traps are the exception: their catalog pictures are smaller than a list icon.
- The map, the saved-layout pictures and the catalog are unchanged.

A portrait fits 500×360 pixels, the size of a Shop card on a three-times phone. The packed textures hold about 1.53 texels per source unit, so the set recovers the detail that the one-pixel catalog drops; above that the renderer interpolates.

## Sources

Each portrait is drawn from a scene graph kept in this repository, but only if that graph also reproduces the catalog's portrait at the catalog's size. Clan Castle and Dark Elixir Drill textures were stored with a lossy encoder, so the comparison smooths both pictures: noise averages out, and a missing part does not. Pictures whose source is not in the repository are enlarged with a Lanczos kernel. That is smoother than the browser's scaling but adds no detail. They are the Dark Elixir Storage, the Helper Hut, the Crafting Station, eight decorations, two Fancy Shop pictures, the treasure packs and the heroes of the Hero Hall.

The interface's own frames and buttons (`hud-native`, `shop-native`) have no larger source here and are drawn as before.

## Loading

Nothing is downloaded until a menu shows it. A Shop tab then loads all its pictures at once, about 27 KB each, so none appears late while the shelf scrolls.

## Reproduce

```sh
python3 scripts/menu-portraits.py --check
python3 scripts/menu-portraits.py wall bomb   # only these families
```

The Python dependencies are those of `scripts/native_art/requirements.txt`. The full run takes about five minutes and prints the enlarged pictures. `tests/large-portrait.test.ts` checks that every building level and decoration has a picture large enough for a Shop card, and the release check requires every file in the build.
