#!/usr/bin/env python3
"""Verify village collection rules and pack resource indicators."""
import argparse
from io import BytesIO
import json
from zipfile import ZipFile

from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.hud import capture
from native_art.sc6 import SC6, rasterize, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import Atlas


def collection_rules(archive, metadata):
    table = archive.read('assets/logic/globals.csv')
    resources = archive.read('assets/logic/buildings.csv')
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) >= 2}
    rule = 'COLLECT_ALL_RESOURCES_AT_ONCE'
    row, = records(decoded_rows(table))[rule]
    require(row.get('BooleanValue') == 'TRUE', 'Review collection scope')
    definitions = records(decoded_rows(resources))
    metadata.update(globalsSha256=digest(table), buildingsSha256=digest(resources),
                    textsSha256=digest(texts), rule=rule, collectAll=True,
                    label=labels['TID_BUTTON_COLLECT'],
                    storageFull=labels['TID_RESOURCE_STORAGE_FULL'],
                    partialPurchase=labels['TID_BUY_RESOURCES_STORAGE_FULL'].replace(r'\n', ' '),
                    producers={})
    for name, key, resource in [('Gold Mine', 'goldmine', 'Gold'),
                                ('Elixir Collector', 'collector', 'Elixir'),
                                ('Dark Elixir Drill', 'darkdrill', 'DarkElixir')]:
        rows = definitions[name]
        require({r.get('ProducesResource') for r in rows if r.get('ProducesResource')} == {resource},
                'Review resource type for ' + name)
        metadata['producers'][key] = resource


def flight_icons(archive, sc, textures, metadata):
    # Keep the authored origin at the center of each cell, including the coin's
    # asymmetric shadow. The "2" exports belong to the second village.
    path = 'assets/hud-native/v19/collection-flight.png'
    sheet = Image.new('RGBA', (52 * 3, 52))
    frames = {}
    for index, (kind, stem) in enumerate([('gold', 'gold'), ('elixir', 'elixir'),
                                           ('dark', 'dark_elixir')]):
        name = 'icon_' + stem + '1_fly_to_hud'
        root = sc.exports[name]
        require(len(sc.clip(root)['frames']) == 1, 'Review wallet flight clip')
        layers = list(sc.draw_list(root, 0))
        for key, *_ in layers:
            if key not in textures:
                atlas = sc.textures[key]['external']
                _, data = attachment_source(archive, 'sc/' + atlas)
                metadata['textures'][atlas] = digest(data)
                textures[key] = Atlas(data)
        image = rasterize(layers, textures, [-26, -26, 26, 26])
        sheet.paste(image, (52 * index, 0))
        frames[kind] = dict(index=index, export=name, id=root)
    encoded = BytesIO()
    sheet.save(encoded, format='PNG')
    data = encoded.getvalue()
    metadata['flight'] = dict(path=path, frames=frames, size=52, sha256=digest(data))
    return ROOT / 'public' / path, data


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
    collection_rules(archive, metadata)
    yield flight_icons(archive, sc, textures, metadata)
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
    print('6 indicators, 3 flight icons and collection rules,', sum(len(data) for _, data in outputs[:-1]), 'PNG bytes')
