#!/usr/bin/env python3
"""Capture the Home news button and its English destination from the pinned client."""
import argparse
import json
from io import BytesIO

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_frame import FrameRenderer


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    pins = {r['path']: r['sha256'] for r in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files']}
    ui = FrameRenderer('sc/ui.sc', pins)
    root = ui.scene.exports['ui_bottom_right']
    button, = [p for p in ui.scene.instances(root, 0) if p['name'] == 'boombox']
    children = ui.scene.instances(button['id'], 0)
    hidden = {p['id'] for p in children if p['name'] in ('number_of_entrys', 'live_banner')}
    require(len(hidden) == 2, 'Unexpected badge or live banner')
    face = ui.frame(button['id'], (100, 100), (-50, -50), omit=hidden)
    box = face.getbbox()
    image = BytesIO()
    face.crop(box).save(image, 'WEBP', lossless=True, method=6)
    settings = json.loads(source('globals.json', pins))['KillSwitches']
    require(settings['EnableFullscreenBoombox'] is True, 'News presentation changed')
    table = records(decoded_rows(source('csv/boombox.csv', pins)))['Boombox'][0]
    url = table['FullscreenNewsURL'].replace('<BASE>', table['FullscreenBaseURL']).replace('<LOCALE>', 'en')
    record = dict(export='ui_bottom_right', child='boombox', clip=button['id'],
                  origin=[round(float(v), 2) for v in button['matrix'][:2, 2]],
                  bounds=[coord - 50 for coord in box], url=url)
    outputs = {'public/assets/hud-native/news.webp': image.getvalue(),
               'reference/hud/home-news.json': (json.dumps(record, indent=2) + '\n').encode()}
    for path, content in outputs.items():
        target = ROOT / path
        if check:
            require(target.read_bytes() == content, f'News output differs: {path}')
        else:
            target.write_bytes(content)


if __name__ == '__main__':
    main()
