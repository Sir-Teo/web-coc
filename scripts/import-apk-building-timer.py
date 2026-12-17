#!/usr/bin/env python3
"""Recover Home Village construction progress and the speed-up confirmation from the APK."""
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
from native_art.ui_atlas import extent, ui_renderer


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    export = 'building_progress_bar'
    root = ui.exports[export]
    clip = ui.clip(root)
    slots = placements(ui, root)
    texts = archive.read('assets/localization/texts.csv')
    globals_csv = archive.read('assets/logic/globals.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    keys = dict(action='TID_BUTTON_SPEEDUP', title='TID_POPUP_HEADER_ABOUT_TO_SPEED_UP',
                construction='TID_POPUP_SPEED_UP_CONSTRUCTION', upgrade='TID_POPUP_SPEED_UP_UPGRADE',
                supercharge='TID_POPUP_SPEED_UP_UPGRADE_MINI_LEVEL')
    confirm = records(decoded_rows(globals_csv))['SPEED_UP_CONFIRMATION_ENABLED'][0]['BooleanValue']
    require(confirm == 'TRUE', 'Review the speed-up confirmation setting')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), globalsSha256=digest(globals_csv), textsSha256=digest(texts),
                export=export, slots=slots, frames=len(clip['frames']), textures={}, assets={},
                confirmation=confirm, texts={k: labels[v] for k, v in keys.items()})
    draw, asset = ui_renderer(archive, ui, meta, 'timer')
    # Only the width of the colored strip changes. Check the entire timeline
    # before replacing it with a pair of reusable layers and a live label.
    fill_index = clip['names'].index('progress_bar')
    fixed = set()
    scales = []
    for entries in clip['frames']:
        fixed.add(tuple(tuple(e) for e in entries if e[0] != fill_index))
        (_, transform, tint), = [e for e in entries if e[0] == fill_index]
        matrix = ui.matrix(clip['bank'], transform)
        require(tint == 65535 and np.allclose(matrix[:2, 1:], [[0, -50], [1, -15.5]], atol=.1)
                and matrix[1, 0] == 0, 'Review the animated fill')
        scales.append(matrix[0, 0])
    require(len(fixed) == 1 and np.allclose(scales, np.linspace(0, 1, len(scales)), atol=.006),
            'Expected a linear fill with a static surround')

    base = []
    for part in ui.instances(root, 0):
        if part['name'] in ('time', 'progress_bar'):
            continue
        require(part['blend'] == 0, 'Unexpected timer blend')
        if part['name'] == 'icon_hammer':
            for child in ui.instances(part['id'], 0):
                if child['id'] in ui.textfields:
                    continue
                require(child['blend'] == 0, 'Unexpected hammer blend')
                base.extend(ui.draw_list(child['id'], 0, part['matrix'] @ child['matrix'], child['color']))
        else:
            base.extend(ui.draw_list(part['id'], 0, part['matrix'], part['color']))
    plate = draw(base)
    origin = np.floor(np.array([extent(d)[0] for d in base]).min(0) + .001).astype(int)
    fill = draw(list(ui.draw_list(slots['progress_bar']['id'], 0)))
    w, h = plate.size
    sheet = Image.new('RGBA', (2*w, h))
    sheet.paste(plate, (0, 0))
    sheet.paste(fill, (w, 0))
    meta.update(origin=origin.tolist(), frameWidth=w, frameHeight=h, fillSize=fill.size,
                fontSize=ui.text_field(slots['time']['id'])['fontSize'])
    yield asset('sheet', sheet, root)
    yield ROOT/'reference/hud/building-timer-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        outputs = list(generate(archive))
    for path, data in outputs:
        if args.check:
            require(path.read_bytes() == data, f'Building timer differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        print(path.name, len(data))
