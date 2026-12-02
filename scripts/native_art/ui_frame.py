"""Bake UI frames with authored scaling grids, masks and layered blend modes."""
import struct

import numpy as np
from PIL import Image, ImageChops

from .sc6 import require
from .ui_artwork import Artwork


def pixel_bounds(draws):
    xy = np.concatenate([v[:, :2] @ m[:2, :2].T + m[:2, 2] for _, v, m, _ in draws])
    return np.floor(xy.min(0)).astype(int), np.ceil(xy.max(0)).astype(int)


def composite(image, layer, blend):
    if blend == 0:
        image.alpha_composite(layer)
        return
    require(blend in (3, 4, 8), f'Unknown UI blend {blend}')
    box = layer.getbbox()
    if not box:
        return
    dst = np.asarray(image.crop(box), dtype=np.float32) / 255
    src = np.asarray(layer.crop(box), dtype=np.float32) / 255
    a, b = src[:, :, 3:], dst[:, :, 3:]
    s, d = src[:, :, :3] * a, dst[:, :, :3] * b
    alpha = a + b * (1 - a)
    if blend == 3:
        rgb = s * d + s * (1 - b) + d * (1 - a)
    elif blend == 4:
        rgb = s + d * (1 - s)
    else:
        rgb = np.minimum(s + d, alpha)
    rgba = np.dstack([rgb / np.maximum(alpha, 1e-8), alpha])
    image.paste(Image.fromarray(np.rint(rgba.clip(0, 1) * 255).astype(np.uint8)), box)


def axis_cuts(length, near, far):
    if length < near + far:
        edge = round(length * near / (near + far))
        return (0, edge, edge, length)
    return (0, near, length - far, length)


class FrameRenderer:
    def __init__(self, path, pins):
        self.art = Artwork(path, pins)
        self.scene = self.art.scene
        self.grids = self.scene.ds.vector(self.scene.ds.ref(0), 3, 16)

    def grid(self, image, node, matrix, color, origin):
        scene = self.scene
        f, t = scene.clips[node]
        shape, = f.values(t, 5, 'H')
        draws = list(scene.draw_list(shape, 0, color=color))
        low, _ = pixel_bounds(draws)
        base = self.art.sprite(draws)
        matrix_draws = list(scene.draw_list(shape, 0, matrix, color))
        pos, end = pixel_bounds(matrix_draws)
        w, h = end - pos
        require(abs(matrix[0, 1]) < .02 and abs(matrix[1, 0]) < .02, 'Unexpected rotated UI grid')
        cuts = struct.unpack('<4f', scene.ds.span(self.grids[f.scalar(t, 11)], 16))
        l, top, r, bottom = np.rint(cuts - np.tile(low, 2)).astype(int)
        sx, sy = (0, l, r, base.width), (0, top, bottom, base.height)
        dx, dy = axis_cuts(w, l, base.width-r), axis_cuts(h, top, base.height-bottom)
        face = Image.new('RGBA', (w, h))
        for i in range(3):
            for j in range(3):
                size = dx[i+1]-dx[i], dy[j+1]-dy[j]
                if min(size) > 0:
                    patch = base.crop((sx[i], sy[j], sx[i+1], sy[j+1]))
                    face.paste(patch.resize(size, Image.Resampling.BILINEAR), (dx[i], dy[j]))
        if matrix[0, 0] < 0:
            face = face.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if matrix[1, 1] < 0:
            face = face.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        image.alpha_composite(face, tuple(pos - origin))

    def paint(self, image, node, origin, matrix, color, omit, frame=0):
        scene = self.scene
        if node in omit:
            return
        if node in scene.shapes:
            self.art.paint(image, scene.draw_list(node, 0, matrix, color), origin)
            return
        if node in scene.textfields:
            return
        f, t = scene.clips[node]
        if f.field(t, 11):
            self.grid(image, node, matrix, color, origin)
            return
        clip = scene.clip(node)
        dest = image
        mask = None
        for i, transform, tint in clip['frames'][frame]:
            child = clip['children'][i]
            if child in omit:
                continue
            if child in scene.modifiers:
                command = scene.modifiers[child]
                if command == 38:
                    require(mask is None, 'Unexpected nested UI mask')
                    mask = dest = Image.new('RGBA', image.size)
                elif command == 39:
                    require(mask is dest, 'Missing UI mask')
                    dest = Image.new('RGBA', image.size)
                else:
                    require(command == 40 and mask is not None, 'Unexpected UI mask end')
                    dest.putalpha(ImageChops.multiply(dest.getchannel('A'), mask.getchannel('A')))
                    image.alpha_composite(dest)
                    mask, dest = None, image
                continue
            mul, add = scene.color(clip['bank'], tint)
            placed = matrix @ scene.matrix(clip['bank'], transform)
            blend = clip['blending'][i]
            layer = Image.new('RGBA', image.size) if blend else dest
            self.paint(layer, child, origin, placed, (color[0]*mul, color[1]+color[0]*add), omit)
            if blend:
                composite(dest, layer, blend)
        require(mask is None, 'Unclosed UI mask')

    def frame(self, node, size, origin, omit=(), frame=0):
        image = Image.new('RGBA', size)
        self.paint(image, node, np.array(origin), np.eye(3), (np.ones(4), np.zeros(4)), omit, frame)
        return image
