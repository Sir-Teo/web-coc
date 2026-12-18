#!/usr/bin/env python3
"""Register the hero and Guardian health layers and level fields from the provided client."""
import json

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.catalog_entry import run
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, ui_renderer


def generate(archive):
    _, blob = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(blob)
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(blob), textures={}, assets={}, bars={})
    draw, asset = ui_renderer(archive, ui, meta, 'defender')
    layers = []

    def put(draws):
        l, t, r, b = map(int, pixel_bounds(np.array([extent(d) for d in draws])))
        layers.append(draw(draws))
        return dict(frame=len(layers)-1, origin=[l-1, t-1], size=[r-l, b-t])

    # Both clips stretch the same purple strip. Preserve all transform samples, but
    # store only one small texture instead of hundreds of mostly identical cells.
    fill = 11119
    meta['fill'] = put(list(ui.draw_list(fill, 0)))
    for tag, export in [('hero', 'hero_health_bar_enemy'), ('guardian', 'guardian_health_bar')]:
        root = ui.exports[export]
        movie = ui.clip(root)
        slots = placements(ui, root)
        xp = slots['xp']['id']
        require(movie['children'] == [11065, fill, xp], 'Review layers of '+export)
        bar = put(frame_layers(ui, export, root, [11065]))
        label = placements(ui, xp)['level']
        font = ui.text_field(label['id'])
        badge = ui.clip(xp)
        require(badge['labels'][0] == tag and badge['children'][1] == label['id'],
                'Review level badge for '+export)
        face = put(frame_layers(ui, tag, xp, [badge['children'][0]]))
        samples = []
        baseline = movie['frames'][0]
        xp_matrix = ui.matrix(movie['bank'], baseline[2][1])
        require(np.array_equal(xp_matrix[:2, :2], np.eye(2)), 'Review badge scale')
        for frame in movie['frames']:
            require(len(frame) == 3 and frame[0] == baseline[0] and frame[2] == baseline[2] and
                    frame[1][0] == 1 and frame[1][2] == 65535,
                    'Review static bar and fill tint')
            m = ui.matrix(movie['bank'], frame[1][1])
            require(m[0, 1] == 0 and m[1, 0] == 0, 'Review fill rotation')
            samples.append([round(float(v), 6) for v in (m[0, 2], m[1, 2], m[0, 0], m[1, 1])])
        require(len(samples) == 194 and all(b[2] > a[2] for a, b in zip(samples, samples[1:])),
                'Review health progression')
        meta['bars'][tag] = dict(export=export, clip=root, bar=bar, badge=face, xp=slots['xp'],
                                 label=label, font=font['font'], fontSize=font['fontSize'],
                                 samples=samples)
    # The attacking hero uses the same level badge but a centered plate,
    # a green fill and a separate meter for repeated equipment activations.
    export = 'hero_health_bar'
    root = ui.exports[export]
    slots = placements(ui, root)
    movie = ui.clip(root)
    green = slots['progress_bar']['id']
    charges = slots['hero_ability_charges']['id']
    require(movie['children'] == [charges, 11065, green, 11146, 11101, meta['bars']['hero']['xp']['id']],
            'Review attacking hero layers')
    # The fill has a different additive AND multiplicative color at every
    # position. Bake both layers together to preserve the full transform.
    require(len(movie['frames']) == 101, 'Review hero health progression')
    start = len(layers)
    for i, frame in enumerate(movie['frames']):
        require(len(frame) == 6 and frame[:2] == movie['frames'][0][:2] and
                frame[-1] == movie['frames'][0][-1] and frame[2][0] == 2,
                'Review hero health layers')
        cell = put(frame_layers(ui, export, root, [11065, green], i))
        require(cell['origin'] == [-38, -31] and cell['size'] == [75, 13],
                'Review hero strip registration')
    meta['attacker'] = dict(export=export, clip=root, first=start, last=cell['frame'],
                            origin=cell['origin'], xp=slots['xp'])
    # Use the completed purple steps, omitting transient blue charge-up effects.
    steps = ui.clip(charges)
    pose = ui.matrix(movie['bank'], movie['frames'][0][0][1])
    require(pose[0, 0] == pose[1, 1] and pose[0, 1] == pose[1, 0] == 0,
            'Review charge placement')
    frames = []
    for count in range(4):
        frame = steps['labels'].index(f'charge_{count:02d}_complete') if count else 0
        frames.append(put(frame_layers(ui, 'charges', charges, [5207, 5209, 5211, 5213][:count+1], frame)))
    meta.update(charges=dict(slots['hero_ability_charges'],
                scale=float(pose[0, 0]), frames=frames))
    # Transparent gutters prevent adjacent health percentages leaking into
    # the level badge and meter edges during fractional camera zoom.
    w = max(im.width for im in layers) + 2
    h = max(im.height for im in layers) + 2
    meta.update(frameWidth=w, frameHeight=h)
    columns = 11
    sheet = Image.new('RGBA', (w*columns, h*((len(layers)+columns-1)//columns)))
    for i, image in enumerate(layers):
        sheet.paste(image, (i%columns*w+1, i//columns*h+1))
    path, data = asset('health', sheet, dict(fill=fill, layers=len(layers)))
    yield str(path.relative_to(ROOT)), data
    yield 'reference/hud/defender-bars-19.json', (json.dumps(meta, separators=(',', ':'))+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
