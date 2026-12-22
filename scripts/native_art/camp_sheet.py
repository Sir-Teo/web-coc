"""Bake a troop's walking phases and resting pose into one row of square cells."""
from io import BytesIO
import json
from math import ceil

import numpy as np
from PIL import Image
from .bundle import ROOT
from .hud import coordinates
from .multiply_scene import compose, nodes
from .sc6 import require

WORLD_PIXELS = json.loads((ROOT/'src/game/world-scale.json').read_text())['pixelsPerSourceUnit']
# The opening view of a Retina desktop draws 1.67 canvas pixels per world pixel and a phone 1.2 to
# 1.33. Below that a troop is stretched on screen, and softer than the buildings beside it.
DENSITY = 1.7
MIN_CELL, MAX_CELL, STEP = 96, 512, 32


def bounds(poses):
    """Top, bottom and a width centered on the ground point that holds every pose."""
    points = np.concatenate([np.array(coordinates(nodes(g, root, f, np.eye(3)))) * scale
                             for g, root, f, scale, _ in poses])
    top, bottom = points[:, 1].min(), points[:, 1].max()
    return top, bottom, max(2 * np.abs(points[:, 0]).max(), bottom - top)


def cell_for(width):
    """The cell, a multiple of 32, that keeps `width` source units sharp in the opening view."""
    wanted = ceil((width * WORLD_PIXELS * DENSITY + 4) / STEP) * STEP
    return min(MAX_CELL, max(MIN_CELL, wanted))


def bake(poses, cell):
    """`poses` are (graph, root, frame, scale, textures) rows, the resting pose last."""
    top, bottom, width = bounds(poses)
    # One transform for every pose. Keep the original ground point and airborne offset.
    zoom = (cell - 4) / width
    ground = (cell - (top + bottom) * zoom) / 2
    atlas = Image.new('RGBA', (cell * len(poses), cell))
    for i, (graph, root, frame, scale, textures) in enumerate(poses):
        matrix = np.array([[zoom * scale, 0, cell / 2], [0, zoom * scale, ground], [0, 0, 1]])
        rgba = compose(nodes(graph, root, frame, matrix), textures, cell)
        alpha = rgba[:, :, 3:]
        rgb = np.divide(rgba[:, :, :3], alpha, out=np.zeros_like(rgba[:, :, :3]), where=alpha > 0)
        pixels = np.round(np.clip(np.concatenate([rgb, alpha], axis=2), 0, 1) * 255).astype('uint8')
        image = Image.fromarray(pixels)
        require(image.getbbox(), 'Empty pose')
        atlas.paste(image, (i * cell, 0))
    # Measure opaque idle pixels in source space. Transparent padding and the
    # translucent ground shadow must not pull airborne impact points downward.
    ys, xs = np.where(np.array(image.getchannel('A')) >= 240)
    require(len(xs) > 0, 'No solid body')
    body = dict(top=round(float((ground - ys.min()) / zoom), 3),
                bottom=round(float((ground - ys.max() - 1) / zoom), 3),
                width=round(float(xs.max() - xs.min() + 1) / zoom, 3))
    output = BytesIO()
    atlas.save(output, 'WEBP', quality=90, method=6)
    return output.getvalue(), dict(cell=cell, body=body, walkFrames=len(poses) - 1,
                                   span=round(float(cell / zoom), 3),
                                   origin=round(float(ground / cell), 5))
