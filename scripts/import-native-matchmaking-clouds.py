#!/usr/bin/env python3
"""Retain the three cloud stamps and both ordered timelines from the pinned client."""
import argparse
from io import BytesIO
import json

import numpy as np
from PIL import Image

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows
from native_art.ui_artwork import Artwork


def export_clip(scene, name, shapes):
    clip = scene.clip(scene.exports[name])
    frames, tints = [], []
    indices = {}
    for frame in range(len(clip['frames'])):
        layers = []
        for part in scene.instances(clip['id'], frame):
            if part['name'] == 'bounds':
                continue
            m = part['matrix']
            mul, add = part['color']
            require(part['id'] in shapes and not part['blend'] and not add[3] and
                    not m[0, 1] and not m[1, 0] and min(m[0, 0], m[1, 1]) > 0, 'Unsupported cloud placement')
            key = (part['id'], *np.rint(np.r_[mul[:3], add[:3]] * 255).astype(int).tolist())
            if key not in indices:
                indices[key] = len(tints)
                tints.append(key)
            left, top, width, height = shapes[part['id']]
            x = m[0, 2] + left * m[0, 0]
            y = m[1, 2] + top * m[1, 1]
            layers.append([indices[key], round(x, 3), round(y, 3), round(width * m[0, 0], 3),
                           round(height * m[1, 1], 3), round(mul[3] * 255)])
        frames.append(layers)
    return dict(fps=clip['fps'], tints=tints, frames=frames)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    pins = {r['path']: r['sha256'] for r in json.loads((ROOT / 'reference/full-client/manifest.json').read_text())['files']}
    art = Artwork('sc/clouds.sc', pins).with_straight_alpha([0])
    images, shapes, rects = {}, {}, {}
    # The widest native UV span is about 200 texels in the source atlas.
    scale = .25
    for shape in [1, 2, 3]:
        draws = list(art.scene.draw_list(shape, 0, np.diag([scale, scale, 1])))
        xy = np.concatenate([v[:, :2] @ t[:2, :2].T + t[:2, 2] for _, v, t, _ in draws])
        left, top = np.floor(xy.min(0))
        image = art.sprite(draws)
        shapes[shape] = [left / scale, top / scale, image.width / scale, image.height / scale]
        images[shape] = image
    atlas = Image.new('RGBA', (max(i.width for i in images.values()), sum(i.height for i in images.values())))
    y = 0
    for shape, image in images.items():
        atlas.paste(image, (0, y))
        rects[shape] = [0, y, image.width, image.height]
        y += image.height
    output = BytesIO()
    atlas.save(output, format='WEBP', lossless=True, method=6)
    base = 'public/assets/hud-native/match-clouds'
    outputs = {base + '.webp': output.getvalue()}
    data = dict(shapes=rects)
    for theme, export, count in [('light', 'clouds_loading', 15), ('dark', 'clouds_loading_dark', 16)]:
        clip = export_clip(art.scene, export, shapes)
        require(clip['fps'] == 60 and len(clip['frames']) == 50 and
                all(len(frame) == count for frame in clip['frames']), 'Unexpected cloud timeline')
        data[theme] = clip
    outputs[base + '.json'] = (json.dumps(data, separators=(',', ':')) + '\n').encode()
    rows = {row[0]: row[1] for row in decoded_rows(source('localization/texts.csv', pins)) if len(row) > 1}
    labels = dict(title=rows['TID_SETTINGS_DARK_CLOUDS'], info=rows['TID_SETTINGS_DARK_CLOUDS_INFO'])
    outputs['reference/hud/dark-clouds-setting.json'] = (json.dumps(labels, indent=2) + '\n').encode()
    for path, content in outputs.items():
        if check:
            require((ROOT / path).read_bytes() == content, 'Matchmaking cloud export differs: ' + path)
        else:
            (ROOT / path).write_bytes(content)


if __name__ == '__main__':
    main()
