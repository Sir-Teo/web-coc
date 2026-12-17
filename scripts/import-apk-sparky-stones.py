#!/usr/bin/env python3
"""Read the supplied Sparky Stone economy, decoration records and static art."""
import argparse
import json
import math
import struct
from zipfile import ZipFile

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.sc6 import Flat, SC6, rasterize, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import Atlas, extent, ui_renderer


def decoration(data, name):
    # This version stores three length-prefixed identifiers followed by an aligned
    # index header and a FlatBuffer. Check the string block before following offsets.
    f = Flat(data)
    marker = struct.pack('<I', len(name)) + name.encode()
    require(data.count(marker) == 1, 'Review decoration name ' + name)
    cursor = data.index(marker)
    end = cursor + f.read(cursor - 4)
    fields = []
    for _ in range(3):
        size = f.read(cursor)
        fields.append(f.span(cursor + 4, size).decode())
        cursor += 4 + size
    require(cursor == end, 'Review decoration identifiers')
    header = (end + 4 + 7) & ~7
    require(f.read(header) == 16 and f.read(header + 35, 'B') == 64, 'Review index format')
    table = f.ref(header + 40)
    require(f.scalar(table, 0) == f.scalar(table, 1), 'Expected square decoration')
    return dict(source=fields[0], title=fields[1], description=fields[2],
                size=f.scalar(table, 0), chiefLevel=f.scalar(table, 3),
                max=f.scalar(table, 5), currency=f.string(f.field(table, 12)),
                cost=f.scalar(table, 13))


def generate(archive):
    sources = {}

    def read(name):
        data = archive.read('assets/' + name)
        sources[name] = digest(data)
        return data

    rules = records(decoded_rows(read('logic/globals.csv')))
    resource = records(decoded_rows(read('logic/resources.csv')))['SparkyStone'][0]
    labels = {r[0]: r[1] for r in decoded_rows(read('localization/texts.csv'))[2:] if len(r) > 1}
    table = read('logic/decos_logic.scindex')
    for name, price, level, limit in [('Torch', 500, 1, 4), ('White Flag', 5000, 5, 1)]:
        row = decoration(table, name)
        require((row['currency'], row['cost'], row['chiefLevel'], row['max'], row['size']) ==
                ('Elixir', price, level, limit, 2), 'Review decoration field order')
    require(table.count(b'SparkyStone') == 4, 'Review new Sparky Stone decorations')
    for name in ['Flame Spinner Deco', 'Crusher Mortar Deco']:
        row = decoration(table, name)
        require(row['currency'] == 'SparkyStone' and row['max'] == 0, 'Review statue availability')

    def number(name):
        return int(rules[name][0]['NumberValue'])

    keys = dict(name=resource['TID'], tab='TID_SHOP_SUBCATEGORY_PRESTIGE_FANCY',
                title='TID_SHOP_PRESTIGE', description='TID_SHOP_PRESTIGE_TAB_DESCRIPTION',
                short='TID_NOT_ENOUGH_PRESTIGE_RESOURCE', effect='TID_SUPERCHARGE_DECOS',
                effectInfo='TID_SUPERCHARGE_DECOS_INFO', effectType='TID_SHOP_ITEM_TYPE_VFX',
                confirmTitle='TID_POPUP_ADD_CHARGE_EFFECT_TITLE', confirm='TID_POPUP_ADD_CHARGE_EFFECT',
                empty='TID_NO_VISIBLE_DECOS_FOR_CHARGE_EFFECT',
                stashed='TID_ONLY_STASHED_DECOS_FOR_CHARGE_EFFECT',
                show='TID_SHOW_EFFECT', hide='TID_HIDE_EFFECT')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                sources=sources, textures={}, assets={}, decorations=[],
                supercharge=number('SUPERCHARGE_UPGRADE_REWARD'),
                module=number('CRAFTED_DEFENSE_UPGRADE_REWARD'),
                effectCost=number('MINI_LEVEL_DECOS_COST'),
                limit=number('MAX_PRESTIGE_RESOURCE_AMOUNT'),
                texts={key: labels[value] for key, value in keys.items()})
    for file in ('ui', 'buildings', 'decos'):
        path = f'sc/{file}.sc'
        _, data = attachment_source(archive, path)
        sources[path] = digest(data)
        sc = SC6(data)
        draw, asset = ui_renderer(archive, sc, meta, 'fancy')
        if file == 'ui':
            export = resource['IconExportName']
            yield asset('stone', draw(list(sc.draw_list(sc.exports[export], 0))), export)
            continue
        if file == 'buildings':
            # Reuse the mini-level idle electricity at half resolution. Sampling alternate
            # frames preserves the original 2.5-second period at 12 fps.
            export = 'minilevel_3x3_idle_max'
            root = sc.exports[export]
            clip = sc.clip(root)
            require((len(clip['frames']), clip['fps']) == (60, 24), 'Review charge timing')
            sheet = Image.new('RGBA', (84 * 6, 68 * 5))
            atlases = {}
            for index, frame in enumerate(range(0, 60, 2)):
                layers = list(sc.draw_list(root, frame, np.diag([.5, .5, 1])))
                for texture, *_ in layers:
                    if texture not in atlases:
                        name = sc.textures[texture]['external']
                        _, data = attachment_source(archive, 'sc/' + name)
                        meta['textures'][name] = digest(data)
                        atlases[texture] = Atlas(data)
                image = rasterize(layers, atlases, [-42, 0, 42, 68])
                sheet.paste(image, (index % 6 * 84, index // 6 * 68))
            yield asset('effect', sheet, export)
            meta['animation'] = dict(frameWidth=84, frameHeight=68, fps=12, count=30)
            continue
        for key, name, export in [
            ('crafted-statue', 'Prestige Crafted Defences', 'prestige_crafted_defences_deco_2x2'),
            ('builder-bust', 'Prestige Builder Head', 'builder_head_2x2_deco'),
        ]:
            row = decoration(table, name)
            require(row['currency'] == 'SparkyStone' and row['max'] > 0, 'Review shop offer')
            # Both timelines have an empty effects clip in their first frame.
            layers = []
            for part in sc.instances(sc.exports[export], 0):
                require(not part['blend'], 'Unexpected decoration blend')
                if part['id'] in sc.clips:
                    require(not sc.clip(part['id'])['frames'][0], 'Review active effect layers')
                else:
                    layers.extend(sc.draw_list(part['id'], 0, part['matrix'], part['color']))
            image = draw(layers)
            yield asset(key, image, export)
            left, top = (math.floor(min(extent(d)[0, i] for d in layers) + .001) for i in (0, 1))
            art = dict(path=meta['assets'][key]['path'], width=image.width, height=image.height,
                       originX=round(-left / image.width, 6), originY=round(-top / image.height, 6))
            meta['decorations'].append(dict(id=key, name=labels[row.pop('title')],
                                             description=labels[row.pop('description')], art=art, **row))
    yield ROOT/'reference/shop/sparky-stones-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Sparky Stone data differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
