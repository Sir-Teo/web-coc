#!/usr/bin/env python3
"""Extract Settings window, volume sliders and switches from the supplied UI."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import frame_layers, ui_renderer


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    source = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}
    window = ui.exports['settings_window']
    slots = placements(ui, window)
    middle = placements(ui, ui.exports['settings_content'])['middle_buttons']['id']
    audio = placements(ui, middle, 1)
    item = ui.exports['adv_settings_item']
    row = placements(ui, item)
    switch = row['button0']['id']
    slider = audio['music_slider']['id']
    require(ui.clip(middle)['labels'][1] == 'not_google', 'Review volume layout')
    require(slider == audio['sound_slider']['id'] and len(ui.clip(slider)['frames']) == 99,
            'Review slider states')
    require(ui.clip(switch)['labels'] == ['active', 'inactive'], 'Review toggle states')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(source), textures={}, assets={},
                window=window, slots=slots, middle=middle, audio=audio, item=item, row=row,
                labels={key: labels['TID_SETTINGS_' + key] for key in [
                    'SCREEN_TITLE', 'MUSIC', 'SFX', 'ON', 'OFF',
                    '2_ROW_DEPLOYMENT_BAR', '2_ROW_DEPLOYMENT_BAR_INFO']})
    for key in ('GROUP_ATTACK', 'BATTLE_FAST_FORWARD', 'SCREEN_SHAKE',
                'AUTO_USE_HERO_ABILITIES', 'HIDE_DECO_IN_BATTLE'):
        meta['labels'][key] = labels['TID_SETTING_' + key]
        if key != 'GROUP_ATTACK':
            meta['labels'][key + '_INFO'] = labels['TID_SETTING_' + key + '_INFO']
    meta['labels']['HAPTIC_FEEDBACK'] = labels['TID_SETTINGS_HAPTIC_FEEDBACK']
    popup = ui.exports['attack_ui_size_popup']
    adjust = placements(ui, popup)
    scale = adjust['slider']['id']
    state = adjust['on_off_button']['id']
    require(len(ui.clip(scale)['frames']) == 60, 'Review size track')
    # These are raw client values. The slider timeline does not encode the
    # mapping between a frame, a device class and a rendered card size.
    client = records(decoded_rows(archive.read('assets/csv/client_globals.csv')))
    meta['deploymentSize'] = {}
    for device, limits in [('PHONE', (80, 150)), ('TABLET', (60, 135))]:
        values = tuple(int(client[f'ATTACK_BAR_{edge}_{device}'][0]['NumberValue'])
                       for edge in ('MIN', 'MAX'))
        require(values == limits, f'Review {device} attack bar limits: {values}')
        meta['deploymentSize'][device.lower()] = dict(min=values[0], max=values[1])
    require(ui.clip(state)['labels'] == ['active', 'inactive'], 'Review two row switch')
    meta.update(popup=popup, adjust=adjust, oneRow=placements(ui, ui.exports['attack_ui_size_popup_one_row']))
    meta['labels'].update(SIZE=labels['TID_SETTING_DEPLOYMENT_BAR_SIZE'],
                          ADJUST=labels['TID_SETTING_DEPLOYMENT_BAR_SIZE_BUTTON'],
                          RESET=labels['TID_BUTTONS_SETTINGS_RESET'])
    meta['textSizes'] = {key: ui.text_field(slot['id'])['fontSize'] for key, slot in [
        ('settings', slots['title']), ('adjust', adjust['title']),
        ('twoRows', adjust['use_two_rows_text']), ('row', row['Text']),
        ('audio', audio['TID_SETTINGS_MUSIC'])]}
    scale_slot = ui.clip(popup)['names'].index('slider')
    matrix, = [ui.matrix(ui.clip(popup)['bank'], m)
               for index, m, _ in ui.clip(popup)['frames'][0] if index == scale_slot]
    meta['sliderScale'] = float(matrix[0, 0])
    draw, asset = ui_renderer(archive, ui, meta, 'settings')
    # Omit hit regions and live text. The last slider frame gives the full fill strip.
    layers = [
        ('size-frame', popup, [12292, 7540, 4377, 7540, 7540, 7540], 0),
        ('size-close', adjust['close']['id'], [7963], 0),
        ('size-track', scale, [17920], 0), ('size-fill', scale, [17921], 59),
        ('size-knob', adjust['slider_knob']['id'], [15652], 0),
        ('size-reset', adjust['reset_button']['id'], [8671, 15653], 0),
        ('size-on', state, [4073], 0), ('size-off', state, [4357], 1),
        ('frame', window, [7537, 3831], 0),
        ('close', slots['close_button']['id'], [18999], 0),
        ('row', item, [row['GameCenterBg']['id']], 0),
        ('info', row['info_button']['id'], [5425], 0),
        ('divider', ui.exports['adv_settings_divider'], [18997], 0),
        ('on', switch, [18915], 0), ('off', switch, [18918], 1),
        ('track', slider, [12286], 0), ('fill', slider, [12287], 98),
        ('shine', slider, [12288], 98),
    ]
    for key, glyph in [('music', 18939), ('sound', 18941)]:
        knob = audio[key + '_knob']['id']
        require(ui.clip(knob)['labels'] == ['on', 'off'], 'Review mute states')
        layers.extend([(key, knob, [18938, glyph], 0),
                       (key + '-muted', knob, [18938, glyph, 18940], 1)])
    for name, root, parts, frame in layers:
        image = draw(frame_layers(ui, name, root, parts, frame))
        yield asset(name, image, dict(clip=root, frame=frame, layers=parts))
    yield ROOT/'reference/hud/settings-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Settings differ: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
