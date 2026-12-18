#!/usr/bin/env python3
"""Read Helper Hut confirmations from the supplied village UI."""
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
    _, display = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(display)
    source = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}
    keys = dict(builder='VILLAGER_LIST_ASSIGN', lab='VILLAGER_LIST_ASSIGN_LAB_ASSISTANT',
                convert='VILLAGER_LIST_ASSIGN_ALCHEMIST', stop='VILLAGER_STOP_RECURRENCE_TITLE',
                repeat='VILLAGER_POPUP_INFO_ASSIGN_REPEAT', question='VILLAGER_STOP_RECURRENCE',
                confirm='CONFIRM')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(source), panels={},
                labels={k: labels['TID_'+v].replace('\\n', '\n') for k, v in keys.items()},
                textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'helper')
    shared = {}
    for action in ['assign', 'cancel', 'convert']:
        export = 'villager_' + action + '_confirm_popup'
        root = sc.exports[export]
        slots = placements(sc, root)
        button = slots['button_confirm']['id']
        meta['panels'][action] = dict(export=export, root=root, slots=slots, button=placements(sc, button))
        for role, clip, layers in [('frame', root, [8677, 7540, 3831]), ('button', button, [4073])]:
            image = draw(frame_layers(sc, export, clip, layers))
            if action == 'convert' and role == 'button':
                require(image.tobytes() == shared[role], 'Review conversion ' + role)
            else:
                if action == 'assign':
                    shared[role] = image.tobytes()
                yield asset(action + '-' + role, image, layers)
        if action == 'assign':
            check = placements(sc, slots['assign_info']['id'])['checkbox']['id']
            require(sc.clip(check)['labels'] == ['disabled', 'enabled'], 'Review repeat frames')
            for frame, name in enumerate(['off', 'on']):
                yield asset(name, draw(frame_layers(sc, name, check, [11564, 167] if frame else [11564], frame)), dict(clip=check, frame=frame))
        if action == 'convert':
            info = slots['convert_info']['id']
            meta['conversion'] = placements(sc, info)
            layers = [12025, 12025, 12027]
            yield asset('exchange', draw(frame_layers(sc, export, info, layers)), layers)
    yield ROOT/'reference/hud/helper-prompts-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Helper export differs: {path}')
            else:
                path.write_bytes(data)
            print(path.name, len(data))
