#!/usr/bin/env python3
"""Export the finished raid and training screen layers from the supplied package."""
import argparse
import json
from zipfile import ZipFile

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require, rasterize
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import Atlas, extent, frame_layers, pixel_bounds, render, ui_renderer


def star_glints(sc, textures, meta, archive):
    # Blend 8 adds premultiplied light. Keep it separate from the opaque
    # spin so the halo can illuminate the backdrop outside the star.
    frames = []
    scale = np.diag([.30, .30, 1.])
    for index in range(len(sc.clip(6288)['frames'])):
        layers = []
        for item in sc.instances(6288, index):
            if not item['blend'] or not item['color'][0][3]:
                continue
            require(item['blend'] == 8, 'Review star highlight blending')
            transform = scale @ item['matrix']
            if item['id'] == 6287:
                mul, add = item['color']
                for spark in sc.instances(6287, item['frame']):
                    require(spark['id'] == 5557 and spark['blend'] == 8, 'Review star sparks')
                    cmul, cadd = spark['color']
                    layers.extend(sc.draw_list(5557, spark['frame'], transform @ spark['matrix'],
                                               (mul * cmul, mul * cadd + add)))
            else:
                layers.extend(sc.draw_list(item['id'], item['frame'], transform, item['color']))
        if layers:
            frames.append((index, layers))
    start = frames[0][0]
    require([f for f, _ in frames] == list(range(start, start + len(frames))), 'Review glint gaps')
    bounds = [-66, -69, 66, 75]
    sheet = Image.new('RGBA', (132 * len(frames), 144))
    for frame, layers in frames:
        light = np.zeros((144, 132, 3), dtype=np.float32)
        for layer in layers:
            idx = layer[0]
            if idx not in textures:
                name = sc.textures[idx]['external']
                _, data = attachment_source(archive, 'sc/'+name)
                textures[idx] = Atlas(data)
                meta['textures'][name] = digest(data)
            # Most sparks occupy only a few pixels of the full halo.
            l, t, r, b = pixel_bounds(np.array([extent(layer)]))
            require(bounds[0] <= l <= r <= bounds[2] and bounds[1] <= t <= b <= bounds[3],
                    'Star highlight exceeds its crop')
            if r == l or t == b:
                continue
            rgba = np.asarray(rasterize([layer], textures, [l,t,r,b]), dtype=np.float32)
            region = light[t-bounds[1]:b-bounds[1], l-bounds[0]:r-bounds[0]]
            region += rgba[:, :, :3] * (rgba[:, :, 3:] / 255)
        # Store straight alpha for browser decoding and plus-lighter compositing.
        light = np.minimum(light, 255)
        alpha = light.max(axis=2, keepdims=True)
        rgb = light * 255 / np.maximum(alpha, 1)
        pixels = np.concatenate((rgb, alpha), axis=2).round().astype(np.uint8)
        sheet.paste(Image.fromarray(pixels), (132 * (frame - start), 0))
    meta['glint'] = dict(start=start, frames=len(frames), sourceBounds=[-220,-230,220,250])
    return sheet


def ray_motion(sc):
    clip = sc.clip(5945)
    count = len(clip['frames'])
    require(count == 1260 and clip['fps'] == 60 and clip['children'] == [5390,5390],
            'Review rotating backdrop')
    # The first ray completes a turn at constant speed. Sample the faint
    # counter-rotating layer once per second plus its entry and exit.
    samples = []
    for frame in [0, 16, *range(60, 1173, 60), 1172, count-1]:
        layers = list(sc.instances(5945, frame))
        base = layers[0]
        angle = 2 * np.pi * frame / (count - 1)
        require(np.allclose(base['matrix'][:2,0], [np.cos(angle), np.sin(angle)], atol=.006),
                'Review ray rotation')
        if len(layers) == 2:
            layer = layers[1]
            matrix = layer['matrix'][:2,:2].T.flatten().round(4).tolist()
            opacity = round(float(layer['color'][0][3] / base['color'][0][3]), 4)
            samples.append([frame, opacity, *matrix])
    return dict(frames=count, fps=clip['fps'], secondary=samples)


