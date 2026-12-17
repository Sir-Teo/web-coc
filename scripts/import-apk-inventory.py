#!/usr/bin/env python3
"""Read Magic Item tiles, confirmations and prices from the supplied Android package."""
import argparse
import json
from zipfile import ZipFile

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, ui_renderer


def building_items(archive, sc, meta, rows, labels, draw):
    # These controls have a selectable item and a live amount in the same
    # background. Verify each export before reusing the existing action sheet.
    keys = {
        'fill': ('buildingbutton_magic_item_fill_storage', 'USE_FILL_STORAGE_BOOSTER'),
        'upgrade': ('buildingbutton_magic_item_upgrade', 'UPGRADE'),
        'finish': ('booster_button_speed_up', 'SPEEDUP'),
        'resources': ('booster_button_boost_all', 'BOOST_ALL'),
        'builders': ('booster_button_boost_builders', 'BOOST_BUILDERS'),
    }
    table = archive.read('assets/logic/buildings.csv')
    buildings = records(decoded_rows(table))
    output = {k: meta[k] for k in ('version', 'displaySha256', 'textsSha256', 'boostersSha256')}
    output.update(buildingsSha256=digest(table), storage={}, actions={})
    for building, key, resource in [('Gold Storage', 'goldstorage', 'gold'),
                                    ('Elixir Storage', 'elixirstorage', 'elixir'),
                                    ('Dark Elixir Storage', 'darkstorage', 'dark')]:
        item = 'rune-of-' + building.split(' Storage')[0].lower().replace(' ', '-')
        row, = rows['Rune of ' + building.split(' Storage')[0]]
        column = 'MaxStored' + row['FillStorageResource']
        require(all(int(level.get(column) or 0) > 0 for level in buildings[building]),
                'Review storage for ' + item)
        require(meta['items'][item]['export'] == row['IconExportName'], 'Review rune icon')
        output['storage'][key] = dict(item=item, resource=resource, column=column)
    for key, (name, tid) in keys.items():
        label = 'TID_BUTTON_' + tid
        output['actions'][key] = dict(label=labels[label], tid=label)
    for variant, prefix, sheet in [('standard', '', 'building-menu-19'),
                                    ('phone', 'iphone_', 'phone-building-menu-19')]:
        grid = json.loads((ROOT / 'reference/hud' / (sheet + '.json')).read_bytes())
        base = grid['faces']['magic_item_upgrade']
        for key, (name, tid) in keys.items():
            export = prefix + name
            root = sc.exports[export]
            slots = placements(sc, root)
            label = 'TID_BUTTON_' + tid
            require(set(slots) == {'booster_icon', 'amount', label}, 'Review slots ' + export)
            clip = sc.clip(root)
            layers = [clip['children'][slot] for slot, _, _ in clip['frames'][0]]
            require(layers == [24218, slots['booster_icon']['id'], slots['amount']['id'],
                               slots[label]['id']], 'Review action layers ' + export)
            image = draw(frame_layers(sc, export, root, [24218]))
            require(image.size == (grid['cell'], grid['cell']) and
                    digest(image.tobytes()) == base['rgbaSha256'], 'Review background ' + export)
            output['actions'][key][variant] = dict(export=export, clip=root, size=grid['cell'],
                icon=slots['booster_icon']['bounds'], amount=slots['amount']['bounds'],
                caption=slots[label]['bounds'],
                countSize=sc.text_field(slots['amount']['id'])['fontSize'],
                labelSize=sc.text_field(slots[label]['id'])['fontSize'])
    return ROOT / 'reference/hud/building-items-19.json', (json.dumps(output, indent=2)+'\n').encode()


