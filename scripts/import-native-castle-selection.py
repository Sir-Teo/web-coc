#!/usr/bin/env python3
"""Export the request selector from the pinned Home Village UI scene."""
import argparse
from io import BytesIO
import json

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows
from native_art.ui_frame import FrameRenderer


def main(check):
    pins = {r['path']: r['sha256'] for r in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files']}
    ui = FrameRenderer('sc/ui.sc', pins)
    ui.art = ui.art.with_straight_alpha({0, 2, 3, 5})
    scene = ui.scene
    root = scene.exports['alliance_message_select_reinforcements']

    def children(node):
        c = scene.clip(node)
        return {name: child for name, child in zip(c['names'], c['children']) if name}

    def write(path, data):
        if check:
            require(path.read_bytes() == data, f'Castle selector export differs: {path}')
        else:
            path.write_bytes(data)

    def export(name, node, omit=()):
        face = ui.frame(node, (1200, 760), (-520, -380), omit=set(omit))
        image = face.crop(face.getbbox())
        data = BytesIO()
        image.save(data, 'WEBP', lossless=True, method=6)
        write(ROOT / 'public/assets/hud-native' / f'castle-select-{name}.webp', data.getvalue())

    nodes = children(root)
    export('frame', root, nodes.values())
    for name, track in [('confirm', 'yes_button'), ('close', 'close_button'),
                        ('troops', 'troop_capacity'), ('spells', 'spell_capacity'), ('siege', 'siege_capacity')]:
        export(name, nodes[track])
    army = children(scene.exports['content_army_2025'])
    export('request', army['button_request'])
    export('add', army['button_reinforce'])
    purchase = scene.exports['cc_self_donate']
    controls = children(purchase)
    export('purchase', purchase, controls.values())
    export('edit', controls['button_edit'])
    footer = children(controls['buttons'])
    export('cancel', footer['no_button'])
    export('buy', footer['buy_button'])
    title = children(children(army['scroll_areas_default'])['title_cc'])
    for section in ('troops', 'spells', 'siege'):
        export(f'summary-{section}', title[f'icon_cc_{section}'])
    checkbox = nodes['max_donation_checkbox']
    checkmark = children(children(checkbox)['toggle_max_level'])['wl_checkmark']
    export('maximum-on', checkbox)
    export('maximum-off', checkbox, [checkmark])
    card = scene.exports['capacity_slot']
    parts = children(card)
    export('card', card, [child for name, child in parts.items() if name != 'bg_basic'])
    export('remove', parts['minus_button'])
    strings = {r[0]: r[1] for r in decoded_rows(source('localization/texts.csv', pins)) if len(r) > 1}
    labels = {name: strings[key] for name, key in {
        'confirm': 'TID_BUTTON_SET', 'maxLevelOnly': 'TID_DONATION_REQUEST_ONLY_ALLOW_MAX_LEVEL',
        'choose': 'TID_DONATION_REQUEST_REQUIRED_TROOPS',
        'noClan': 'TID_REQUEST_NOT_IN_ALLIANCE', 'add': 'TID_BUTTON_TRAINING_ADD_CC',
        'purchase': 'TID_TITLE_SELF_DONATE_TROOPS', 'available': 'TID_AVAILABLE_RAID_MEDALS',
        'buy': 'TID_BUTTON_BUY', 'cancel': 'TID_BUTTON_CANCEL',
        'choosePurchase': 'TID_TROOP_SELF_DONATE_NO_REINFORCEMENTS',
        'purchased': 'TID_TROOP_SELF_DONATE_COMPLETED', 'short': 'TID_NOT_ENOUGH_RAID_MEDALS'}.items()}
    write(ROOT / 'reference/hud/castle-selection.json', (json.dumps(labels, indent=2) + '\n').encode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    main(parser.parse_args().check)
