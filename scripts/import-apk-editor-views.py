#!/usr/bin/env python3
"""Extract village preview and group movement controls from a supplied APK."""
import argparse
import json
from zipfile import ZipFile

from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.deployment_layout import crop
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import frame_layers, ui_renderer


def placement_art(ui, draw, asset):
    pair = ui.exports['building_placement_hud']
    slots = placements(ui, pair)
    require(pair == 6680 and slots == placements(ui, pair, 1) and
            list(slots) == ['cancel', 'accept'], 'Review building placement actions')
    layers = list(ui.draw_list(pair, 0))
    bounds = crop(layers)
    faces = {inst['name']: crop(list(ui.draw_list(inst['id'], 0, inst['matrix'], inst['color'])))
             for inst in ui.instances(pair, 0)}
    require(faces == {'cancel': [-77, -84, -14, -20], 'accept': [16, -84, 79, -20]},
            'Review placement artwork spacing')
    yield asset('placement', draw(layers), dict(clip=pair, slots=slots, bounds=bounds, faces=faces))

    # Preserve each pivot relative to its own crop, including asymmetric tips.
    arrows = []
    strip = Image.new('RGBA', (128, 28))
    for index, direction in enumerate(('up_right', 'down_right', 'down_left', 'up_left')):
        clip = ui.exports['move_arrow_' + direction]
        parts = list(ui.draw_list(clip, 0))
        image = draw(parts)
        require(image.size == (32, 28), 'Review footprint arrows')
        strip.paste(image, (index * 32, 0))
        arrows.append(dict(direction=direction, clip=clip, bounds=crop(parts)))
    yield asset('placement-arrows', strip, arrows)


