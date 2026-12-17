"""Bake a rigid +X rocket once. The web projectile renderer points +Y along the flight tangent."""
import math

import zstandard

import numpy as np
from PIL import Image

from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native3d.fla2 import Document, flex_map_fields
from native3d.sctx3d import decode_sctx3d


def rocket_trail(source, model):
    row, = records(decoded_rows(source('csv/3d.csv')))[model]
    bindings = records(decoded_rows(source('csv/particle_effects_3d.csv')))[row['ParticleEffect3D']]
    blob = zstandard.ZstdDecompressor().decompress(source('data/particle_emitters_3d.zflex'),
                                                   max_output_size=8 * 1024**2)
    emitters = flex_map_fields(blob, [binding['Emitter'] for binding in bindings])
    parts = {}
    for key, data in emitters.items():
        emitter, render = data['emitter'], data['render']
        clip, = data['movieclip']
        require(clip['swf'] == 'sc/vfx_env.sc' and data['emitterDataVersion'] == 2,
                'Review projectile particle scene')
        _, part = key.rsplit('_', 1)
        offset, = emitter['spawnPointOffset'].values()
        parts[part] = dict(export=clip['name'], scale=render['globalScale'], offset=offset,
                           color=render['color'])
        if part == 'sparks':
            rate, = [c['spawnRate'] for c in emitter['components'] if c['__class'] == 'SpawnRate']
            parts[part].update(rate=rate, lifetime=emitter['lifetime'], gravity=emitter['gravity'][2])
    require(set(parts) == {'smoketrail', 'trailfire', 'source', 'sparks'}, 'Review rocket trail')
    return parts


def rocket_pose(source, model):
    row, = records(decoded_rows(source('csv/3d.csv')))[model]
    camera = records(decoded_rows(source('csv/client_globals.csv')))
    fov = int(camera['3D_CAMERA_FOV'][0]['NumberValue'])
    scale = int(row['ViewportWidth']) / (2 * int(row['CameraDistance']) / 100 * math.tan(math.radians(fov/2)))
    doc = Document(source(row['Geometry']))
    (_, _, info, indices, _, skinned), = doc.meshes()
    require(not skinned and len(doc.nodes) == 1 and doc.nodes[0]['mesh'] == 0, 'Expected one rigid rocket')
    data = doc.vertex_data(info)
    transform = doc.global_matrices()[0]
    xyz = (data['POSITION'] @ transform[:3, :3].T + transform[:3, 3]) * scale
    xy = xyz[:, [1, 0]] * [-1, 1]
    require(xy[:, 1].max() > -xy[:, 1].min(), 'Check rocket orientation')
    texture, _ = decode_sctx3d(source(row['Texture']))
    texels = np.asarray(texture)
    uv = data['TEXCOORD_0'] * texture.size
    # Local side lighting keeps the cylindrical silhouette readable at map scale.
    light = 0.72 + 0.38 * np.maximum(0, data['NORMAL'] @ [-0.3, 0.6, 0.74])
    lo, hi = np.floor(xy.min(axis=0)-1).astype(int), np.ceil(xy.max(axis=0)+1).astype(int)
    w, h = map(int, hi - lo)
    require(0 < w <= 128 and 0 < h <= 128, 'Check rocket scale')
    samples = 4
    pixels = np.zeros((h*samples, w*samples, 4), dtype=np.uint8)
    depth = np.full(pixels.shape[:2], -np.inf)
    screen = (xy - lo) * samples
    for ids in indices.reshape(-1, 3):
        points = screen[ids]
        edges = points[1:] - points[0]
        if abs(np.linalg.det(edges)) < 1e-7:
            continue
        x0, y0 = np.floor(points.min(axis=0)).astype(int)
        x1, y1 = np.ceil(points.max(axis=0)).astype(int)
        y, x = np.mgrid[y0:y1, x0:x1]
        pair = (np.stack((x, y), axis=-1) + 0.5 - points[0]) @ np.linalg.inv(edges)
        weights = np.dstack((1-pair.sum(axis=-1), pair))
        z = weights @ xyz[ids, 2]
        keep = (weights.min(axis=-1) >= -1e-7) & (z > depth[y, x])
        if not keep.any():
            continue
        u, v = (weights[keep] @ uv[ids]).astype(int).T
        color = texels[v, u].copy()
        color[:, :3] = np.minimum(255, color[:, :3] * ((weights[keep] * light[ids]).sum(axis=1))[:, None])
        depth[y[keep], x[keep]] = z[keep]
        pixels[y[keep], x[keep]] = color
    image = Image.fromarray(pixels).resize((w*2, h*2), Image.Resampling.BOX)
    require(image.getbbox() is not None, 'Empty projectile')
    quad = [int(lo[0]), int(lo[1]), 0, 0, int(lo[0]), int(hi[1]), 0, 1,
            int(hi[0]), int(lo[1]), 1, 0, int(hi[0]), int(hi[1]), 1, 1]
    return image, quad
