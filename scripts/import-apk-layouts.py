#!/usr/bin/env python3
"""Extract saved village layouts and controls from a supplied APK."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, decode_sctx, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import frame_layers, ui_renderer


def generate(archive):
    _, source = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    strings = {row[0]: row[1] for row in decoded_rows(texts)[2:] if len(row) > 1}
    selector = ui.exports['layout_selector']
    window = placements(ui, selector)
    content = window['layout_buttons']['id']
    buttons = placements(ui, content)
    item = ui.exports['layout_item']
    selected = ui.exports['layout_selected']
    require(ui.clip(selected)['labels'] == ['selected', 'active', 'copy'], 'Review selection states')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts),
                window=window, buttons=buttons, item=placements(ui, item),
                labels={key: strings[key] for key in (
                    'TID_POPUP_EDIT_MODE_SAVE_TITLE', 'TID_POPUP_EDIT_MODE_SAVE',
                    'TID_EDIT_MODE_FINISH_LATER', 'TID_EDIT_MODE_CANNOT_SAVE',
                    'TID_LAYOUTS_UNPLACED_BUILDINGS_OR_TRAPS', 'TID_LAYOUTS_INCOMPLETE',
                    'TID_LAYOUTS_EDIT_BUTTON', 'TID_LAYOUTS_COPY_BUTTON', 'TID_LAYOUTS_USE_BUTTON',
                    'TID_LAYOUTS_COPY_EXPLANATION_V2', 'TID_LAYOUTS_ACTIVE_LAYOUT',
                    'TID_LAYOUTS_CANT_REPLACE_ACTIVE', 'TID_LAYOUTS_ALREADY_ACTIVE',
                    'TID_EDIT_MODE_BLOCKED', 'TID_EDIT_MODE_BLOCKED_COPY',
                    'TID_POPUP_REPLACE_LAYOUT', 'TID_POPUP_TEXT_REPLACE_LAYOUT')},
                textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'layout')
    scenery = 'image/background_icons/scenery_homevillage.sctx'
    data = archive.read('assets/'+scenery)
    meta['textures'][scenery] = digest(data)
    yield asset('home', decode_sctx(data), [scenery])
    for name, parent, layers, frame in [
            ('slot', item, [12438], 0),
            ('inner', item, [12427], 0),
            ('buildings', item, [12445], 0),
            ('obstacle', item, [12446], 0),
            ('frame', selector, [4857], 0),
            ('tab', window['tab_01']['id'], [6809], 0),
            ('close', window['close_button']['id'], [4860, 649], 0),
            ('well', selector, [12473], 0),
            ('action', buttons['button_edit']['id'], [96, 97, 96], 0),
            *((name, selected, [12393], index) for index, name in enumerate(ui.clip(selected)['labels']))]:
        yield asset(name, draw(frame_layers(ui, name, parent, layers, frame)), [parent, *layers])
    yield ROOT/'reference/hud/layouts-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Layouts export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
