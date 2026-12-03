#!/usr/bin/env python3
"""Rebuild the Home Laboratory research command and its field progress meter."""
import argparse
import json
from io import BytesIO
from PIL import Image
from native_art.bundle import BUNDLE, ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows
from native_art.ui_frame import FrameRenderer


def build():
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    pins = {r['path']: r['sha256'] for r in manifest['files']
            if r['path'] in ('sc/ui.sc', 'localization/texts.csv')}
    strings = dict((r[0], r[1]) for r in decoded_rows(source('localization/texts.csv', pins))[2:])
    renderer = FrameRenderer('sc/ui.sc', pins)
    original = renderer.art
    renderer.art = original.with_straight_alpha({0, 2, 3, 5})
    button = 'iphone_buildingbutton_upgrade_troop'
    face = renderer.frame(renderer.scene.exports[button], (160, 160), (-80, -80))
    face = face.crop(face.getbbox())

    meter = 'training_progress_bar'
    renderer.art = original
    clip = renderer.scene.exports[meter]
    count = len(renderer.scene.clip(clip)['frames'])
    frames = [renderer.frame(clip, (180, 64), (-90, -38), frame=i) for i in range(count)]
    bounds = frames[0].getbbox()
    require(all(frame.getbbox() == bounds for frame in frames), 'Research meter frame extents changed')
    left, top, right, bottom = bounds
    width, height = right - left, bottom - top
    atlas = Image.new('RGBA', (width * 16, height * ((count + 15) // 16)))
    for i, frame in enumerate(frames):
        atlas.paste(frame.crop(bounds), (i % 16 * width, i // 16 * height))
    catalog = dict(bundle=BUNDLE, sources=pins, research=strings['TID_BUTTON_UPGRADE_TROOPS'],
                   command=dict(export=button, size=list(face.size)),
                   progress=dict(export=meter, frames=count, width=width, height=height,
                                 origin=[90-left, 38-top]))
    files = {ROOT / 'reference/hud/laboratory.json': (json.dumps(catalog, indent=2) + '\n').encode()}
    for name, image in [('command', face), ('progress', atlas)]:
        out = BytesIO()
        image.save(out, 'WEBP', lossless=True, method=6)
        files[ROOT / f'public/assets/hud-native/laboratory-{name}.webp'] = out.getvalue()
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    for path, content in build().items():
        if check:
            require(path.exists() and path.read_bytes() == content, f'Output differs: {path}')
        else:
            path.write_bytes(content)
