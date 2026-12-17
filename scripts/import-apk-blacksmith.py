#!/usr/bin/env python3
"""Render the Blacksmith controls and resource icons from the supplied Android package."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import frame_layers, ui_renderer


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    data = archive.read('assets/logic/resources.csv')
    resources = records(decoded_rows(data))
    root = ui.exports['blacksmith_inventory_popup_03']
    popup = placements(ui, root)
    stage = popup['hero_window']['id']
    hero = placements(ui, stage)['hero1']['id']
    pair = placements(ui, hero)
    socket = placements(ui, pair['slot1']['id'])
    counters = placements(ui, popup['resources_3']['id'])
    counter = counters['resource1']['id']
    card = ui.exports['gear_selection_item']
    tile = placements(ui, card)
    bg = tile['feature_bg']['id']
    tier = ui.clip(bg)
    require(tier['labels'] == ['tier1', 'tier2', 'tier3', 'empty'], 'Review rarity states')
    require(pair['slot1']['id'] == pair['slot2']['id'] and
            all(row['id'] == counter for row in counters.values()), 'Review socket or counter')
    # The scaled-down sockets repeat both card fills. Render each tier only once.
    small = ui.clip(socket['feature_bg']['id'])
    require(small['frames'][:2] == tier['frames'][:2] and
            small['children'][:4] == tier['children'][:4] and small['bank'] == tier['bank'],
            'Review socket fills')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), resourcesSha256=digest(data), textures={}, assets={},
                root=root, tile=tile, pair=pair, socket=socket, counters=counters,
                counter=placements(ui, counter))
    draw, asset = ui_renderer(archive, ui, meta, 'smith')
    for name, clip, layers, frame in [
        ('window', root, [5965], 0),
        ('stage', stage, [15570], 0),
        ('panel', root, [7540], 0),
        ('tray', root, [17811], 0),
        ('common', bg, [6163, 13038, 3867], 0),
        ('epic', bg, [6164, 13038, 3867], 1),
        ('empty', bg, [5290], 3),
        ('selected', card, [tile['frame_selected']['id']], 0),
        ('equipped', card, [tile['equipped']['id']], 0),
        ('upgrade', card, [tile['upgrade']['id']], 0),
        ('sockets', hero, [pair['slot_bg']['id']], 0),
        ('counter', counter, [4070], 0),
    ]:
        image = draw(frame_layers(ui, name, clip, layers, frame))
        yield asset(name, image, dict(clip=clip, frame=frame, layers=layers))
    # The inventory already ships this exact close glyph and button in one sprite.
    close = popup['close_button']['id']
    image = draw(frame_layers(ui, 'close', close, [7963]))
    path, png = asset('close', image, dict(clip=close, frame=0, layers=[7963]))
    shared = path.with_name('inventory-close.png')
    require(shared.read_bytes() == png, 'Review shared close button')
    meta['assets']['close']['path'] = shared.relative_to(ROOT/'public').as_posix()
    # These base layers already ship for the deployment tray. Omit the additive sparkle.
    for frame, name in enumerate(('troop', 'maxed')):
        level = tile['lvlbadge']['id']
        require(ui.clip(level)['labels'][frame] == name, 'Review level badge')
        badge = draw(frame_layers(ui, name, level, [562], frame))
        path, png = asset('level-' + name, badge, dict(clip=level, frame=frame, layers=[562]))
        shared = path.with_name('deployment-level-' + name + '.png')
        require(shared.read_bytes() == png, 'Review shared level badge')
        meta['assets']['level-' + name]['path'] = shared.relative_to(ROOT/'public').as_posix()
    for resource in ('CommonOre', 'RareOre', 'EpicOre'):
        row = resources[resource][0]
        require(row['IconSWF'] == 'sc/ui.sc', 'Review ore sheet')
        name = row['HudInstanceName'].removesuffix('_ore_counter')
        export = row['IconExportName']
        clip = ui.exports[export]
        image = draw(list(ui.draw_list(clip, 0)))
        yield asset(name, image, dict(clip=clip, resource=resource, export=export))
    yield ROOT/'reference/hud/blacksmith-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Blacksmith differs: {path}')
            else:
                path.write_bytes(data)
            print(path.name, len(data))
