#!/usr/bin/env python3
"""Export the My Army battle controls and capacity notification from the Home client."""
import argparse
import json
from io import BytesIO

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

    def child(node, name):
        clip = scene.clip(node)
        return clip['children'][clip['names'].index(name)]

    def write(path, data):
        if check:
            require(path.read_bytes() == data, f'Army action export differs: {path}')
        else:
            path.write_bytes(data)

    def webp(name, im, **options):
        data = BytesIO()
        im.save(data, 'WEBP', lossless=True, method=6, **options)
        write(ROOT / 'public/assets/hud-native' / f'army-{name}.webp', data.getvalue())

    army = scene.exports['content_army_2025']
    size, origin = (292, 95), (-145, -48)
    for name, track in [('battle', 'button_attack'), ('start-battle', 'button_start_battle')]:
        node = child(army, track)
        clip = scene.clip(node)
        frames = [ui.frame(node, size, origin, frame=i) for i in range(len(clip['frames']))]
        bounds = frames[0].getbbox()
        require(all(f.getbbox() == bounds for f in frames), 'Army button exceeded its resting frame')
        frames = [f.crop(bounds) for f in frames]
        webp(name, frames[0])
        if len(frames) > 1:
            times = [round(i * 1000 / clip['fps']) for i in range(len(frames) + 1)]
            webp(name + '-loop', frames[0], save_all=True, append_images=frames[1:], loop=0,
                 duration=[end - start for start, end in zip(times, times[1:])])
    screen = scene.exports['training_screen_2025']
    screen_clip = scene.clip(screen)
    # Keep the shared frame and wood layers. The tabs and live areas draw separately.
    omit = {node for name, node in zip(screen_clip['names'], screen_clip['children'])
            if name and name != 'gradient'}
    shell = ui.frame(screen, (1470, 900), (-735, -450), omit=omit)
    webp('overview-frame', shell.crop(shell.getbbox()))
    for name, node in [('tab-save', child(child(screen, 'tab_1'), 'button_save')),
                       ('tab-quick', child(child(screen, 'tab_2'), 'button_dropdown')),
                       ('quick-menu', scene.exports['dropdown_menu2']),
                       ('quick-slot', scene.exports['dropdown_army_component2'])]:
        face = ui.frame(node, (1000, 740), (-500, -370))
        webp(name, face.crop(face.getbbox()))

    spell = scene.clip(scene.exports['previous_army_spell'])
    omit = {node for name, node in zip(spell['names'], spell['children']) if name}
    face = ui.frame(scene.exports['previous_army_spell'], (120, 120), (-60, -60), omit=omit)
    webp('spell-card', face.crop(face.getbbox()))
    badge = child(scene.exports['previous_army_troop'], 'lvlbadge')
    labels = scene.clip(badge)['labels']
    for state, label in [('regular', 'troop'), ('max', 'maxed'), ('boost', 'temp_max')]:
        face = ui.frame(badge, (96, 96), (-48, -48), frame=labels.index(label))
        webp('unit-level-' + state, face.crop(face.getbbox()))
    roster = child(army, 'scroll_areas_default')
    notification = child(child(roster, 'title_troops'), 'notification')
    require(notification == child(child(roster, 'title_heroes'), 'notification'), 'Unexpected hero notification')
    badge = ui.frame(notification, (64, 64), (-32, -32))
    webp('capacity-warning', badge.crop(badge.getbbox()))
    status = child(scene.exports['hero_item_small'], 'upgrade_mode')
    mode = child(status, 'warden_mode')
    for frame, label in enumerate(scene.clip(mode)['labels']):
        require(label in ('ground', 'air'), 'Unexpected Warden mode')
        face = ui.frame(mode, (96, 96), (-48, -48), frame=frame)
        webp('warden-' + label, face.crop(face.getbbox()))
    for name, node in [('hero-vacancy', scene.exports['hero_item_unlocked_empty_small']),
                       ('hero-upgrading', child(status, 'icon_upgrading'))]:
        face = ui.frame(node, (330, 650), (-165, -325))
        webp(name, face.crop(face.getbbox()))
    strings = {r[0]: r[1] for r in decoded_rows(source('localization/texts.csv', pins)) if len(r) > 1}
    labels = {key: strings[tid] for key, tid in {
        'space': 'TID_ARMY_DISCLAIMER_ARMY_NOT_FULL', 'heroes': 'TID_ATTACK_WARNING_NO_HEROES_ASSIGNED',
        'attack': 'TID_BUTTON_ATTACK', 'load': 'TID_BUTTON_TAB_LOAD_ARMY'}.items()}
    write(ROOT / 'reference/hud/army-actions.json', (json.dumps(labels, indent=2) + '\n').encode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    main(parser.parse_args().check)
