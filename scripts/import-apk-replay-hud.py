#!/usr/bin/env python3
"""Extract playback controls and opposing loot columns from the supplied UI."""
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
    ui = SC6(display)
    source = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}

    hud = placements(ui, ui.exports['replay_hud'])
    speed, toggle = hud['button']['id'], hud['pause_button']['id']
    require(speed == ui.exports['button_replay_speed'] and
            toggle == ui.exports['button_replay_pause'], 'Review replay controls')
    icons = placements(ui, toggle)
    again = placements(ui, ui.exports['replay_again'])
    left = placements(ui, ui.exports['ui_top_left_replay'])
    right = placements(ui, ui.exports['ui_top_right_replay'])
    keys = ['REPLAY_SPEED', 'REPLAY_PLAY_AGAIN', 'HUD_ATTACKER', 'HUD_DEFENDER',
            'LOOT_GAINED', 'AVAILABLE_LOOT', 'REPLAY_REPLAY']
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(source), textures={}, assets={},
                hud=hud, speed=placements(ui, speed), toggle=icons, again=again,
                defender=left, attacker=right, labels={key: labels['TID_' + key] for key in keys})
    # The same symbols appear at different scales in visit and replay HUDs.
    visit = placements(ui, placements(ui, ui.exports['ui_top_left_visit'])['available_loot2']['id'])
    for key in ['gold', 'elixir', 'dark_elixir']:
        icon = visit[key]['id']
        variants = [icon, ui.clip(icon)['children'][0]]
        for slot in [left[key + '_bar_left'], right[key + '_bar']]:
            require(any(v in ui.clip(slot['id'])['children'] for v in variants),
                    'Review replay loot icons')

    draw, asset = ui_renderer(archive, ui, meta, 'replay')
    for name, clip, layers in [
            ('speed', speed, [5586]),
            ('play', toggle, [5586, icons['play_icon']['id']]),
            ('pause', toggle, [5586, icons['pause_icon']['id']]),
            ('again', ui.exports['replay_again'], [again['play_button']['id']])]:
        image = draw(frame_layers(ui, name, clip, layers))
        yield asset(name, image, dict(clip=clip, frame=0, layers=layers))
    yield ROOT/'reference/hud/replay-hud-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Replay HUD differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
