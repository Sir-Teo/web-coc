#!/usr/bin/env python3
"""Verify playable Treasury rules and extract the shared tabs and Resources view."""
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
    _, source = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    halls = archive.read('assets/logic/townhall_levels.csv')
    globals_csv = archive.read('assets/logic/globals.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    keys = ['TAB_TREASURY_RESOURCES', 'TAB_TREASURY_BOOSTERS', 'TREASURY_DESCRIPTION',
            'BUTTON_COLLECT', 'NO_TREASURY_LOOT_TO_COLLECT']
    flags = {r[0]: r[1] or r[2] for r in decoded_rows(globals_csv)[2:] if len(r) >= 3}
    catalog = json.loads((ROOT/'reference/leagues/catalog.json').read_bytes())
    for key, value in [('TREASURY_SIZE_BASED_ON_TH', 'TRUE'), ('USE_TREASURY_WINDOW', 'TRUE'),
                       ('STAR_BONUS_STAR_COUNT', catalog['starBonus']['stars']),
                       ('STAR_BONUS_COOLDOWN_MINUTES', catalog['starBonus']['cooldownMinutes']),
                       ('TH_UPGRADE_STAR_BONUS_BOOST_MULTIPLIER', catalog['townHallBoostMultiplier'])]:
        require(flags[key] == str(value), 'Review ' + key)
    rows = records(decoded_rows(halls))
    profile = json.loads((ROOT/'reference/shop/construction-19.json').read_bytes())
    playable = len(profile['buildings']['townhall']['gates'])
    require(len(catalog['treasury']) == playable, 'Review playable Treasury tiers')
    for level, tier in enumerate(catalog['treasury'], 1):
        row, = rows[str(level)]
        require(tier == dict(townhall=level, gold=int(row['TreasuryWarGold']),
                             elixir=int(row['TreasuryWarElixir']), dark=int(row['TreasuryWarDarkElixir']),
                             boostHours=int(row['StarBonusBoostHours'])), f'Review Treasury tier {level}')
    slots = {k: placements(sc, sc.exports[k]) for k in ['treasury_window', 'treasury_resources_content']}
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts), globalsSha256=digest(globals_csv),
                townHallsSha256=digest(halls), verifiedThrough=playable,
                labels={k: labels['TID_'+k] for k in keys}, slots=slots, textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'treasury')
    tab = slots['treasury_window']['tab0']['id']
    require(tab == slots['treasury_window']['tab1']['id'] and
            sc.clip(tab)['labels'] == ['unselected', 'selected'], 'Review Treasury tabs')
    collect = slots['treasury_resources_content']['collect_button']['id']
    # The first frame of the illustration has one opaque mesh. Its later
    # additive glints and rotating halo need no runtime textures or timers.
    for name, clip, layers, index in [
            ('tab', tab, [15436], 0), ('selected', tab, [15438], 1),
            ('collect', collect, [15264], 0), ('loot', 17941, [15658], 0)]:
        img = draw(frame_layers(sc, name, clip, layers, index))
        path, data = asset(name, img, [clip, *layers])
        if name == 'collect':
            # Both controls instantiate the same green button mesh at the same size.
            shared = path.with_name('inventory-confirm.png')
            require(shared.read_bytes() == data, 'Review shared Collect / Confirm face')
            meta['assets'][name]['path'] = str(shared.relative_to(ROOT/'public'))
        else:
            yield path, data
    yield ROOT / 'reference/hud/treasury-19.json', (json.dumps(meta, indent=2)+'\n').encode()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Treasury export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
