#!/usr/bin/env python3
"""Pack the six Home Village resource indicators from the supplied UI timeline."""
import argparse
from io import BytesIO
import json
from zipfile import ZipFile

from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.hud import capture
from native_art.sc6 import SC6, require
from native_art.ui_atlas import Atlas


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(display)
    path = 'assets/hud-native/v19/collection.png'
    textures = {}
    metadata = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                    displaySha256=digest(display), textures={}, path=path, frames={})
    frames = []
    for kind, resource in [('goldmine', 'gold'), ('collector', 'elixir'), ('darkdrill', 'dark_elixir')]:
        indices = []
        for suffix in ('', '_full'):
            name = 'building_resources_' + resource + suffix
            root = sc.exports[name]
            clip = sc.clip(root)
            require(len(clip['frames']) == 1, 'Expected a static indicator')
            for shape in clip['children']:
                for index, _ in sc.commands(shape):
                    if index in textures:
                        continue
                    atlas = sc.textures[index]['external']
                    _, data = attachment_source(archive, 'sc/' + atlas)
                    metadata['textures'][atlas] = digest(data)
                    textures[index] = Atlas(data)
            asset, png = capture(sc, textures, root, kind, path)
            if not frames:
                metadata['bounds'] = asset['bounds']
            require(asset['bounds'] == metadata['bounds'], 'Indicator registration changed')
            indices.append(dict(index=len(frames), export=name, id=root, rgbaSha256=asset['rgbaSha256']))
            frames.append(Image.open(BytesIO(png)).convert('RGBA'))
        require(indices[0]['rgbaSha256'] != indices[1]['rgbaSha256'], 'Full frame missing')
        metadata['frames'][kind] = indices
    w, h = frames[0].size
    sheet = Image.new('RGBA', (w * len(frames), h))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i * w, 0))
    encoded = BytesIO()
    sheet.save(encoded, format='PNG')
    data = encoded.getvalue()
    metadata.update(frameWidth=w, frameHeight=h, sha256=digest(data))
    yield ROOT / 'public' / path, data
    yield ROOT / 'reference/hud/collection-19.json', (json.dumps(metadata, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        outputs = list(generate(archive))
    for path, data in outputs:
        if args.check:
            require(path.read_bytes() == data, f'Collection indicator differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print('6 frames,', len(outputs[0][1]), 'PNG bytes')
