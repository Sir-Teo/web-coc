#!/usr/bin/env python3
"""Extract Gem production boost prices, controls and confirmation from the supplied APK."""
import argparse
import json
from zipfile import ZipFile

import numpy as np

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, ui_renderer


def generate(archive):
    _, ui = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(ui)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    source = archive.read('assets/logic/globals.csv')
    rules = records(decoded_rows(source))
    buildings = archive.read('assets/logic/buildings.csv')
    rows = records(decoded_rows(buildings))
    prefix = 'RESOURCE_PRODUCTION_BOOST_'
    multiplier = int(rules[prefix + 'MULTIPLIER'][0]['NumberValue'])
    minutes = int(rules[prefix + 'MINS'][0]['NumberValue'])
    require(multiplier == 2 and minutes == 1440, 'Review production boost timing')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(ui), textsSha256=digest(texts), globalsSha256=digest(source),
                buildingsSha256=digest(buildings), multiplier=multiplier, minutes=minutes,
                costs={}, prompts={}, textures={}, assets={})
    for kind, name, key in [('goldmine', 'Gold Mine', 'GOLD_MINE'),
                            ('collector', 'Elixir Collector', 'ELIXIR_COLLECTOR'),
                            ('darkdrill', 'Dark Elixir Drill', 'DARK_ELIXIR_COLLECTOR')]:
        levels = rows[name]
        costs = [int(r['BoostCost']) for r in levels]
        require(all(int(r.get('BuildingLevel', r.get('Level'))) == i + 1
                    for i, r in enumerate(levels)), 'Review boost levels ' + name)
        first = 0 if kind == 'darkdrill' else 4
        require(costs[:first] == [0] * first and all(n > 0 for n in costs[first:]),
                'Review boost availability ' + name)
        meta['costs'][kind] = costs
        meta['prompts'][kind] = labels['TID_POPUP_BOOST_' + key]
    fields = dict(title='POPUP_HEADER_ABOUT_TO_BOOST', boost='BUTTON_BOOST',
                  all='BUTTON_BOOST_ALL', left='BOOST_LEFT',
                  group='POPUP_BOOST_ALL_COLLECTORS', already='ALREADY_BOOSTED',
                  end='CANCEL_BOOST_CONFIRMATION_TITLE', warning='CANCEL_BOOST_CONFIRMATION',
                  hint='HINT_BOOST_RESOURCES', potion='POPUP_BOOST_ALL_COLLECTORS_BOOSTER',
                  rate='PRODUCTION_RATE', capacity='PRODUCTION_CAPACITY')
    meta['texts'] = {k: labels['TID_' + v] for k, v in fields.items()}
    draw, asset = ui_renderer(archive, sc, meta, 'collector-boost')

    def capture(key, clip, layers, export):
        draws = frame_layers(sc, export, clip, layers)
        bounds = list(map(int, pixel_bounds(np.array([extent(d) for d in draws]))))
        return asset(key, draw(draws), dict(export=export, clip=clip, layers=layers,
                                            bounds=bounds, slots=placements(sc, clip)))

    for prefix, suffix in [('', ''), ('iphone_', '-phone')]:
        for key, name, layers in [
            ('single', 'button_boost', [24218, 23123, 24417]),
            ('all', 'button_boost_all', [24218, 23128 if prefix else 23177, 24417]),
            ('active', 'button_inactive_boost', [8257 if prefix else 8255, 8256, 23123]),
        ]:
            export = prefix + name
            yield capture(key + suffix, sc.exports[export], layers, export)

    export = 'pop_up_boost'
    root = sc.exports[export]
    slots = placements(sc, root)
    yield capture('frame', root, [178, 179, 179, 180, 181, 181, 182, 178, 183, 3831, 209, 210], export)
    yield capture('pay', slots['boost_button']['id'], [96, 97, 96, 20793], export + '.boost_button')
    yield capture('close', slots['close_button']['id'], [7963], export + '.close_button')
    yield ROOT / 'reference/hud/collector-boost-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        outputs = list(generate(archive))
    for path, data in outputs:
        if args.check:
            require(path.read_bytes() == data, f'Collector boost differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print('Collector boost controls:', len(outputs) - 1, 'assets,',
          sum(len(data) for _, data in outputs[:-1]), 'PNG bytes')