def generate(archive):
    _, source = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    strings = {row[0]: row[1] for row in decoded_rows(texts)[2:] if len(row) > 1}
    slots = placements(ui, ui.exports['ui_bottom_right_edit_mode'])
    slider_id = ui.exports['edit_mode_slider']
    slider = placements(ui, slider_id)
    for key in ('erase', 'remove_all', 'save', 'discard', 'move_all', 'walls_only', 'view_as_enemy', 'photo_mode'):
        require(slider[key]['id'] == slots[key]['id'], 'Review slider ' + key)
    store = ui.exports['edit_building_store_area']
    inventory = placements(ui, store)
    erase = slots['erase']['id']
    require(ui.clip(erase)['labels'] == ['active', 'inactive'], 'Review erase frames')
    scout = slots['view_as_enemy']['id']
    walls = slots['walls_only']['id']
    gaps = slots['check_gaps']['id']
    move = slots['move_all']['id']
    require(ui.clip(walls)['labels'] == ['active', 'inactive'], 'Review wall frames')
    require('TID_EDIT_MODE_CHECK_GAPS' in placements(ui, gaps), 'Review gap button')
    photo = slots['photo_mode']['id']
    require(ui.clip(scout)['labels'] == ['active', 'inactive'], 'Review scout frames')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts),
                scout=strings['TID_EDIT_MODE_VIEW_AS_ENEMY'], photo=strings['TID_EDIT_MODE_PHOTO_MODE'],
                walls=strings['TID_EDIT_MODE_WALLS_ONLY'], move=strings['TID_EDIT_MODE_MOVE_ALL'],
                gaps=strings.get('TID_EDIT_MODE_CHECK_GAPS'), slots=slots, slider=slider,
                save=strings['TID_EDIT_MODE_SAVE_BUTTON'], discard=strings['TID_EDIT_MODE_CANCEL_BUTTON'],
                discardTitle=strings['TID_POPUP_EDIT_MODE_DISCARD_TITLE'],
                discardText=strings['TID_POPUP_EDIT_MODE_DISCARD'],
                confirm=strings['TID_BUTTON_CONFIRM'], recovered=strings['TID_EDIT_MODE_NEED_TO_FINISH'],
                eraseOn=strings['TID_EDIT_MODE_ERASE_ON'], eraseOff=strings['TID_EDIT_MODE_ERASE_OFF'],
                removeAll=strings['TID_EDIT_MODE_REMOVE_ALL_BUTTON'], remove=strings['TID_EDIT_MODE_REMOVE_BUTTON'],
                collectTitle=strings['TID_POPUP_EDIT_MODE_COLLECT_TITLE'],
                collectText=strings['TID_POPUP_EDIT_MODE_COLLECT'], dragTip=strings['TID_EDIT_MODE_TIP2'],
                unfinished=strings['TID_EDIT_MODE_SAVE_FIRST'], inventory=inventory,
                textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'editor')
    yield from placement_art(ui, draw, asset)
    for name, parent, layers, frame in [
            ('erase', erase, [10424, 10423], 1),
            ('erase-active', erase, [10422, 10423], 0),
            ('remove-all', slots['remove_all']['id'], [10424, 10425], 0),
            ('remove', ui.exports['buildingbutton_edit_remove'], [23188], 0),
            ('store', store, [inventory['item_area_bg']['id']], 0),
            ('card', ui.exports['unplaced_building_button'], [24218], 0),
            ('scroll', inventory['scroll_right']['id'], [507, 10464], 1),
            ('save', slots['save']['id'], [10424, 10431], 0),
            ('discard', slots['discard']['id'], [10432, 10433], 0),
            ('move', move, [10424, 10427], 0),
            ('walls', walls, [10424, 10426], 1),
            ('walls-active', walls, [10422, 10426], 0),
            ('gaps', gaps, [10424, 10460], 0),
            ('scout', scout, [10424, 10428], 1),
            ('active', scout, [10422, 10428], 0),
            ('photo', photo, [10424, 10429], 0),
            ('close', placements(ui, ui.exports['edit_mode_ui_top_right'])['close_button']['id'],
             [10449], 0)]:
        yield asset(name, draw(frame_layers(ui, name, parent, layers, frame)), [parent, *layers])
    # Compact controls scale the frame and the icon separately.
    for name, key, base, icon in [('save', 'save', 10424, 10431), ('discard', 'discard', 10432, 10433)]:
        parent = slots[key]['id']
        for suffix, layer in [('base', base), ('icon', icon)]:
            yield asset(name+'-'+suffix, draw(frame_layers(ui, name, parent, [layer])), [parent, layer])
    for name, key, icon in [('erase', 'erase', 10423), ('remove-all', 'remove_all', 10425),
                            ('move', 'move_all', 10427), ('walls', 'walls_only', 10426)]:
        parent = slots[key]['id']
        yield asset(name+'-icon', draw(frame_layers(ui, name, parent, [icon])), [parent, icon])
    yield asset('active-base', draw(frame_layers(ui, 'active-base', erase, [10422])), [erase, 10422])
    layers = [10418, 10418, 10419, 10419] * 2
    yield asset('slider', draw(frame_layers(ui, 'slider', slider_id, layers)), [slider_id, *layers])
    yield asset('divider', draw(frame_layers(ui, 'divider', slider_id, [10430])), [slider_id, 10430])
    handle = slider['open_button']['id']
    arrow = placements(ui, handle)['open_button']['id']
    # Keep the child transforms, skipping the empty hit areas.
    require([c['id'] for c in ui.instances(arrow, 0) if c['id'] in ui.shapes] == [10421],
            'Review wrench handle')
    parts = frame_layers(ui, 'handle', handle, [10420])
    for child in ui.instances(handle, 0):
        if child['id'] == arrow:
            parts.extend(ui.draw_list(10421, 0, child['matrix'], child['color']))
    yield asset('handle', draw(parts), [handle, 10420, arrow, 10421])
    for key, shapes in [('nw', [10446, 10447]), ('ne', [10448]), ('sw', [10444]),
                        ('se', [10445]), ('confirm', [10442]), ('cancel', [10443])]:
        parent = ui.exports['button_move_all_'+key]
        yield asset(key, draw(frame_layers(ui, key, parent, shapes)), [parent, *shapes])
    yield ROOT/'reference/hud/editor-views-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Editor views export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
