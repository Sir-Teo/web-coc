#!/usr/bin/env python3
"""Recover repair_clan_castle and the locked Star Bonus message from the supplied APK."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import frame_layers, ui_renderer


def generate(archive):
    _, source = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    keys = ['REPAIR_CLAN_CASTLE_TITLE', 'REPAIR_CLAN_CASTLE_STARBONUS_INFO',
            'STARBONUS_LOCKED_TEXT', 'HINT_STAR_BONUS', 'STAR_BONUS_DESCRIPTION_NO_CC']
    window = sc.exports['repair_clan_castle']
    slots = placements(sc, window)
    info = slots['starbonus_info']['id']
    button = slots['repair_button']['id']
    price = json.loads((ROOT/'reference/shop/construction-19.json').read_bytes())['buildings']['clancastle']
    require(price['resource'] == 'elixir', 'Review castle repair currency')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts),
                labels={k: labels['TID_'+k] for k in keys},
                slots=dict(window=slots, info=placements(sc, info), button=placements(sc, button)),
                textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'castle-repair')
    for name, clip, layers in [
            ('window', window, [8677, 3831, 11974, 11974, 12209, 12209]),
            ('clan', window, [17798, 15806]), ('castle', window, [532, 15810]),
            ('bonus', info, [17672]), ('stars', info, [15811]),
            ('price', button, [15264, 18161])]:
        image = draw(frame_layers(sc, name, clip, layers))
        yield asset(name, image, [clip, *layers])
    yield ROOT / 'reference/hud/castle-repair-19.json', (json.dumps(meta, indent=2)+'\n').encode()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Castle repair export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
