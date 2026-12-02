#!/usr/bin/env python3
"""Rebuild the earned Home sceneries, thumbnails and associated music from the pinned client."""
import argparse
from io import BytesIO
import json

import numpy as np
from PIL import Image, ImageChops

from native_art.bundle import BUNDLE, ROOT, digest, source
from native_art.sc6 import SC6, decode_sctx, rasterize, require
from native_art.source_csv import decoded_rows, records

PINS = {
    'logic/village_backgrounds.csv': 'e6d092afe06d07fb0e74cd71c178550a2e41c0dde084095ac445f2023d84528c',
    'csv/client_globals.csv': '2844ea910bc4c464fc38b8be35eee81cacdf186648976cdeb311e58a52bd717d',
    'sc/background_gamearea.sc': '33b0f40359a7309c451ed62eb55db5c0cf353d28e11012c0d16143ba5e3138a8',
    'sc/background_player.sc': '36cbdffa29a6bfdf1799c428b79473a7982568cb4541c734262b2c5300de00e4',
}
CROP = (-1888, -1152, 1808, 1392)
URL = '/assets/environment/classic-home.webp'


class Layer:
    def __init__(self, path, pins):
        self.scene = SC6(source(path, pins))
        self.textures = [np.asarray(self.scene.embedded_texture(i), dtype=np.float32) / 255
                         for i in range(len(self.scene.textures))]

    def draw(self, canvas, object_id, matrix, color):
        if object_id in self.scene.clips:
            for child in self.scene.instances(object_id, 0):
                self.draw_child(canvas, child, matrix, color)
            return
        for texture, vertices in self.scene.commands(object_id):
            xy = vertices[:, :2] @ matrix[:2, :2].T + matrix[:2, 2]
            low = np.maximum(np.floor(xy.min(0)).astype(int), [0, 0])
            high = np.minimum(np.ceil(xy.max(0)).astype(int), canvas.size)
            for y in range(low[1], high[1], 256):
                for x in range(low[0], high[0], 256):
                    bounds = [x, y, min(x + 256, high[0]), min(y + 256, high[1])]
                    patch = rasterize([(texture, vertices, matrix, color)], self.textures, bounds)
                    canvas.alpha_composite(patch, (x, y))

    def draw_child(self, canvas, child, matrix, color):
        if child['name'] == 'camera_bounds':
            return
        mul, add = color
        cmul, cadd = child['color']
        transform = matrix @ child['matrix']
        tint = (mul * cmul, add + mul * cadd)
        if child['blend'] == 0:
            self.draw(canvas, child['id'], transform, tint)
            return
        require(child['blend'] == 8, 'Unexpected Classic blend mode')
        # The water highlight is an additive group over the already opaque sea.
        group = Image.new('RGBA', canvas.size)
        self.draw(group, child['id'], transform, tint)
        bounds = group.getbbox()
        if bounds:
            group = group.crop(bounds)
            black = Image.new('RGB', group.size)
            black.paste(group, mask=group.getchannel('A'))
            canvas.paste(ImageChops.add(canvas.crop(bounds).convert('RGB'), black), bounds[:2])


def ground(row, base, foreground):
    base_export = 'Player_village_bg'
    root = base.scene.exports[base_export]
    fg_id = foreground.scene.exports[row['Foreground']]
    left, top, right, bottom = CROP
    canvas = Image.new('RGBA', (right-left, bottom-top), (12, 18, 13, 255))
    matrix = np.array([[1., 0., -left], [0., 1., -top], [0., 0., 1.]])
    color = (np.ones(4), np.zeros(4))
    attached = False
    for child in base.scene.instances(root, 0):
        if child['name'] == 'Chronos_BG_Background':
            require(not row.get('Background'), 'Unexpected Home background attachment')
            continue
        if child['name'] == 'Chronos_BG_Foreground':
            require(not attached and child['blend'] == 0, 'Unexpected foreground attachment')
            foreground.draw(canvas, fg_id, matrix @ child['matrix'], child['color'])
            attached = True
        else:
            base.draw_child(canvas, child, matrix, color)
    require(attached, 'Missing Classic foreground attachment')
    size = (2048, round(2048 * canvas.height / canvas.width))
    buffer = BytesIO()
    canvas.convert('RGB').resize(size, Image.Resampling.LANCZOS).save(
        buffer, 'WEBP', quality=91, method=6)
    return buffer.getvalue()


def build():
    backgrounds = records(decoded_rows(source('logic/village_backgrounds.csv', PINS)))
    row = backgrounds['HomeDefault'][0]
    artifact = ground(row, Layer(row['BaseSWF'], PINS), Layer(row['SWF'], PINS))
    globals_ = records(decoded_rows(source('csv/client_globals.csv', PINS)))
    keys = ['INITIAL_ZOOM_PHONE', 'INITIAL_ZOOM_PHONE_WIDESCREEN', 'INITIAL_ZOOM_TABLET',
            'CAMERA_EXTRA_BOUNDS_HOME', 'CAMERA_EXTRA_BOUNDS_TOP_HOME', 'CAMERA_EXTRA_BOUNDS_BOTTOM_HOME']
    manifest = dict(bundle=BUNDLE, sources=PINS, scenery=row['Name'], base='Player_village_bg',
                    foreground=row['Foreground'], frame=0, crop=CROP,
                    fieldCenter=[-0.6, 29.45], sourceTile=[56, 42],
                    cameraSourceValues={k: int(globals_[k][0]['NumberValue']) for k in keys},
                    image=dict(path=URL, size=Image.open(BytesIO(artifact)).size, sha256=digest(artifact)))
    outputs = {ROOT / ('public' + URL): artifact, ROOT / 'reference/scenery/classic.json':
               (json.dumps(manifest, indent=2) + '\n').encode()}
    client = {f['path']: f['sha256'] for f in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files']}
    strings = {k: v for k, v, *_ in decoded_rows(source('localization/texts.csv', client))[2:]}
    choices = []
    for rows in backgrounds.values():
        variant = rows[0]
        if variant.get('HomeType') != 'HOME' or variant.get('FreeBackground') != 'TRUE':
            continue
        name = variant['Name']
        slug = 'classic' if name == 'HomeDefault' else name.lower()
        path = URL if slug == 'classic' else f'/assets/environment/home-{slug}.webp'
        base_path = variant.get('BaseSWF') or row['BaseSWF']
        if slug != 'classic':
            outputs[ROOT / ('public' + path)] = ground(variant, Layer(base_path, client), Layer(variant['SWF'], client))
        thumb = variant['Thumbnail']
        img = decode_sctx(source(thumb, client))
        stream = BytesIO()
        img.save(stream, 'WEBP', quality=92, method=6)
        thumb_path = f'/assets/hud-native/scenery-{slug}.webp'
        outputs[ROOT / ('public' + thumb_path)] = stream.getvalue()
        sources = [base_path, variant['SWF'], thumb]
        music = variant.get('Music')
        if music:
            sources.append(music)
            outputs[ROOT / 'public/assets/audio' / music] = source(music, client)
        choices.append(dict(id=slug, name=strings[variant['TID']], townHall=int(variant.get('RequiredTHLevel') or 1),
                            terrain=path, thumbnail=thumb_path, music=f'assets/audio/{music}' if music else None,
                            sources={k: client[k] for k in sources}))
    outputs[ROOT / 'reference/scenery/home-choices.json'] = (json.dumps(choices, indent=2) + '\n').encode()
    return outputs


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for path, data in build().items():
        if args.check:
            require(path.is_file() and path.read_bytes() == data, f'Outdated {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        print(f'{path.relative_to(ROOT)} ({len(data):,} bytes)')
