#!/usr/bin/env python3
"""Read static home controls from a supplied APK. Keep labels and badges live in the DOM."""
import argparse
import json
from io import BytesIO
from zipfile import ZipFile
from PIL import Image
import numpy as np
from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.hud import capture
from native_art.layout import placements
from native_art.source_csv import decoded_rows
from native_art.sc6 import SC6, require
from native_art.ui_atlas import Atlas, frame_layers, render
from native_art.static_scene import FrameZeroScene

# Only the face, its lighting and the main pictogram, in source paint order.
CONTROLS = {
    'battle': ('hud_button_battle', [428, 34, 35]),
    'build': ('hud_button_build', [428, 34, 87]),
    'shop': ('hud_button_shop', [399, 34, 97]),
    'settings': ('hud_button_settings', [399, 94]),
    'items': ('hud_button_magic_items', [399, 130]),
    'edit': ('button_edit_layout', [399, 129]),
    'awards': ('hud_button_leaderboard', [399, 554]),
}


class ButtonScene(FrameZeroScene):
    def clip(self, id_):
        if id_ not in (399, 428):
            return super().clip(id_)
        # A single untransformed shape with a nine-slice grid. Only capture the
        # authored square, without interpreting the grid as an animation.
        f, t = self.source.clips[id_]
        children = f.values(t, 5, 'H')
        start = f.scalar(t, 9)
        require(f.scalar(t, 12) == 0 and f.field(t, 11) is not None
                and children == [33 if id_ == 399 else 68]
                and f.read(f.vector(t, 8, 8)[0]) == 1
                and [self.ds.read(self.elements[start+i], 'H') for i in range(3)] == [0, 65535, 65535],
                'Unexpected button grid')
        return dict(children=children, names=[''], frames=[[(0, 65535, 65535)]],
                    fps=1, labels=[''], blending=[0], bank=f.scalar(t, 10))


def star_counter(sc, textures):
    """The Battle button draws the lower part of the counter behind the square face."""
    def child(parent, name):
        clip = sc.clip(parent)
        (slot, transform, tint), = [v for v in clip['frames'][0] if clip['names'][v[0]] == name]
        require(tint == 65535 and clip['blending'][slot] == 0, 'Review star counter color')
        return clip['children'][slot], sc.matrix(clip['bank'], transform)

    panel, placement = child(sc.exports['hud_button_battle_star_bonus'], 'button_star_counter')
    counter, matrix = child(panel, 'star_counter')
    labels = sc.clip(counter)['labels']
    require(labels == ['0_stars'] + [f'{i}_star' for i in range(1, 6)], 'Review star count')
    base = frame_layers(sc, 'counter backing', panel, [431])
    sockets = [432, 432, 432, 433, 434, 435, 435]
    # At appear_end the additive burst (444) is transparent. Keep only the
    # settled star. Tooltip clips are separate from the persistent counter.
    star = sc.clip(445)
    require(star['labels'][-1] == 'appear_end' and
            sc.color(star['bank'], star['frames'][-1][1][2])[0][3] == 0, 'Review star effect')
    filled = frame_layers(sc, 'settled star', 445, [79], -1)
    sheet = Image.new('RGBA', (120, 59 * len(labels)))
    for count in range(len(labels)):
        stars = frame_layers(sc, 'sockets', counter, sockets, count)
        clip = sc.clip(counter)
        added = 0
        for slot, transform, tint in clip['frames'][count]:
            if clip['children'][slot] == 445:
                require(tint == 65535 and not clip['blending'][slot], 'Review earned star')
                pose = sc.matrix(clip['bank'], transform)
                stars.extend((i, v, pose @ m, c) for i, v, m, c in filled)
                added += 1
        require(added == count, 'Review earned star count')
        frame = render(base + [(i, v, matrix @ m, c) for i, v, m, c in stars], textures)
        require(frame.size == (120, 59), f'Review star frame size {frame.size}')
        sheet.paste(frame, (0, count*59))
    buf = BytesIO()
    sheet.save(buf, format='PNG')
    png = buf.getvalue()
    return dict(path='assets/hud-native/v19/battle-stars.png', panel=panel, counter=counter,
                offset=placement[:2, 2].tolist(), frames=labels, width=sheet.width,
                height=sheet.height, frameHeight=59, rgbaSha256=digest(sheet.tobytes()),
                bytes=len(png), sha256=digest(png)), png


def profile_parts(archive, sc, textures, hall, texts_hash):
    root = sc.exports['hud_button_profile']
    slots = placements(sc, root)
    levels = archive.read('assets/logic/experience_levels.csv')
    curve = [dict(level=int(r[0]), points=int(r[2])) for r in decoded_rows(levels)[2:]]
    require(curve == json.loads((ROOT/'reference/experience/catalog.json').read_text())['levels'],
            'Chief XP changed. Review the in-game level thresholds.')
    trophy = sc.exports['hud_button_leaderboard']
    profile = dict(root=root, slots=slots, level=placements(sc, slots['xp_badge']['id']),
                   townHall=hall, textsSha256=texts_hash, levels=len(curve),
                   levelsSha256=digest(levels), leaderboard=placements(sc, trophy),
                   leaderboardFrames=sc.clip(trophy)['labels'])
    profile['assets'] = yield from static_parts(sc, textures, 'profile', [
        ('label', root, [555]),
        ('frame', slots['button_area']['id'], [399]),
        ('level', slots['xp_badge']['id'], [149]),
        ('notice', slots['notification']['id'], [403]),
    ])
    return profile


