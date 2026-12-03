#!/usr/bin/env python3
"""Read the field star, caption geometry, three award strings and four cues from 18.400.21."""
import argparse
import json

import numpy as np

from native_art.bundle import ROOT, source
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    pins = {r['path']: r['sha256'] for r in json.loads((ROOT / 'reference/full-client/manifest.json').read_text())['files']}
    scene = SC6(source('sc/ui.sc', pins), max_decompressed_bytes=512 * 1024**2)
    parts = {p['name']: p for p in scene.instances(scene.exports['star_big'], 0)}
    icon, caption = parts['icon'], parts['text']
    require(icon['id'] == scene.exports['victory_rating_star'] and np.allclose(icon['matrix'], np.eye(3)),
            'The live star no longer uses the existing victory-star texture')
    require(len(scene.clip(scene.exports['star_big'])['frames']) == 1, 'The award now has an animated parent')
    vertices = np.concatenate([v[:, :2] @ m[:2, :2].T + m[:2, 2] for _, v, m, _ in scene.draw_list(icon['id'], 0)])
    bounds = np.r_[vertices.min(0), vertices.max(0)].tolist()
    field = scene.text_field(caption['id'])
    origin = caption['matrix'][:2, 2]
    require(field['font'] == 'Supercell-Magic' and field['align'] == 2 and
            field['fontColor'] == 0xffffffff and field['outlineColor'] == 0 and
            np.allclose(caption['matrix'][:2, :2], np.eye(2)), 'Unexpected award caption layout')
    texts = {r[0]: r[1] for r in decoded_rows(source('localization/texts.csv', pins)) if len(r) > 1}
    cues = ['clash_get_first_star_01', 'clash_get_second_star_01', 'clash_get_third_star_01', 'clash_get_star_fly_ui_01']
    paths = ['assets/audio/village-native/' + cue + '.ogg' for cue in cues]
    data = dict(export='star_big', icon='victory_rating_star', bounds=bounds,
                captionBounds=(field['bounds'] + np.tile(origin, 2)).tolist(),
                fontSize=field['fontSize'], labels=[texts['TID_STAR' + str(n)] for n in (1, 2, 3)],
                awards=paths[:3], flight=paths[3])
    outputs = {'public/' + path: source('sfx/' + name + '.ogg', pins) for path, name in zip(paths, cues)}
    outputs['reference/hud/battle-star.json'] = (json.dumps(data, indent=2) + '\n').encode()
    for path, content in outputs.items():
        if check:
            require((ROOT / path).read_bytes() == content, 'Battle star export differs: ' + path)
        else:
            (ROOT / path).write_bytes(content)


if __name__ == '__main__':
    main()