def generate(archive):
    _, source = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    names = ['end_of_battle_screen', 'end_of_battle_screen_training', 'go_home_button',
             'troop_bgr', 'retry_button']
    slots = {key: placements(sc, sc.exports[key]) for key in names}
    training = slots['end_of_battle_screen_training']
    for name, clip in [('replay_button', 6076), ('home_button', 6028),
                       ('button_watch_replay', 6077), ('button_next_level', 6078)]:
        require(training[name]['id'] == clip, 'Review training action ' + name)
    raid = sc.exports[names[0]]
    keys = ['TOTAL_DAMAGE', 'TROOPS_USED', 'WHAT_YOU_GOT', 'BONUS', 'LEAGUE_BONUS', 'VICTORY', 'DEFEAT',
            'BUTTON_HOME', 'BUTTON_TRY_AGAIN', 'BUTTON_WATCH_REPLAY', 'NEXT_LEVEL']
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts),
                labels={k: labels['TID_'+k] for k in keys}, slots=slots, textures={}, assets={})
    bonus = slots[names[0]]['lootBonus']['id']
    last = len(sc.clip(bonus)['frames']) - 1
    children = [i['id'] for i in sc.instances(bonus, last)]
    require(children == [5987, 6030, 6031, 5989, 5990, 5991], 'Review settled bonus panel')
    meta['bonus'] = dict(frame=last, children=children,
                         slots=[placements(sc, child) for child in children[1:]])
    require(all('amount_league_bonus' in row for row in meta['bonus']['slots'][-3:]),
            'Review bonus amounts')
    draw, asset = ui_renderer(archive, sc, meta, 'result')
    for key in ['star1', 'star2', 'star3', 'damage', 'TID_VICTORY']:
        require(all(slots[names[0]][key][axis] == slots[names[1]][key][axis] for axis in ['x', 'y']),
                'Review shared score positions')
    actions = {}
    for key, parent, ids, scale in [
            ('sky', raid, [6024], .04), ('ground', raid, [6276], .35),
            ('training-ground', sc.exports[names[1]], [6025], .35),
            ('rays', raid, [5945], .30), ('banner', raid, [5392,5392], 1),
            ('home', 6028, [96,97,96], 1), ('retry', 6076, [5457,5458,5457], 1),
            ('replay', 6077, [96,97,96,5459], 1), ('next', 6078, [96,97,96,5460], 1),
            ('card', 6217, [5521,5433], 1), ('empty', 6288, [5393], 1),
            ('gold', 6318, [6317], 1), ('elixir', 6320, [5979], 1),
            ('dark', 6322, [5418], 1), ('trophy', 6321, [5419], 1)]:
        layers = frame_layers(sc, key, parent, ids)
        if key in ['trophy','dark']:
            # Omit the thin rule that shares a mesh with the icon.
            require(len(layers) == 2, 'Review resource divider')
            layers = layers[1:]
        if key in ('home', 'retry', 'replay', 'next'):
            field, = placements(sc, parent).values()
            box = pixel_bounds(np.array([extent(layer) for layer in layers]))
            actions[key] = dict(bounds=list(map(int, box)), text=field['bounds'],
                                size=sc.text_field(field['id'])['fontSize'])
        if scale != 1:
            resize = np.diag([scale, scale, 1.])
            layers = [(i,v,resize @ m,c) for i,v,m,c in layers]
        yield asset(key, draw(layers), [parent,*ids])
    # In the settled frame the other two layers have zero alpha.
    stars = frame_layers(sc, 'star', 6288, [5393,5393], 38)
    yield asset('star', draw(stars), [6288,5393,5393])
    # Preserve one full spin through the last movement. Frames 31–38 hold the
    # final pose. Additive light continues independently through frame 37.
    star = sc.clip(6288)
    require(star['fps'] == 60 and len(star['frames']) == 39, 'Review star timing')
    meta['spin'] = dict(fps=star['fps'], frames=31, sourceBounds=[-88,-136,88,104])
    sheet = Image.new('RGBA', (110*31, 150))
    textures = {}
    scale = np.diag([.625,.625,1.])
    for index in range(31):
        layers = []
        for instance in sc.instances(6288, index):
            if instance['blend'] or not instance['color'][0][3]:
                continue
            layers.extend(sc.draw_list(instance['id'], instance['frame'],
                                       scale @ instance['matrix'], instance['color']))
        for idx, *_ in layers:
            if idx not in textures:
                name = sc.textures[idx]['external']
                _, data = attachment_source(archive, 'sc/'+name)
                textures[idx] = Atlas(data)
                meta['textures'][name] = digest(data)
        sheet.paste(rasterize(layers, textures, [-55,-85,55,65]), (110*index,0))
    yield asset('spin', sheet, [6288,6071,5393])
    yield asset('glint', star_glints(sc, textures, meta, archive), [6288,5405,5406,5407,6287,5557])
    meta['rays'] = ray_motion(sc)
    meta['fields'] = {}
    for key in ['TID_TOTAL_DAMAGE','damage','TID_TROOPS_USED','TID_WHAT_YOU_GOT','TID_VICTORY','TID_DEFEAT']:
        field = sc.text_field(slots[names[0]][key]['id'])
        meta['fields'][key] = dict(size=field['fontSize'], font=field['font'],
                                   color='#%06x' % (field['fontColor'] & 0xffffff))
    meta['amounts'] = {}
    for kind, slot in [('gold', 'loot_gold'), ('elixir', 'loot_elixir'),
                       ('dark', 'loot_dark_elixir'), ('trophy', 'loot_trophy_position1')]:
        amount = placements(sc, slots[names[0]][slot]['id'])['amount']
        field = sc.text_field(amount['id'])
        require(field['align'] == 1 and field['font'] == 'Supercell-Magic',
                'Review reward counter alignment')
        meta['amounts'][kind] = dict(slot=slot, bounds=amount['bounds'], size=field['fontSize'])
    for kind in ('archer','wizard'):
        path = 'sc/info_'+kind+'.sc'
        _, payload = attachment_source(archive, path)
        unit = SC6(payload)
        clip = unit.exports['unit_'+kind+'_big']
        meta['textures'][path] = digest(payload)
        # These two info clips use an embedded SCTX atlas.
        f, table = unit._texture_data[0]
        values = f.vector(table, 4, 1)
        atlas = Atlas(f.span(values.start, len(values)))
        draws = list(unit.draw_list(clip, 0))
        yield asset(kind, render(draws, {0:atlas}), [clip, *unit.clip(clip)['children']])
    meta['actions'] = actions
    yield ROOT/'reference/hud/battle-result-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Battle result export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
