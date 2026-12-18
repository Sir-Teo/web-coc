#!/usr/bin/env python3
"""Export the standalone roster portraits from the pinned Android package."""
import argparse
import importlib.util
import json
import re
from zipfile import ZipFile

from PIL import Image
from native_art.bundle import ROOT, digest
from native_art.sc6 import require
from native_art.source_csv import records, decoded_rows
from native_art.static_icon import IconTextures, static_pose
from native_art.village_source import VillageSource

spec = importlib.util.spec_from_file_location('native_full_catalog', ROOT/'scripts/native-full-catalog.py')
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)

TABLES = [('characters', 'troop'), ('heroes', 'hero'), ('pets', 'pet'),
          ('spells', 'spell'), ('character_items', 'equipment')]
# These files are also produced by their dedicated inventory importers.
INVENTORY = {'spell-heroic-spell', 'equipment-shield-brooch',
             'equipment-blizzard-axe', 'equipment-cosmic-portal'}


def align_portrait(image, registration):
    # Infer the shared square only for clips reaching three edges of a known
    # frame (including the renderer's two-pixel gutter). Keep custom poses.
    left, top, right, bottom = registration['bounds']
    for radius in (85, 152):
        edges = (-left, -top, right, bottom)
        if edges.count(radius) != 3 or max(edges) > radius:
            continue
        size = 2 * radius
        canvas = Image.new('RGBA', (size, size))
        canvas.paste(image, (left + radius, top + radius))
        return canvas, dict(width=size, height=size, cropBounds=registration['bounds'],
                            bounds=[-radius, -radius, radius, radius], originX=0.5, originY=0.5,
                            rgbaSha256=digest(canvas.tobytes()))
    return image, registration


def generate(source):
    results, images, without_icon, cache = [], {}, [], {}
    for table, category in TABLES:
        rows = records(decoded_rows(source.read(f'logic/{table}.csv')))
        for name, levels in rows.items():
            row = levels[0]
            path, export = row.get('IconSWF'), row.get('IconExportName')
            if not path or not export:
                without_icon.append(dict(name=name, category=category, reason='No standalone icon declared by source'))
                continue
            slug = re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')
            if category == 'equipment' and name == 'Giant Arrow':
                slug = 'piercing-arrow'  # Preserve existing runtime URLs across the rename.
            key = f'{category}-{slug}'
            target = f'assets/catalog-native/roster/{key}.png'
            require(target not in images, 'Duplicate icon ' + key)
            frame = 0
            if key in INVENTORY:
                scene = source.scene(path)
                if key == 'equipment-blizzard-axe':
                    frame = scene.clip(scene.exports[export])['labels'].index('idle')
                meta = dict(textures={})
                textures = IconTextures(source.archive, scene, meta)
                image, _ = static_pose(scene, export, textures, 144, frame=frame)
                source.pins.update({'sc/' + k: v for k, v in meta['textures'].items()})
                registration = dict(width=144, height=144, bounds=[-72, -72, 72, 72],
                                    originX=0.5, originY=0.5, rgbaSha256=digest(image.tobytes()))
            else:
                pair = (path, export)
                if pair not in cache:
                    cache[pair] = art.render([pair], source=source)
                image, registration = cache[pair]
                if category in ('troop', 'pet'):
                    image, registration = align_portrait(image, registration)
            images[target] = image
            results.append(dict(id=key, kind=slug, name=name, category=category, levels=len(levels),
                                source=path, exports=[export], path=target, frame=frame,
                                artReferences={k: v for k, v in row.items()
                                               if any(s in k for s in ['Icon', 'Picture', 'Animation'])},
                                **registration))
        print(f'{category}: {len(results)} total icons', flush=True)
    require(len(images) == 292, 'Incomplete roster')
    return dict(clientVersion=source.version, bundle=source.bundle, sources=dict(sorted(source.pins.items())),
                description='Standalone icons from the five roster tables, including builder and event content.',
                portraits=results, errors=[], withoutStandaloneIcon=without_icon), images


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        result, images = generate(VillageSource(archive))
    for path, image in images.items():
        art.portrait_file(path, image, args.check)
    data = json.dumps(result, indent=2) + '\n'
    for relative in ['reference/full-client/roster.json', 'public/assets/catalog-native/roster.json']:
        target = ROOT/relative
        if args.check:
            require(target.read_text() == data, 'Roster manifest differs')
        else:
            target.write_text(data)


if __name__ == '__main__':
    main()