def static_parts(sc, textures, prefix, parts):
    assets = {}
    for name, clip, layers in parts:
        image = render(frame_layers(sc, name, clip, layers), textures)
        buf = BytesIO()
        image.save(buf, format='PNG')
        png = buf.getvalue()
        path = f'assets/hud-native/v19/{prefix}-{name}.png'
        assets[name] = dict(path=path, clip=clip, layers=layers, width=image.width,
                            height=image.height, bytes=len(png), sha256=digest(png),
                            rgbaSha256=digest(image.tobytes()))
        yield ROOT / 'public' / path, png
    return assets


def army_parts(sc, textures, label):
    root = sc.exports['ui_bottom_left_02']
    slots = placements(sc, root)
    train = slots['train_craft']
    notice = placements(sc, train['id'])['train_notice']
    # The tab arrows have a separate non-visual hit area (238). The numbered
    # train_notice has no visibility rule here, so leave it out of the face.
    assets = yield from static_parts(sc, textures, 'army', [
        ('edit', train['id'], [654]),
        ('open', sc.exports['event_tray_arrow_open'], [88]),
        ('close', sc.exports['event_tray_arrow_close'], [89]),
    ])
    return dict(root=root, train=train, fight=slots['button_fight'], notice=notice,
                label=label, assets=assets)


def check_village_anchors(archive):
    # The control faces live in hud.sc. ui.sc also contains the village
    # corner groups, whose relative ordering is used by the web layout.
    ui = SC6(attachment_source(archive, 'sc/ui.sc')[1])
    for group, points in {
        'ui_top_left': {
            'player_profile_info': (46.3, 41), 'button_leaderboards': (48, 114),
            'battle_log': (46, 181),
        },
        'ui_bottom_right': {
            'button_edit': (-47, -246.45), 'button_settings': (-47, -173),
            'button_shop': (-73, -72),
        },
    }.items():
        slots = placements(ui, ui.exports[group])
        for name, point in points.items():
            require((slots[name]['x'], slots[name]['y']) == point,
                    f'Review village placement for {group}.{name}')


def generate(archive):
    check_village_anchors(archive)
    _, display = attachment_source(archive, 'sc/hud.sc')
    sc = SC6(display)
    require(len(sc.textures) == 1 and sc.textures[0]['external'] == 'hud_0.sctx', 'Unexpected HUD atlas')
    _, atlas = attachment_source(archive, 'sc/hud_0.sctx')
    textures = {0: Atlas(atlas, dtype=np.float32)}
    texts = archive.read('assets/localization/texts.csv')
    captions = {row[0]: row[1] for row in decoded_rows(texts)
                if row and row[0] in ('TID_TOWNHALL_LEVEL', 'TID_BUTTON_TRAIN', 'TID_BUTTON_BATTLE',
                                      'TID_BUTTON_BUILD', 'TID_BUTTON_SHOP')}
    controls, overlays = [], {}
    scene = ButtonScene(sc)
    for role, (name, layers) in CONTROLS.items():
        root = sc.exports[name]
        clip = scene.clip(root)
        slots = placements(sc, root)
        overlay = {}
        if role in ('battle', 'build', 'shop'):
            key = 'TID_BUTTON_' + role.upper()
            slot = slots[key]
            label = sc.text_field(slot['id'])
            require(label['font'] == 'Supercell-Magic' and label['fontColor'] == 0xffffffff,
                    'Review village action label')
            overlay['label'] = dict(**slot, size=label['fontSize'], text=captions[key], key=key)
        if 'notification' in slots:
            notice = slots['notification']
            require(notice['id'] == 404, 'Review village badge')
            (_, transform, _), = [p for p in clip['frames'][0] if clip['names'][p[0]] == 'notification']
            m = sc.matrix(clip['bank'], transform)
            require(m[0, 0] == m[1, 1] and m[0, 1] == m[1, 0] == 0, 'Review notice scale')
            text = sc.text_field(placements(sc, 404)['entry_number']['id'])
            overlay['notice'] = dict(**notice, scale=float(m[0, 0]), size=text['fontSize'])
        if overlay:
            overlays[role] = overlay
        frame = [p for p in clip['frames'][0] if clip['children'][p[0]] in layers]
        require([clip['children'][p[0]] for p in frame] == layers, f'Unexpected {role} artwork')
        clip['frames'] = [frame]
        path = f'assets/hud-native/v19/{role}.png'
        asset, png = capture(scene, textures, root, role, path)
        asset.pop('graph')
        controls.append(dict(role=role, export=name, layers=layers, **asset))
        yield ROOT / 'public' / path, png
    # Shared base for web-only actions that have no corresponding APK control.
    path = 'assets/hud-native/v19/utility.png'
    frame, png = capture(sc, textures, 33, 'utility', path)
    frame.pop('graph')
    yield ROOT / 'public' / path, png
    stars, png = star_counter(sc, textures)
    yield ROOT / 'public' / stars['path'], png
    profile = yield from profile_parts(archive, sc, textures, captions['TID_TOWNHALL_LEVEL'], digest(texts))
    army = yield from army_parts(sc, textures, captions['TID_BUTTON_TRAIN'])
    report = dict(utility=frame, battleStars=stars, profile=profile, army=army,
                  version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                  displaySha256=digest(display), textureSha256=digest(atlas), controls=controls, overlays=overlays)
    yield ROOT / 'reference/hud/v19.json', (json.dumps(report, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as source:
        outputs = list(generate(source))
    for path, data in outputs:
        if args.check:
            require(path.read_bytes() == data, f'HUD asset differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print(f'{len(CONTROLS)} controls, {sum(len(d) for _, d in outputs[:-1])} PNG bytes')
