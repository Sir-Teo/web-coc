#!/usr/bin/env python3
"""Extract attack history row layers and battle log controls from the supplied UI."""
import argparse
import json
from zipfile import ZipFile

import numpy as np

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, ui_renderer


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    source = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}
    window = ui.exports['battle_log_2025']
    attack = ui.exports['attack_log_item_2025']
    slots = placements(ui, window)
    row = placements(ui, attack)
    outcome = row['win_loss_bg']['id']
    replay = row['button_replay']['id']
    stats = row['button_stats']['id']
    loot = placements(ui, row['loot']['id'])
    stars = placements(ui, row['stars']['id'])
    star = stars['star1']['id']
    require(ui.clip(outcome)['labels'] == ['win', 'loss'], 'Review result states')
    require(ui.clip(replay)['children'][0] == ui.clip(stats)['children'][0], 'Review Stats face')
    require(len(ui.clip(star)['frames']) == 8, 'Review star animation')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(source), textures={}, assets={},
                window=window, attack=attack, slots=slots, row=row, loot=loot, stars=stars,
                labels={key: labels['TID_' + key] for key in [
                    'BATTLE_LOG', 'BATTLE_LOG_OFFENSE', 'BATTLE_LOG_MISSING_ATTACK',
                    'BUTTON_REPLAY', 'BUTTON_STATS']})
    meta['text'] = {
        name: ui.text_field(slot['id']) for name, slot in [
            ('tab', placements(ui, slots['tab2']['id'])['TID_BATTLE_LOG_OFFENSE']),
            ('enemy', row['enemy_name']), ('percent', row['win_percent']), ('time', row['time']),
            ('button', placements(ui, replay)['TID_BUTTON_REPLAY']),
        ]
    }
    draw, asset = ui_renderer(archive, ui, meta, 'log')
    # Text fields and the invisible bounds remain live. Do not flatten the notification badge.
    for name, root, parts, frame in [
        ('frame', window, [5965, 6764, 6808], 0),
        ('close', slots['close_button']['id'], [4860, 6716], 0),
        ('tab', slots['tab2']['id'], [6809], 0),
        ('row', attack, [6757, 6758], 0),
        ('win', outcome, [6759], 0), ('loss', outcome, [6760], 1),
        ('button', replay, [6765], 0),
        ('share', row['button_share']['id'], [6769], 0),
        ('empty', star, [445], 0), ('star', star, [445], 7),
        ('trophy', loot['points']['id'], [6685], 0),
    ]:
        layers = frame_layers(ui, name, root, parts, frame)
        image = draw(layers)
        left, top, *_ = pixel_bounds(np.array([extent(layer) for layer in layers]))
        yield asset(name, image, dict(clip=root, frame=frame, layers=parts))
        meta['assets'][name]['origin'] = [int(left), int(top)]
    yield ROOT/'reference/hud/battle-log-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Battle log differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
