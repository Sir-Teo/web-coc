#!/usr/bin/env python3
"""Inspect the worker counter, queue and status rows in the supplied Android package."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import ui_renderer


def generate(archive):
    _, ui = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(ui)
    source = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}
    keys = dict(inProgress='TID_INFOBUBBLE_BUILDER_INPROGRESS',
                suggested='TID_INFOBUBBLE_BUILDER_SUGGESTION',
                other='TID_INFOBUBBLE_BUILDER_EXTRA_SUGGESTION',
                idle='TID_INFOBUBBLE_BUILDER_NOT_INPROGRESS',
                hint='TID_SPECIAL_FTUE_TUTORIAL_BUILDER_MENU')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(ui), textsSha256=digest(source),
                texts={k: labels[key] for k, key in keys.items()}, slots={}, assets={}, textures={})
    meta['research'] = {name: labels['TID_RESEARCHER_MENU_' + suffix] for name, suffix in
                        dict(inProgress='IN_PROGRESS', complete='ALL_UPGRADED',
                             suggested='SUGGESTION', other='EXTRA_SUGGESTION').items()}
    meta['research']['benefits'] = labels['TID_RESEARCH2_TITLE']
    draw, asset = ui_renderer(archive, sc, meta, 'queue')
    slots = meta['slots']
    for name in ('ui_top', 'ui_top_left', 'infobubble_builder', 'infobubble_builder_title',
                 'infobubble_builder_item', 'infobubble_builder_item_free',
                 'infobubble_builder_item_available', 'infobubble_builder_item_mini_level',
                 'infobubble_builder_item_mini_level_available'):
        slots[name] = placements(sc, sc.exports[name])

    def parts(root, ids):
        layers, used = [], []
        clip = sc.clip(root)
        for slot, transform, tint in clip['frames'][0]:
            child = clip['children'][slot]
            if child in ids:
                used.append(child)
                layers.extend(sc.draw_list(child, 0, sc.matrix(clip['bank'], transform),
                                           sc.color(clip['bank'], tint)))
        require(used == ids, f'Review static layers for {root}')
        return draw(layers)

    worker = slots['ui_top']['worker']['id']
    slots['worker'] = placements(sc, worker)
    counter = [23040, 23041, 23041, slots['worker']['v1']['id']]
    yield asset('worker', parts(worker, counter), counter)
    yield asset('plus', parts(slots['worker']['button']['id'], [23042]), 23042)
    researcher = slots['ui_top']['researcher']['id']
    slots['researcher'] = placements(sc, researcher)
    research_layers = [23040, 23041, 23041, slots['researcher']['icon_research']['id']]
    yield asset('researcher', parts(researcher, research_layers), research_layers)
    window = sc.exports['new_research_screen_2']
    slots['research_window'] = placements(sc, window)
    content = slots['research_window']['research']['id']
    require(content == sc.exports['research_content_2'], 'Review Laboratory content')
    slots['research_content'] = placements(sc, content)
    chrome = [178, 182, 183, 179, 180, 178, 179, 181, 181, 10418, 10419, 10419, 10418, 117, 7634]
    panel = parts(window, chrome)
    require(panel.size == (786, 593), 'Review Laboratory frame slices')
    yield asset('laboratory', panel, chrome)
    portrait = [15684, 610, 610, 610]
    yield asset('portrait', parts(content, portrait), portrait)
    timer = slots['research_content']['timer']['id']
    dial = [15833, 15834, 15742]
    yield asset('dial', parts(timer, dial), dial)
    buy = slots['research_content']['button_upgrade']['id']
    buy_path = ROOT / 'public/assets/hud-native/v19/upgrade-buy.png'
    require(asset('buy', parts(buy, [15264]), [15264])[1] == buy_path.read_bytes(),
            'Research no longer shares the building upgrade button')
    meta['assets']['buy']['path'] = str(buy_path.relative_to(ROOT / 'public'))
    log = slots['ui_top_left']['battle_log']['id']
    yield asset('log', parts(log, [23166, 24678]), [23166, 24678])
    bubble = sc.exports['infobubble_builder']
    frame = draw(list(sc.draw_list(bubble, 0)))
    require(frame.size == (400, 63), 'Review infobubble edges and tail')
    yield asset('frame', frame, bubble)

    bar = slots['infobubble_builder_item']['bar']['id']
    frames = len(sc.clip(bar)['frames'])
    require(frames == 100, 'Review builder progress timeline')
    for name, index in [('empty', 0), ('filled', frames-1)]:
        yield asset(name, draw(list(sc.draw_list(bar, index))), [bar, index])
    available = slots['infobubble_builder_item_available']
    slots['price'] = placements(sc, available['upgrade_cost']['id'])
    for name in ('gold', 'elixir', 'dark_elixir'):
        icon = slots['price'][name]['id']
        yield asset(name, draw(list(sc.draw_list(icon, 0))), icon)
    bolt = slots['infobubble_builder_item_mini_level_available']['icon']['id']
    require(slots['infobubble_builder_item_mini_level']['icon']['id'] == bolt,
            'Review builder mini level icons')
    yield asset('bolt', draw(list(sc.draw_list(bolt, 0))), bolt)
    yield ROOT / 'reference/builder-menu/queue-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        outputs = list(generate(archive))
    for path, data in outputs:
        if args.check:
            require(path.read_bytes() == data, f'Builder queue differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print('Builder queue:', len(outputs)-1, 'assets,', sum(len(b) for _, b in outputs[:-1]), 'PNG bytes')
