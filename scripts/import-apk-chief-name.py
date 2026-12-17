#!/usr/bin/env python3
"""Read the local player name change dialogs and price schedule from the supplied APK."""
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
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    texts = archive.read('assets/localization/texts.csv')
    strings = {r[0][4:]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    logic = archive.read('assets/logic/globals.csv')
    rows = records(decoded_rows(logic))
    for key in ['ENABLE_NAME_CHANGE', 'PAID_NAME_CHANGES_ENABLED']:
        require(rows[key][0]['BooleanValue'] == 'TRUE', 'Review ' + key)
    prices = [int(r['NumberArray']) for r in rows['NAME_CHANGE_GEM_COST']]
    require(prices == list(range(0, 10001, 500)), 'Review name change prices')
    rules = dict(prices=prices, townHall=int(rows['ENABLE_NAME_CHANGE_TH_LEVEL'][0]['NumberValue']),
                 cooldownHours=int(rows['NAME_CHANGE_COOLDOWN_HOURS'][0]['NumberValue']))
    keys = """CHANGE_NAME_TITLE CHANGE_NAME_BUTTON SETTINGS_PLAYERNAME_CURRENT
        NAME_CHANGE_TH_LEVEL_TOO_LOW NAME_CHANGED_SUCCESS NAME_CHANGE_ON_COOLDOWN
        NAME_CHANGE_LIMIT_EXCEEDED POPUP_NOT_ENOUGH_DIAMONDS_TITLE INVALID_NAME
        NAME_TOO_SHORT ERROR_NAMES_DONT_MATCH CONFIRM_WORD CONTINUE BUTTON_CONFIRM
        NAMECHANGE_WARNING SETTINGS_PLAYERNAME_ENTERNEW SETTINGS_PLAYERNAME_REENTERNEW
        SETTINGS_PLAYERNAME_CONFIRM_NEW FREE_NAME_CHANGE_INTRO_TEXT
        PAID_NAME_CHANGE_INTRO_TEXT CONFIRM_CONFIRM""".split()
    labels = {key: strings[key].replace('\\q', '"').replace('\\n', '\n') for key in keys}
    exports = dict(window='change_name_window', account='settings_playeraccount')
    for step, suffix in zip(['free', 'paid', 'enter', 'repeat', 'confirm'],
                            ['intro_free', 'intro_paid', '1', '2', '3']):
        exports[step] = 'change_name_dialog_' + suffix
    roots = {k: ui.exports[v] for k, v in exports.items()}
    slots = {k: placements(ui, root) for k, root in roots.items()}
    slots['account'] = {k: slots['account'][k] for k in ['button_change', 'player_name']}
    for step in ['enter', 'repeat']:
        require(slots[step]['name_field']['id'] == 19137 and
                slots[step]['name_background']['id'] == 19338, 'Review input')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(texts), globalsSha256=digest(logic),
                rules=rules, labels=labels, exports=exports, clips=roots, slots=slots,
                textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'chief-name')
    # The same green control appears in Settings and both introductions.
    shared = json.loads((ROOT/'reference/hud/settings-19.json').read_bytes())['assets']['on']
    for i in [slots['account']['button_change']['id'],
              *(slots[k]['button_continue']['id'] for k in ['free', 'paid', 'enter', 'repeat'])]:
        _, data = asset('continue', draw(frame_layers(ui, 'continue', i, [18915])), i)
        require(digest(data) == shared['sha256'], 'Review shared button')
    meta['assets']['continue'] = shared
    frame = [178, 179, 179, 180, 181, 181, 182, 178, 183, 18910, 18910, 18910, 18910,
             10418, 10418, 10418, 209, 210, 210]
    for name, root, layers in [
        ('frame', roots['window'], frame), ('close', slots['window']['close_button']['id'], [10449]),
        ('intro', roots['free'], [18987, 5315]), ('gem', slots['paid']['button_continue']['id'], [18986]),
        ('field', slots['enter']['name_background']['id'], [19337]),
        ('warning', 19398, [83, 83, 83, 83, 19003]),
        ('line', roots['confirm'], [19007]), ('word', slots['confirm']['typein_box']['id'], [19008]),
        ('okay', slots['confirm']['button_confirm']['id'], [96, 96, 19009]),
    ]:
        layers_drawn = frame_layers(ui, name, root, layers)
        bounds = [int(x) for x in pixel_bounds(np.array([extent(d) for d in layers_drawn]))]
        yield asset(name, draw(layers_drawn), dict(clip=root, layers=layers, bounds=bounds))
    yield ROOT/'reference/hud/chief-name-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Name change data differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
