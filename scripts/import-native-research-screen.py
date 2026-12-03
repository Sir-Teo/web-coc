#!/usr/bin/env python3
"""Bake the Laboratory picker, review window and portraits from the pinned Home client."""
import argparse
import json
import re
from io import BytesIO

from native_art.bundle import BUNDLE, ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_artwork import Artwork
from native_art.ui_frame import FrameRenderer


def main(check):
    pins = {row['path']: row['sha256'] for row in
            json.loads((ROOT / 'reference/full-client/manifest.json').read_text())['files']}
    directory = ROOT / 'public/assets/hud-native/research'

    def write(path, data):
        if check:
            require(path.is_file() and path.read_bytes() == data, f'Research export differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)

    def webp(name, image):
        out = BytesIO()
        image.save(out, 'WEBP', lossless=True, method=6)
        write(directory / (name + '.webp'), out.getvalue())

    ui = FrameRenderer('sc/ui.sc', pins)
    ui.art = ui.art.with_straight_alpha({0, 2, 3, 5})
    scene = ui.scene

    def named(node):
        c = scene.clip(node)
        return {name: c['children'][i] for i, name in enumerate(c['names']) if name}

    root = scene.exports['new_research_screen_2']
    window = named(root)
    picker = named(window['upgrade_entry'])
    detail = named(window['research'])
    active = named(picker['research_ongoing'])
    payment = named(detail['button_upgrade'])
    # The game selects one of the overlapping entry, job and review tracks.
    common = {window['secondary_info_button'], window['back_button'], window['close_button']}
    jobs = {picker[key] for key in ('research_ongoing_02', 'upgrade_slot_01', 'research_no_goblin')}
    rect = (-360, -290)
    size = (830, 640)
    screens = {}
    for name, omit in [
        ('idle', {window['research'], picker['research_ongoing']} | jobs),
        ('active', {window['research'], picker['research_no'], active['finish_button'],
                    active['treasure_finish_button']} | jobs),
        ('detail', {window['upgrade_entry']} | {detail[k] for k in (
            'button_upgrade','button_speedup','booster_button','time_box','timer','ability_unlocked',
            'ability_info','bb2_abilities','scroll_left','scroll_right')}),
    ]:
        screens[name] = ui.frame(root, size, rect, omit=common | omit)
    bounds = screens['idle'].getbbox()
    for name, image in screens.items():
        require(image.getbbox() == bounds, f'Unexpected {name} window bounds')
        webp(name, image.crop(bounds))
    # Research pays with a single Book on the lavender treasure face. Keep the
    # popup's native chrome; CSS places the same Book button used by the job.
    book_popup = scene.exports['pop_up_booster_purchase']
    popup_origin = (-255, -180)
    popup_size = (520, 400)
    popup_bounds = ui.frame(book_popup, popup_size, popup_origin).getbbox()
    empty_popup = ui.frame(book_popup, popup_size, popup_origin, omit={named(book_popup)['button']})
    webp('book-dialog', empty_popup.crop(popup_bounds))
    benefit = scene.exports['new_research_item']
    sample = ui.frame(benefit, (430, 190), (-10, -10), omit=set(named(benefit).values()))
    webp('benefit', sample.crop(sample.getbbox()))
    badge = named(scene.exports['upgrade_item'])['lvlbadge']
    for label in ('troop', 'maxed'):
        index = scene.clip(badge)['labels'].index(label)
        image = ui.frame(badge, (100, 100), (-50, -50), frame=index)
        webp('level-' + label, image.crop(image.getbbox()))
    for name, node, omit in [
        ('back', window['back_button'], ()), ('close', window['close_button'], ()),
        ('pay', detail['button_upgrade'], set(payment.values())),
        ('finish', active['finish_button'], {named(active['finish_button'])['Text']}),
        ('finish-book', active['treasure_finish_button'], set(named(active['treasure_finish_button']).values())),
        ('hammer', detail['booster_button'], set(named(detail['booster_button']).values())),
        ('time', detail['timer'], ()),
        ('card', scene.exports['upgrade_item'], {v for k,v in named(scene.exports['upgrade_item']).items() if k != 'bg'}),
    ]:
        face = ui.frame(node, (360,220), (-180,-110), omit=omit)
        webp(name, face.crop(face.getbbox()))

    # The large character picture occupies its own slot. Spells reuse their roster icon.
    tables = records(decoded_rows(source('logic/characters.csv', pins)))
    portraits = {}
    source_files = {'sc/ui.sc', 'logic/characters.csv', 'logic/spells.csv', 'localization/texts.csv'}
    strings = {row[0]:row[1] for row in decoded_rows(source('localization/texts.csv', pins))[2:]}
    descriptions = {}
    for name, levels in tables.items():
        row = levels[0]
        # The playable Home roster implements the first eight Siege Workshop unlocks.
        if name == 'UnusedSiegePrototype' or (row.get('ProductionBuilding') == 'Siege Workshop' and int(row.get('BarrackLevel') or 0) > 8):
            continue
        if row.get('DisableProduction') == 'TRUE':
            continue
        if row.get('ProductionBuilding') not in ('Barracks', 'Dark Barracks', 'Siege Workshop') or not int(row.get('UpgradeCost') or 0):
            continue
        path, export = row.get('BigPictureSWF'), row.get('BigPicture')
        if not path or not export:
            continue
        art = Artwork(path, pins)
        picture = art.sprite(art.scene.draw_list(art.scene.exports[export], 0))
        picture.thumbnail((450, 450))
        slug = re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')
        webp(slug, picture)
        portraits[name] = slug
        descriptions[name] = strings[row['InfoTID']]
        source_files.add(path)
    for name, levels in records(decoded_rows(source('logic/spells.csv', pins))).items():
        row = levels[0]
        if row.get('InfoTID') in strings and int(row.get('UpgradeCost') or 0):
            descriptions[name] = strings[row['InfoTID']]
    labels = {name: strings[key] for name,key in {
        'choose':'TID_POPUP_UPGRADE_TROOP_TITLE','hint':'TID_LABORATORY_HINT',
        'active':'TID_POPUP_UPGRADE_ALREADY_IN_PROGRESS','benefits':'TID_RESEARCH2_TITLE',
        'max':'TID_MAX_TROOP_LEVEL','upgrading':'TID_LABORATORY_UPGRADING',
        'finish':'TID_UPGRADE_FINISH_NOW','busy':'TID_POPUP_NO_UPGRADE_SLOTS_HEADER',
        'replace':'TID_POPUP_NO_UPGRADE_SLOTS_TEXT','hammerTitle':'TID_POPUP_BOOSTER_INSTANT_UPGRADE_TITLE',
        'hammerText':'TID_POPUP_BOOSTER_INSTANT_UPGRADE'}.items()}
    data = dict(bundle=BUNDLE, sources={p:pins[p] for p in sorted(source_files)}, labels=labels,
                window=dict(origin=[rect[0]+bounds[0],rect[1]+bounds[1]],
                            size=[bounds[2]-bounds[0],bounds[3]-bounds[1]]), portraits=portraits, descriptions=descriptions)
    write(ROOT / 'reference/hud/research-screen.json', (json.dumps(data, indent=2)+'\n').encode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    main(parser.parse_args().check)
