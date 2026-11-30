"""Rasterize pinned UI and campaign scene layers at their authored size."""
import numpy as np
from PIL import Image

from .bundle import source
from .sc6 import SC6, decode_ktx_astc, rasterize, require


class Artwork:
    def __init__(self, path, pins):
        self.path = path
        self.scene = SC6(source(path, pins), max_decompressed_bytes=512 * 1024**2)
        self.textures = {}

    def paint(self, image, draws, origin=(0, 0)):
        for texture, vertices, matrix, color in draws:
            xy = vertices[:, :2] @ matrix[:2, :2].T + matrix[:2, 2]
            low = np.maximum(np.floor(xy.min(0)).astype(int), origin)
            high = np.minimum(np.ceil(xy.max(0)).astype(int), np.add(origin, image.size))
            if texture not in self.textures:
                # The map's RGB565 atlas slot also carries an embedded ASTC KTX.
                if self.path == 'sc/map.sc' and texture == 4:
                    f, table = self.scene._texture_data[texture]
                    values = f.vector(table, 4, 1)
                    atlas = decode_ktx_astc(f.span(values.start, len(values)))
                    require(atlas.size == (504, 694), 'Map atlas dimensions changed')
                else:
                    atlas = self.scene.embedded_texture(texture)
                self.textures[texture] = np.asarray(atlas, dtype=np.float32) / 255
            for y in range(low[1], high[1], 256):
                for x in range(low[0], high[0], 256):
                    bounds = [x, y, min(x + 256, high[0]), min(y + 256, high[1])]
                    patch = rasterize([(texture, vertices, matrix, color)], self.textures, bounds)
                    image.alpha_composite(patch, (x - origin[0], y - origin[1]))

    def sprite(self, draws):
        draws = list(draws)
        xy = np.concatenate([v[:, :2] @ m[:2, :2].T + m[:2, 2] for _, v, m, _ in draws])
        low, high = np.floor(xy.min(0)).astype(int), np.ceil(xy.max(0)).astype(int)
        image = Image.new('RGBA', tuple(high - low))
        self.paint(image, draws, low)
        return image

    def layers(self, clip, ids):
        for p in self.scene.instances(clip, 0):
            if p['id'] in ids:
                require(p['blend'] == 0, 'Unsupported UI layer blend')
                yield from self.scene.draw_list(p['id'], 0, p['matrix'], p['color'])
