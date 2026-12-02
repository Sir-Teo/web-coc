"""Paint the two authored attack UI size popups, retaining their nine-slice borders."""
import struct

import numpy as np
from PIL import Image

from .sc6 import require


def deployment_dialog_art(ui, asset):
    scene = ui.scene
    grids = scene.ds.vector(scene.ds.ref(0), 3, 16)

    def parts(id_, frame=0):
        clip = scene.clip(id_)
        for index, transform, tint in clip['frames'][frame]:
            yield (clip['names'][index], clip['children'][index],
                   scene.matrix(clip['bank'], transform), scene.color(clip['bank'], tint))

    def paint(image, clip, origin, frame=0, keep=None):
        for name, child, matrix, color in parts(clip, frame):
            if child in scene.textfields or (keep is not None and name not in keep):
                continue
            at = np.array(origin) + matrix[:2, 2]
            if child in scene.shapes:
                ui.paint(image, scene.draw_list(child, 0, matrix, color), tuple(-np.array(origin)))
                continue
            f, t = scene.clips[child]
            if f.field(t, 11) is None:
                require(np.allclose(matrix[:2, :2], np.eye(2)), 'Unexpected nested popup transform')
                paint(image, child, at.round().astype(int))
                continue
            shapes = f.values(t, 5, 'H')
            require(len(shapes) == 1 and shapes[0] in scene.shapes, 'Unexpected popup grid')
            draws = list(scene.draw_list(shapes[0], 0, np.eye(3), color))
            xy = np.concatenate([v[:, :2] @ m[:2, :2].T + m[:2, 2] for _, v, m, _ in draws])
            require(np.allclose(xy.min(0), 0), 'Unexpected popup grid origin')
            source = ui.sprite(draws)
            w, h = np.rint(xy.max(0) * matrix.diagonal()[:2]).astype(int)
            l, u, r, b = map(round, struct.unpack('<4f', scene.ds.span(grids[f.scalar(t, 11)], 16)))
            sx, sy = [0, l, r, source.width], [0, u, b, source.height]
            dx, dy = [0, l, w - source.width + r, w], [0, u, h - source.height + b, h]
            for y in range(3):
                for x in range(3):
                    tile = source.crop((sx[x], sy[y], sx[x+1], sy[y+1]))
                    size = (dx[x+1] - dx[x], dy[y+1] - dy[y])
                    require(min(size) > 0, 'Invalid target size for popup grid')
                    image.alpha_composite(tile.resize(size, Image.Resampling.BILINEAR),
                                          (round(at[0]) + dx[x], round(at[1]) + dy[y]))

    for short, export, height in [('phone', 'attack_ui_size_popup_one_row', 505),
                                  ('tablet', 'attack_ui_size_popup', 600)]:
        clip = scene.exports[export]
        image = Image.new('RGBA', (800, height))
        origin = (400, round(height / 2))
        paint(image, clip, origin, keep={''})
        asset('deploy-popup-' + short, image)

    # The slider's frame 59 exposes the complete fill. Each layer is independent of the knob.
    slider = scene.exports['attack_ui_size_popup']
    named = {name: child for name, child, _, _ in parts(slider) if name}
    for name, layer in [('close', 'close'), ('reset', 'reset_button')]:
        face = Image.new('RGBA', (100, 100))
        paint(face, named[layer], (50, 50))
        asset('deploy-' + name, face.crop(face.getbbox()))
    for name, layer, frame in [('track', '', 0), ('fill', 'slider_filling', 59)]:
        face = Image.new('RGBA', (660, 40))
        paint(face, named['slider'], (0, 0), frame, {layer})
        asset('deploy-slider-' + name, face.crop(face.getbbox()))
    asset('deploy-slider-knob', ui.sprite(scene.draw_list(named['slider_knob'], 0)))
    toggle = named['on_off_button']
    require(scene.clip(toggle)['labels'] == ['active', 'inactive'], 'Unexpected row switch order')
    for frame, name in enumerate(['on', 'off']):
        face = Image.new('RGBA', (154, 70))
        paint(face, toggle, (77, 35), frame)
        asset('deploy-rows-' + name, face.crop(face.getbbox()))