def generate(archive):
    _, source = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    keys = ['TAB_TREASURY_BOOSTERS', 'TREASURY_BOOSTERS_EMPTY', 'POPUP_SELL_BOOSTER_TITLE',
            'BUTTON_CANCEL', 'BOOSTER_SELL_BUTTON', 'BOOSTER_USE_BUTTON',
            'POPUP_BOOSTER_FILL_STORAGE_TITLE', 'POPUP_BOOSTER_FILL_STORAGE',
            'POPUP_BOOSTER_FILL_STORAGE_ALMOST_FULL', 'BUTTON_USE_FILL_STORAGE_BOOSTER',
            'BOOSTER_USE_HERO_POTION_QUESTION', 'BOOSTER_USE_HERO_POTION_QUESTION_TITLE',
            'POPUP_MAX_OUT_ARMY', 'POPUP_MAX_OUT_ARMY_TITLE', 'POPUP_BOOST_RESOURCES',
            'POPUP_SPEED_UP_BOOSTER_UPGRADE', 'POPUP_SPEED_UP_BOOSTER_CONSTRUCTION']
    boosters = archive.read('assets/logic/boosters.csv')
    rows = records(decoded_rows(boosters))
    items = {}
    for item in json.loads((ROOT/'reference/magic-items/catalog.json').read_bytes())['items']:
        row, = rows[item['name']]
        require(row['Enabled'] == 'TRUE', 'Review ' + item['name'])
        for field, column in [('max', 'MaxItems'), ('gemValue', 'DiamondValue'), ('order', 'DisplayOrder')]:
            require(item[field] == int(row[column]), 'Review ' + item['name'] + ' ' + field)
        items[item['id']] = dict(export=row['IconExportName'], max=item['max'],
                                 gems=item['gemValue'], order=item['order'])
    exports = ['treasury_window', 'treasury_boosters_content', 'booster_item', 'booster_item_empty',
               'storage_item', 'pop_up_sell_to_gems', 'pop_up_use_magic_item']
    slots = {k: placements(sc, sc.exports[k]) for k in exports}
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts), boostersSha256=digest(boosters),
                labels={k: labels['TID_'+k] for k in keys}, slots=slots, items=items,
                textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'inventory')
    # Each looping item clip includes additive effects, an invisible registration
    # field and one opaque base mesh. Keep the latter at its authored resolution.
    size, cols = 132, 7
    require(len(items) == 21, 'Review item sheet layout')
    sheet = Image.new('RGBA', (size*cols, size*3))
    meshes = []
    for index, item in enumerate(items.values()):
        outer = sc.clip(sc.exports[item['export']])
        clip, = outer['children']
        inner = sc.clip(clip)
        slot, transform, tint = inner['frames'][0][3]
        shape = inner['children'][slot]
        require(shape in sc.shapes and inner['blending'][slot] == 0 and
                transform == tint == 65535, 'Review ' + item['export'])
        img = draw(list(sc.draw_list(shape, 0)))
        require(max(img.size) <= size-4, 'Increase item sheet padding')
        x, y = index % cols, index // cols
        sheet.paste(img, (size*x+(size-img.width)//2, size*y+(size-img.height)//2))
        meshes.append(shape)
        item.update(clip=clip, mesh=shape, column=x, row=y)
    yield asset('items', sheet, meshes)
    prompt = sc.exports['pop_up_use_magic_item']
    sale = sc.exports['pop_up_sell_to_gems']
    window = sc.exports['treasury_window']
    storage = sc.exports['storage_item']
    for control in ('button', 'no_button', 'close_button'):
        require(slots['pop_up_sell_to_gems'][control] == slots['pop_up_use_magic_item'][control],
                'Review confirmation controls')
    frame = [178, 179, 179, 180, 181, 181, 182, 178, 183, 10419, 10419, 10419,
             10419, 10418, 10418, 10418, 117, 7634, 117]
    for name, clip, layers, index in [
            ('window', window, [178, 182, 183, 179, 180, 178, 179, 181, 181, 10418, 10419,
                                10419, 10418, 10419, 10419, 117, 7634, 117], 0),
            ('tile', sc.exports['booster_item'], [16119], 0),
            ('empty', 18653, [16118], 0),
            ('snack', storage, [24218, 24348, 14486, 10933], 0),
            ('active', storage, [24218, 24353, 14486], 1),
            ('clock', 24351, [6350, 6351], 0),
            ('review', prompt, frame, 0),
            ('arrow', sale, [15641], 0),
            ('gems', sale, [18728], 0),
            ('confirm', 18180, [15264], 0),
            ('cancel', 17635, [658], 0),
            ('close', 17561, [7963], 0)]:
        draws = frame_layers(sc, name, clip, layers, index)
        img = draw(draws)
        if name in ('review', 'arrow', 'gems', 'confirm', 'cancel', 'close'):
            bounds = [int(v) for v in pixel_bounds(np.array([extent(d) for d in draws]))]
            meta.setdefault('reviewBounds', {})[name] = bounds
        yield asset(name, img, [clip, *layers])
    yield ROOT / 'reference/hud/inventory-19.json', (json.dumps(meta, indent=2)+'\n').encode()
    yield building_items(archive, sc, meta, rows, labels, draw)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Inventory export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
