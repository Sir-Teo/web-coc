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
from native_art.ui_atlas import Atlas, frame_layers, render, ui_renderer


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
    keys = ['TOTAL_DAMAGE', 'TROOPS_USED', 'WHAT_YOU_GOT', 'VICTORY', 'DEFEAT',
            'BUTTON_HOME', 'BUTTON_TRY_AGAIN', 'BUTTON_WATCH_REPLAY', 'NEXT_LEVEL']
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts),
                labels={k: labels['TID_'+k] for k in keys}, slots=slots, textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'result')
    for key in ['star1', 'star2', 'star3', 'damage', 'TID_VICTORY']:
        require(all(slots[names[0]][key][axis] == slots[names[1]][key][axis] for axis in ['x', 'y']),
                'Review shared score positions')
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
        if scale != 1:
            resize = np.diag([scale, scale, 1.])
            layers = [(i,v,resize @ m,c) for i,v,m,c in layers]
        yield asset(key, draw(layers), [parent,*ids])
    # In the settled frame the other two layers have zero alpha.
    stars = frame_layers(sc, 'star', 6288, [5393,5393], 38)
    yield asset('star', draw(stars), [6288,5393,5393])
    # Preserve one full spin through the last movement. Frames 31–38 hold the
    # final pose. Ignore additive sparkles so no continuous effects are required.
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
    meta['fields'] = {}
    for key in ['TID_TOTAL_DAMAGE','damage','TID_TROOPS_USED','TID_WHAT_YOU_GOT','TID_VICTORY','TID_DEFEAT']:
        field = sc.text_field(slots[names[0]][key]['id'])
        meta['fields'][key] = dict(size=field['fontSize'], font=field['font'],
                                   color='#%06x' % (field['fontColor'] & 0xffffff))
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
