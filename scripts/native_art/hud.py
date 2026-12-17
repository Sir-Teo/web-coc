"""Rasterize an isolated HUD control at its authored dimensions."""
from io import BytesIO
import numpy as np
from PIL import Image
from .bundle import digest
from .scene_graph import capture_graph
from .static_scene import FrameZeroScene
from .multiply_scene import nodes, compose


def coordinates(poses):
    output = []
    for pose in poses:
        if 'group' in pose:
            output.extend(coordinates(pose['group']))
        else:
            vertices = np.array(pose['vertices']).reshape(-1, 4)
            matrix = np.array(pose['matrix']).reshape(2, 3)
            output.extend(np.column_stack([vertices[:, :2], np.ones(len(vertices))]) @ matrix.T)
    return output


def capture(sc, textures, id_, role, path):
    graph = capture_graph(FrameZeroScene(sc), {role: id_}, allowed_blends=(0, 3, 4, 8))
    xy = np.array(coordinates(nodes(graph, id_, 0, np.eye(3))))
    low, high = np.floor(xy.min(0)).astype(int) - 2, np.ceil(xy.max(0)).astype(int) + 2
    width, height = high - low
    root = np.array([[1, 0, -low[0]], [0, 1, -low[1]], [0, 0, 1]])
    rgba = compose(nodes(graph, id_, 0, root), textures, int(max(width, height)))[:height, :width]
    alpha = rgba[:, :, 3:4]
    rgb = np.divide(rgba[:, :, :3], alpha, out=np.zeros_like(rgba[:, :, :3]), where=alpha > 0)
    pixels = np.round(np.clip(np.concatenate([rgb, alpha], axis=2), 0, 1) * 255).astype(np.uint8)
    encoded = BytesIO()
    Image.fromarray(pixels, 'RGBA').save(encoded, format='PNG')
    png = encoded.getvalue()
    return dict(bounds=[*map(int, low), *map(int, high)], width=int(width), height=int(height),
                path=path, bytes=len(png), sha256=digest(png), rgbaSha256=digest(pixels.tobytes()),
                graph=graph), png
