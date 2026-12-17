#!/usr/bin/env python3
"""Extract static Shop controls and the card layout from a supplied APK."""
import argparse
from io import BytesIO
import json
from zipfile import ZipFile

import numpy as np
from PIL import Image
from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.multiply_scene import compose
from native_art.sc6 import SC6, rasterize, require
from native_art.ui_atlas import Atlas, stretch


def generate(archive):
    _, display = attachment_source(archive, 'sc/shop.sc')
    sc = SC6(display)
    source = {name: placements(sc, sc.exports[name]) for name in
              ('shop2_item', 'shop2_item_info', 'shop2_item_merge', 'iphone5_shop2', 'shop2_bottom_bar',
               'shop_item_deco_vfx_prestige', 'shop_item_deco_vfx_prestige_info')}
    report = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                  displaySha256=digest(display), textures={}, controls=source, images={})
    textures = {}

    def shape(id_, matrix, color):
        grid = id_ in sc.clips
        if grid:
            f, t = sc.clips[id_]
            start = f.scalar(t, 9)
            require(f.field(t, 11) is not None and f.scalar(t, 12) == 0 and
                    f.read(f.vector(t, 8, 8)[0]) == 1 and
                    [sc.ds.read(sc.elements[start+j], 'H') for j in range(3)] == [0, 65535, 65535],
                    'Unexpected grid placement')
            id_, = f.values(t, 5, 'H')
        commands = list(sc.commands(id_))
        if grid:
            stretch(commands, matrix)
        for texture, vertices in commands:
            if texture not in textures:
                name = sc.textures[texture]['external']
                _, atlas = attachment_source(archive, 'sc/' + name)
                report['textures'][name] = digest(atlas)
                textures[texture] = Atlas(atlas, dtype=np.float32)
            yield texture, vertices, matrix, color

    def layers(root, ids, frame=0, parent=np.eye(3)):
        clip = sc.clip(root)
        found = []
        for slot, transform, tint in clip['frames'][frame]:
            child = clip['children'][slot]
            if child not in ids:
                continue
            found.append(child)
            matrix = parent @ sc.matrix(clip['bank'], transform)
            if child == 1243:  # Card frame, shadow and highlight
                require(tint == 65535, 'Unexpected group tint')
                yield from layers(child, [1242, 1242, 20], parent=matrix)
            elif child == 1846:
                require(tint == 65535, 'Unexpected merge group tint')
                yield from layers(child, [1242, 1242, 20, 407, 20], parent=matrix)
            else:
                yield from shape(child, matrix, sc.color(clip['bank'], tint))
        require(found == ids, 'Unexpected Shop layer order')

    def image(role, draws, bounds):
        stream = BytesIO()
        pixels = draws if isinstance(draws, Image.Image) else rasterize(draws, textures, bounds)
        pixels.save(stream, format='PNG')
        png = stream.getvalue()
        path = f'assets/shop-native/v19/{role}.png'
        report['images'][role] = dict(path=path, bounds=bounds, bytes=len(png), sha256=digest(png))
        return ROOT / 'public' / path, png

    for role, name in [('all', 'shop2_icon_build'), ('sapphire', 'shop2_icon_sapphire'), ('resources', 'icon_resource_buildings'),
                       ('army', 'icon_army_buildings'), ('defenses', 'icon_defense_buildings'),
                       ('decorations', 'icon_decos'), ('treasure', 'icon_treasure'), ('clock', 'icon_clock')]:
        root = sc.exports[name]
        child, = [i for i in sc.clip(root)['children'] if i in sc.shapes]
        draws = list(layers(root, [child]))
        xy = np.concatenate([(np.column_stack([v[:, :2], np.ones(len(v))]) @ m.T)[:, :2]
                             for _, v, m, _ in draws])
        bounds = [*map(int, np.floor(xy.min(0))), *map(int, np.ceil(xy.max(0)))]
        require(max(bounds[2]-bounds[0], bounds[3]-bounds[1]) <= 300, 'Oversized icon')
        yield image(role, draws, bounds)
    item = sc.exports['shop2_item']
    currency = source['shop2_item']['price_currencyIcon']['id']
    for role, label in [('gems', 'gem'), ('gold', 'gold'), ('elixir', 'elixir'), ('dark', 'darkElixir'),
                        ('sapphire', 'sapphire')]:
        clip = sc.clip(currency)
        frame = clip['labels'].index(label)
        slot, _, _ = clip['frames'][frame][0]
        yield image('price-' + role, layers(currency, [clip['children'][slot]], frame), [-22, -22, 22, 22])
    # Retain the transparent title area at a 2/3 scale for the web header.
    scenery = source['iphone5_shop2']['bg_img_switcher']['id']
    for label, child in [('buildings', 21), ('deco', 22), ('treasure', 23), ('sapphire', 28)]:
        frame = sc.clip(scenery)['labels'].index(label)
        if label == 'sapphire':
            source['sapphire'] = placements(sc, scenery, frame)
            require('TID_SHOP_PRESTIGE_TAB_DESCRIPTION' in source['sapphire'], 'Review Fancy heading')
            # Its crystal clusters reach both edges, beyond the regular title crop.
            bounds = [int(v) for v in source['sapphire']['bounds']['bounds']]
            require(bounds == [0, 0, 833, 148], 'Review Fancy heading bounds')
            scale = 0.6  # Keep the full frame under the renderer's 512px limit.
            yield image('heading-' + label, layers(scenery, [child], frame, np.diag([scale, scale, 1])),
                        [round(v * scale) for v in bounds])
        else:
            yield image('heading-' + label, layers(scenery, [child], frame, np.diag([2/3, 2/3, 1])),
                        [36, 0, 516, 154])
    yield image('back', layers(sc.exports['shop2_item_info'], [1242, 1242, 20]), [-120, -164, 120, 164])
    tabs = source['iphone5_shop2']['SmallTabs']['id']
    small = placements(sc, tabs)['small_tab0']['id']
    frame = sc.clip(small)['labels'].index('Inactive')
    yield image('shortcut', layers(small, [1201, 1200], frame), [6, 5, 172, 45])
    yield image('new', layers(source['shop2_item']['new_item']['id'], [80]), [-36, -8, 37, 29])
    # The price recess multiplies the card color and the glow uses additive
    # light. The artwork extends beyond the visible edge of the frame.
    poses = []
    origin = np.array([[1, 0, 170], [0, 1, 170], [0, 0, 1]])
    clip = sc.clip(item)
    for child in (1243, 1244, 79):
        blend = clip['blending'][clip['children'].index(child)]
        for texture, vertices, matrix, (mul, add) in layers(item, [child], parent=origin):
            poses.append(dict(texture=texture, vertices=vertices, matrix=matrix[:2],
                              multiply=mul, add=add, blend=blend))
    rgba = compose(poses, textures, 340)[6:334, 50:290]
    alpha = rgba[:, :, 3:4]
    rgba[:, :, :3] /= np.where(alpha > 0, alpha, 1)
    pixels = Image.fromarray(np.round(np.clip(rgba, 0, 1) * 255).astype(np.uint8))
    yield image('card', pixels, [-120, -164, 120, 164])
    # The game supplies three live decoration previews on a double-width grass panel.
    base = [1242, 1242, 20, 1242, 1242, 20]
    for role, suffix, extra in [('effect', '', [1498, 358]), ('effect-back', '_info', [])]:
        root = sc.exports['shop_item_deco_vfx_prestige' + suffix]
        yield image(role, layers(root, base + extra), [-247, -166, 259, 163])
    merge = sc.exports['shop2_item_merge']
    yield image('merge', layers(merge, [1846, 1244, 408, 408, 409]), [-240, -166, 256, 162])
    yield image('info', layers(source['shop2_item']['button_info']['id'], [7, 8, 9]), [-16, -16, 16, 16])
    home = source['iphone5_shop2']
    yield image('close', layers(home['close_button']['id'], [67]), [-31, -31, 29, 28])
    tab = home['Tab0']['id']
    for role, label, ids in [('active', 'ActiveHomeEnd', [1173, 1174]),
                             ('inactive', 'InactiveHome', [1178, 1174, 34])]:
        frame = sc.clip(tab)['labels'].index(label)
        yield image(role, layers(tab, ids, frame), [0, 0, 119, 124])
    yield ROOT / 'reference/shop/v19.json', (json.dumps(report, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Shop asset differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
