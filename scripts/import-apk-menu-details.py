#!/usr/bin/env python3
"""Verify English font sources and render selected ui.sc layers in the supplied APK."""
import argparse
import json
from collections import Counter
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.ui_atlas import frame_layers, ui_renderer


def generate(archive):
    version = json.loads(archive.read('assets/fingerprint.json'))['version']
    fonts = json.loads((ROOT/'reference/fonts/native.json').read_text())
    report = dict(version=version, sources={}, scenes={})
    for face in fonts['fonts']:
        path = face['source']
        original = archive.read('assets/' + path)
        require(original == (ROOT/face['original']).read_bytes(), 'Font differs: ' + path)
        require(digest((ROOT/'public'/face['path']).read_bytes()) == face['sha256'],
                'Check the encoded face with import-native-fonts.py')
        report['sources'][path] = digest(original)
    for name in ['hud', 'ui']:
        _, data = attachment_source(archive, 'sc/' + name + '.sc')
        scene = SC6(data)
        counts = Counter(scene.text_field(i)['font'] for i in scene.textfields)
        report['scenes'][name] = dict(sha256=digest(data), fonts=dict(sorted(counts.items())))
    ui = scene
    frames = json.loads((ROOT/'reference/hud/window-frames-19.json').read_text())
    require(frames['displaySha256'] == digest(data), 'Regenerate the window frames first')
    report['titles'] = {key: ui.text_field(window['title']['id'])
                        for key, window in frames['windows'].items()}
    report['prices'] = {}
    for name, slot in [('button_gem_cost', 'Text'), ('button_clocktower_speedup', 'amount'),
                       ('button_speed_up_request_troops', 'amount')]:
        report['prices'][name] = ui.text_field(placements(ui, ui.exports[name])[slot]['id'])
    yield ROOT/'reference/fonts/hud-19.json', (json.dumps(report, indent=2)+'\n').encode()

    meta = dict(version=version, displaySha256=digest(data), textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'menu')
    for role in ['builder', 'lab', 'alchemist', 'prospector']:
        name = 'icon_select_prospector' if role == 'prospector' else 'icon_' + role + '_helper'
        clip = ui.exports[name]
        yield asset(role, draw(list(ui.draw_list(clip, 0))), dict(export=name, clip=clip, frame=0))
    # Skip the Trader text slot and the Edit button background and notification.
    for role, name, slot, layer in [
        ('trader', 'icon_cj_trader', None, 9339),
        ('layout', 'ui_bottom_right', 'button_edit', 23266),
    ]:
        root = ui.exports[name]
        clip = placements(ui, root)[slot]['id'] if slot else root
        image = draw(frame_layers(ui, name, clip, [layer]))
        yield asset(role, image, dict(export=name, slot=slot, clip=clip, frame=0, layer=layer))
    yield ROOT/'reference/hud/menu-details-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Menu detail differs: {path}')
            else:
                path.write_bytes(data)
            print(path.name, len(data))
