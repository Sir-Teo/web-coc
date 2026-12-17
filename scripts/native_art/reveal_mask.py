"""Compile the single moving strip inside the level 18 Tesla's fixed aperture."""
import numpy as np

from .opaque_mask import clip_triangle, cross
from .sc6 import require


def triangles(vertices):
    for i in range(len(vertices)-2):
        tri = vertices[i:i+3]
        area = cross(tri[1, :2]-tri[0, :2], tri[2, :2]-tri[0, :2])
        if abs(area) > 1e-10:
            yield tri if area > 0 else tri[::-1]


class RevealMaskScene:
    """Keep unmasked layers and frame indices. Clip only the moving shape, preserving UVs."""
    def __init__(self, source, name, sheets):
        self.source = source
        self.shapes = dict(source.shapes)
        self.commands_by_id = {}
        self.root = source.exports[name]
        clip = source.clip(self.root)
        # Preserve slot numbers for all unmasked children. Unreferenced modifier
        # slots share an empty shape so the graph contains no mask commands.
        empty = max(*source.clips, *source.shapes, *source.modifiers, *source.textfields) + 1
        self.commands_by_id[empty] = []
        self.shapes[empty] = None
        children = [empty if child in source.modifiers else child for child in clip['children']]
        frames, names, blends = [], list(clip['names']), list(clip['blending'])
        cache = {}
        for frame in clip['frames']:
            if not frame:
                frames.append([])
                continue
            ids = [children[slot] for slot, _, _ in frame]
            a, b, c = [i for i, child in enumerate(ids) if child == empty]
            require([source.modifiers[clip['children'][frame[i][0]]] for i in (a, b, c)] == [38, 39, 40]
                    and b == a+2 and c-b in (1, 2), 'Review reveal mask order')
            require(all(frame[i][1:] == [65535, 65535] and not blends[frame[i][0]]
                        for i in (a, a+1, b, c)), 'Review mask transforms')
            output = frame[:a]
            if c == b+2:
                slot, transform, tint = frame[b+1]
                key = (ids[a+1], ids[b+1], transform)
                if key not in cache:
                    nested = source.clip(ids[b+1])
                    require(nested['frames'] == [[[0, 65535, 65535]]] and not nested['blending'][0],
                            'Review masked tower animation')
                    matrix = source.matrix(clip['bank'], transform)
                    commands = self.clip_body(ids[a+1], nested['children'][0], matrix, sheets)
                    shape = empty + len(cache) + 1
                    self.commands_by_id[shape] = commands
                    self.shapes[shape] = None
                    cache[key] = len(children)
                    children.append(shape)
                    names.append(names[slot])
                    blends.append(blends[slot])
                output.append([cache[key], transform, tint])
            frames.append(output + frame[c+1:])
        self.reveal = dict(clip, children=children, names=names, blending=blends, frames=frames)

    def clip_body(self, mask, body, matrix, sheets):
        polygons = []
        inv = np.linalg.inv(matrix)
        for tex, vertices in self.source.commands(mask):
            require(np.all(vertices[:, 2:] == vertices[0, 2:]), 'Expected a solid mask')
            sheet = sheets[tex]
            h, w = sheet.shape[:2]
            x, y = np.floor(vertices[0, 2:] / 65535 * [w, h] - .5).astype(int)
            ys, xs = np.mgrid[y:y+2, x:x+2]
            require(np.all(sheet[ys, xs][:, :, 3] == 1), 'Mask texel is translucent')
            points = np.column_stack([vertices[:, :2], np.ones(len(vertices))]) @ inv[:2].T
            polygons.extend(triangles(points))
        return [(tex, clipped) for tex, vertices in self.source.commands(body)
                for tri in triangles(vertices) for polygon in polygons
                for clipped in clip_triangle(tri, polygon)]

    def __getattr__(self, name):
        return getattr(self.source, name)

    def clip(self, index):
        return self.reveal if index == self.root else self.source.clip(index)

    def commands(self, index):
        return self.commands_by_id[index] if index in self.commands_by_id else self.source.commands(index)
