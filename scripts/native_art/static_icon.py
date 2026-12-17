"""Render one source pose with a shared cache of only the needed texture sheets."""
import numpy as np
from PIL import Image

from .apk import attachment_source
from .bundle import digest
from .hud import coordinates
from .multiply_scene import compose, nodes
from .sc6 import require
from .scene_graph import capture_graph
from .ui_atlas import Atlas


class IconTextures(dict):
    def __init__(self, archive, scene, meta):
        super().__init__()
        self.archive = archive
        self.scene = scene
        self.meta = meta

    def __missing__(self, index):
        name = self.scene.textures[index]['external']
        _, data = attachment_source(self.archive, 'sc/' + name)
        self.meta['textures'][name] = digest(data)
        self[index] = Atlas(data)
        return self[index]


def static_pose(scene, name, textures, cell=96, *, background=None, omit_glows=False, frame=0):
    """Sample one static pose at the final icon resolution, including building shadows."""
    clip = scene.exports[name]
    empty = set()

    def visit(i):
        if i in scene.textfields:
            empty.add(i)
        elif i in scene.clips:
            for child in scene.clip(i)['children']:
                visit(child)

    visit(clip)
    graph = capture_graph(scene, {name: clip}, empty_bounds=empty, allowed_blends=(0, 3, 4, 8))
    xy = np.array(coordinates(nodes(graph, clip, frame, np.eye(3))))
    lo, hi = xy.min(0), xy.max(0)
    scale = (cell - 4) / max(hi - lo)
    x, y = cell / 2 - (hi + lo) * scale / 2
    matrix = np.array([[scale, 0, x], [0, scale, y], [0, 0, 1]])
    layers = nodes(graph, clip, frame, matrix)
    if omit_glows:
        # A transparent cutout has no destination color for Screen or Add.
        layers = [layer for layer in layers if layer['blend'] not in (4, 8)]
    rgba = compose(layers, textures, cell, background=background)
    alpha = rgba[:, :, 3:4]
    rgb = np.divide(rgba[:, :, :3], alpha, out=np.zeros_like(rgba[:, :, :3]), where=alpha > 0)
    image = Image.fromarray(np.round(np.clip(np.concatenate([rgb, alpha], axis=2), 0, 1)*255).astype('uint8'))
    require(image.getbbox(), f'No pixels in {name}')
    return image, matrix
