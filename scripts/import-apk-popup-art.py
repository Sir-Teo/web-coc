"""Read the tutorial speech panel and the main and small meter grids."""
import argparse
import json
from zipfile import ZipFile

import numpy as np
from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.sc6 import SC6, require
from native_art.ui_atlas import frame_layers, ui_renderer


def generate(archive):
    meta = dict(textures={}, assets={}, scenes={})
    for directory, filename in [('ui/sc/', 'progress_bars.sc'), ('sc/', 'ui.sc')]:
        _, data = attachment_source(archive, directory + filename)
        meta['scenes'][directory + filename] = digest(data)
        scene = SC6(data)
        draw, asset = ui_renderer(archive, scene, meta, 'popup', directory=directory)
        if filename == 'ui.sc':
            root = scene.exports['bubble_with_button_right']
            bubble, = scene.clip(root)['children']
            face, *_, button = scene.clip(bubble)['children']
            require((face, button) == (22659, 22749), 'Review tutorial layers')
            yield asset('speech', draw(frame_layers(scene, 'speech', bubble, [face])), face)
            yield asset('continue', draw(frame_layers(scene, 'button', button, [22658])), 22658)
            continue
        cells = scene.ds.vector(scene.ds.ref(0), 3, 16)
        for name, clip in scene.exports.items():
            fields, table = scene.clips[clip]
            shape, = fields.values(table, 5, 'H')
            require(fields.field(table, 11) is not None, 'Missing progress grid')
            grid = fields.scalar(table, 11)
            cuts = [scene.ds.read(cells[grid]+i, 'f') for i in (0, 4, 8, 12)]
            # Supersample the small fractional cap widths, preserving the grid origin.
            matrix = np.diag([4, 4, 1])
            image = draw([(idx, v, matrix, (np.ones(4), np.zeros(4)))
                          for idx, v in scene.commands(shape)])
            yield asset(name.removeprefix('9slice_pb_').replace('_', '-'), image,
                        dict(clip=clip, cuts=cuts))
    yield ROOT/'reference/hud/popup-art-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Popup art differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
