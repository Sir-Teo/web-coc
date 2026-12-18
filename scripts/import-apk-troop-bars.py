"""Bake the two troop health timelines into one small, battle atlas."""
from io import BytesIO
import json

import numpy as np
from PIL import Image
from native_art.apk import attachment_source
from native_art.bundle import digest
from native_art.catalog_entry import run
from native_art.sc6 import SC6, require
from native_art.ui_atlas import extent, pixel_bounds, ui_renderer


def generate(archive):
    _, blob = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(blob)
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(blob), textures={}, clips={})
    draw, _ = ui_renderer(archive, ui, meta, 'troop')
    # Register both strips to the same pivot. The enemy rim extends a
    # fraction of a pixel beyond the attacker's right and bottom edges.
    sheet = Image.new('RGBA', (510, 200))
    for side, name in enumerate(('health_bar', 'health_bar_enemy')):
        root = ui.exports[name]
        clip = ui.clip(root)
        require(len(clip['frames']) == 100, 'Review ' + name + ' timeline')
        meta['clips'][name] = dict(id=root, layers=clip['children'])
        for i in range(100):
            layers = list(ui.draw_list(root, i))
            bounds = pixel_bounds(np.array([extent(c) for c in layers]))
            require(bounds == (-25, -20, 25 + side, -11 + side), 'Review ' + name + ' bounds')
            sheet.paste(draw(layers), (51 * (i % 10), side * 100 + 10 * (i // 10)))
    data = BytesIO()
    sheet.save(data, format='PNG', optimize=True)
    path = 'assets/hud-native/v19/troop-health.png'
    meta.update(frameWidth=51, frameHeight=10, columns=10, frames=100,
                origin=[-25, -20], path=path, sha256=digest(data.getvalue()))
    yield 'public/' + path, data.getvalue()
    yield 'reference/hud/troop-bars-19.json', (json.dumps(meta, indent=2) + '\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
