#!/usr/bin/env python3
"""Bake the 18.400.21 attack history row, outcome faces and controls."""
import argparse
from io import BytesIO
import json

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows
from native_art.ui_frame import FrameRenderer


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    pins = {row['path']: row['sha256'] for row in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files']}
    ui = FrameRenderer('sc/ui.sc', pins)
    scene = ui.scene
    row = scene.clip(scene.exports['attack_log_item_2025'])
    slots = dict(zip(row['names'], row['children']))
    outcome = slots['win_loss_bg']
    require(scene.clip(outcome)['labels'] == ['win', 'loss'], 'Attack outcome frames changed')

    def save(path, data):
        target = ROOT / path
        if check:
            require(target.read_bytes() == data, f'Attack Log output differs: {path}')
        else:
            target.write_bytes(data)

    def face(name, clip, size, origin, omit=(), frame=0):
        image = ui.frame(clip, size, origin, omit, frame)
        bounds = image.getbbox()
        require(bounds is not None, f'Empty Attack Log face: {name}')
        encoded = BytesIO()
        image.crop(bounds).save(encoded, 'WEBP', method=6, lossless=True)
        save(f'public/assets/hud-native/log-{name}.webp', encoded.getvalue())

    face('row', row['id'], (900, 215), (-450, -107), set(row['children']) - {6454, 6455})
    for index, label in enumerate(['win', 'loss']):
        face(label, outcome, (350, 230), (-205, -110), frame=index)
    face('button', slots['button_replay'], (130, 75), (-65, -38))
    share = scene.clip(slots['button_share'])
    face('share', share['id'], (80, 72), (-40, -36), [share['children'][share['names'].index('share_ios')]])
    face('well', 6461, (90, 90), (-14, -14))
    face('shell', 6503, (108, 108), (-16, -16))
    labels = dict(decoded_rows(source('localization/texts.csv', pins))[2:])
    text = {key: labels[tid] for key, tid in [
        ('attack', 'TID_BATTLE_LOG_OFFENSE'), ('replay', 'TID_BUTTON_REPLAY'), ('stats', 'TID_BUTTON_STATS')]}
    save('reference/hud/attack-log.json', (json.dumps(text, indent=2) + '\n').encode())


if __name__ == '__main__':
    main()
