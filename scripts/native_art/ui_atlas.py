"""Read only the required ASTC blocks and stretch authored UI grids."""
from io import BytesIO
from PIL import Image
import numpy as np
import texture2ddecoder

from native3d.sctx3d import base_mip
from .apk import attachment_source
from .bundle import ROOT, digest
from .sc6 import rasterize, require


class Atlas:
    """Decode only the blocks touched by each small indicator, even on a 4096px atlas."""
    def __init__(self, data, dtype=np.float64):
        self.dtype = dtype
        payload, meta = base_mip(data)
        self.shape = (meta['height'], meta['width'], 4)
        self.bx, self.by = meta['block']
        self.stride = (meta['width'] + self.bx - 1) // self.bx
        self.blocks = np.frombuffer(payload, dtype=np.uint8).reshape(-1, 16)

    def __getitem__(self, index):
        y, x = index
        ids, inverse = np.unique(y // self.by * self.stride + x // self.bx, return_inverse=True)
        # A horizontal strip of independent ASTC blocks has the same texels as
        # their original locations. Remap the samples back to the source grid.
        data = texture2ddecoder.decode_astc(self.blocks[ids].tobytes(), len(ids) * self.bx,
                                            self.by, self.bx, self.by)
        pixels = np.frombuffer(data, dtype=np.uint8).reshape(self.by, len(ids), self.bx, 4)
        samples = pixels[y % self.by, inverse.reshape(x.shape), x % self.bx]
        return samples[..., [2, 1, 0, 3]].astype(self.dtype) / 255.


def stretch(commands, matrix):
    """Resize the center of a nine-slice mesh, keeping its corners fixed."""
    require(len(commands) == 9 and matrix[0, 1] == matrix[1, 0] == 0, 'Unexpected UI grid')
    for axis in (0, 1):
        a, b, c, d = np.unique(np.concatenate([v[:, axis] for _, v in commands]))
        scale = matrix[axis, axis]
        require((d-a)*scale >= (b-a)+(d-c), 'Overlapping nine-slice corners')
        for _, vertices in commands:
            x = vertices[:, axis]
            vertices[:, axis] = np.interp(x, [a, b, c, d],
                                          [a*scale, a*scale+b-a, d*scale+c-d, d*scale])
        matrix[axis, axis] = 1


def stretch_strip(sc, grid, commands, matrix):
    """Keep the caps of a horizontal three-slice, including reflected and rotated instances."""
    cells = sc.ds.vector(sc.ds.ref(0), 3, 16)
    require(0 <= grid < len(cells), 'Missing SC6 scale grid')
    left, top, right, bottom = (sc.ds.read(cells[grid]+i, 'f') for i in (0, 4, 8, 12))
    vertices = np.concatenate([v[:, :2] for _, v in commands])
    xs, ys = (np.unique(vertices[:, i]) for i in (0, 1))
    require(len(ys) == 2 and np.allclose(ys, (top, bottom), atol=.051),
            'Review horizontal strip limits')
    # Some trim exports retain only a single textured quad.
    if len(commands) == 1:
        require(len(xs) == 2, 'Review strip quad')
        return
    require(len(commands) == 3 and len(xs) == 4 and np.allclose(xs[1:3], (left, right)),
            'Review strip cap divisions')
    a, b, c, d = xs
    scale = np.linalg.norm(matrix[:2, 0])
    require(scale > 0, 'Empty strip transform')
    # For a placement narrower than both caps combined, preserve the original
    # affine transform instead of folding the center back on itself.
    if (d-a)*scale < (b-a)+(d-c):
        return
    for _, points in commands:
        points[:, 0] = np.interp(points[:, 0], xs, [a*scale, a*scale+b-a, d*scale+c-d, d*scale])
    matrix[:2, 0] /= scale


def extent(draw):
    _, vertices, matrix, _ = draw
    xy = (np.column_stack([vertices[:, :2], np.ones(len(vertices))]) @ matrix.T)[:, :2]
    return np.array([xy.min(0), xy.max(0)])


def pixel_bounds(boxes):
    """The integer crop shared by PNG rendering and registration of its top left."""
    x0, y0 = np.floor(boxes[:, 0].min(0) + .001).astype(int)
    x1, y1 = np.ceil(boxes[:, 1].max(0) - .001).astype(int)
    return x0, y0, x1, y1


def render(draws, textures):
    # Keep full-size frames within the small sprite sampler's working set.
    boxes = np.array([extent(d) for d in draws])
    x0, y0, x1, y1 = pixel_bounds(boxes)
    image = Image.new('RGBA', (x1-x0, y1-y0))
    for y in range(y0, y1, 160):
        for x in range(x0, x1, 160):
            right, bottom = min(x1, x+160), min(y1, y+160)
            layers = [draw for draw, ((l, t), (r, b)) in zip(draws, boxes)
                      if l < right and t < bottom and r > x and b > y]
            image.paste(rasterize(layers, textures, [x, y, right, bottom]), (x-x0, y-y0))
    return image


def portrait(scene, clip):
    layers = list(scene.draw_list(clip, 0))
    require({idx for idx, *_ in layers} == {0} and not scene.textures[0]['external'],
            'Review info picture sheets')
    fields, table = scene._texture_data[0]
    data = fields.vector(table, 4, 1)
    return render(layers, {0: Atlas(fields.span(data.start, len(data)))})


def ui_renderer(archive, ui, meta, prefix, *, directory='sc/'):
    """Share only the needed atlas blocks across a window's exported sprites."""
    textures = {}

    def draw(layers):
        for index, *_ in layers:
            if index not in textures:
                name = ui.textures[index]['external']
                _, data = attachment_source(archive, directory+name)
                meta['textures'][name] = digest(data)
                textures[index] = Atlas(data)
        return render(layers, textures)

    def asset(name, image, source):
        data = BytesIO()
        image.save(data, format='PNG')
        png = data.getvalue()
        path = f'assets/hud-native/v19/{prefix}-{name}.png'
        meta['assets'][name] = dict(source=source, path=path, size=image.size, sha256=digest(png))
        return ROOT/'public'/path, png

    return draw, asset



def placed_layer(sc, child, matrix, color):
    """Draw one placement, stretching its grid locally before ancestor transforms."""
    if child in sc.clips and sc.clips[child][0].field(sc.clips[child][1], 11):
        fields, table = sc.clips[child]
        shape, = fields.values(table, 5, 'H')
        commands = list(sc.commands(shape))
        matrix = matrix.copy()
        if len(commands) == 9:
            stretch(commands, matrix)
        else:
            stretch_strip(sc, fields.scalar(table, 11), commands, matrix)
        yield from ((idx, verts, matrix, color) for idx, verts in commands)
    else:
        yield from sc.draw_list(child, 0, matrix, color)


def frame_layers(sc, name, clip_id, layers, frame=0):
    """Resolve selected static layers in display order, including direct nine-slice children."""
    clip = sc.clip(clip_id)
    draws, used = [], []
    for slot, transform, tint in clip['frames'][frame]:
        child = clip['children'][slot]
        if child not in layers:
            continue
        used.append(child)
        matrix = sc.matrix(clip['bank'], transform)
        color = sc.color(clip['bank'], tint)
        draws.extend(placed_layer(sc, child, matrix, color))
    require(used == layers, 'Review ' + name + ' layers')
    return draws
