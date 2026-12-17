#!/usr/bin/env python3
"""Read the upgrade boosts and their review tiles from the supplied Android package."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import frame_layers, ui_renderer

BOOSTS = {
    'army': ('Power', 'POWER', 'trooplvl'),
    'heroes': ('Hero', 'HERO', 'herolvl'),
    'resources': ('ResourceProduction', 'RESOURCE', 'resource'),
    'stars': ('StarBonus', 'STAR_BONUS', 'starbonus'),
}


def generate(archive):
    version = json.loads(archive.read('assets/fingerprint.json'))['version']
    halls = archive.read('assets/logic/townhall_levels.csv')
    globals_csv = archive.read('assets/logic/globals.csv')
    globals_ = records(decoded_rows(globals_csv))
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    tiers = []
    for i, (level, rows) in enumerate(records(decoded_rows(halls)).items(), 1):
        require(int(level) == i and len(rows) == 1, 'Review Town Hall order')
        hours = {k: int(rows[0][column+'BoostHours']) for k, (column, _, _) in BOOSTS.items()}
        # All enabled effects share the Star Bonus deadline saved by the game.
        require(hours['army'] == hours['resources'] == hours['stars'] >= 0
                and hours['heroes'] in (0, hours['stars']), 'Review independent deadlines')
        tiers.append(hours)
    profile = dict(version=version, tiers=tiers, hallsSha256=digest(halls),
                   globalsSha256=digest(globals_csv),
                   production=int(globals_['RESOURCE_PRODUCTION_BOOST_MULTIPLIER'][0]['NumberValue']))
    yield ROOT/'reference/leagues/townhall-boosts-19.json', profile
    source = attachment_source(archive, 'sc/ui.sc')[1]
    ui = SC6(source)
    tile = ui.exports['th_upgrade_boost_item']
    duration = ui.exports['th_upgrade_boost_duration']
    meta = dict(version=version, displaySha256=digest(source), textsSha256=digest(texts),
                slots=placements(ui, tile), labels={}, textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'th-boost')
    for key, (_, label, icon) in BOOSTS.items():
        tid = 'TID_' + label + '_BOOST'
        meta['labels'][key] = dict(name=labels[tid], info=labels[tid+'_INFO'])
        clip = ui.exports['th_upgrade_boost_icon_'+icon]
        yield asset(key, draw(list(ui.draw_list(clip, 0))), [clip])
    # Keep the additive glow separate from the panel, excluding animated sparkles.
    for key, clip, layers in [('tile', tile, [18082]), ('glow', tile, [10872]),
                              ('info', meta['slots']['info_button']['id'], [8546]),
                              ('duration', duration, [17961, 15742])]:
        yield asset(key, draw(frame_layers(ui, key, clip, layers)), [clip, *layers])
    yield ROOT/'reference/hud/townhall-boosts-19.json', meta


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if isinstance(data, dict):
                data = (json.dumps(data, indent=2)+'\n').encode()
            if args.check:
                require(path.read_bytes() == data, f'Town Hall export differs: {path}')
            else:
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
