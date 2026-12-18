#!/usr/bin/env python3
"""Extract the Laboratory's catalog, project panels and upgrade slot states."""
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
    _, data = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(data)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(data), textsSha256=digest(texts),
                labels={k: labels['TID_' + k] for k in
                        ('LABORATORY_HINT', 'LABORATORY_UPGRADING', 'MAX_TROOP_LEVEL',
                         'UPGRADE_FINISH_NOW')}, clips={}, textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'lab')

    def record(name, root):
        fields = placements(ui, root)
        meta['clips'][name] = dict(id=root, fields=fields)
        return fields

    window = record('window', ui.exports['new_research_screen_2'])
    review = placements(ui, window['research']['id'])
    left, top, right, bottom = review['spell_big']['bounds']
    require((round(right - left), round(bottom - top)) == (208, 225),
            'Review Laboratory spell portrait dimensions')
    troop_info = placements(ui, ui.exports['troop_info'])
    require(review['ability_unlocked']['id'] == troop_info['ability_unlocked']['id'],
            'Check Laboratory ability artwork against troop info')
    entry = ui.exports['upgrade_troops']
    require(window['upgrade_entry']['id'] == entry, 'Review Laboratory entry')
    panel = record('catalog', entry)
    idle, project = panel['research_no']['id'], panel['research_ongoing']['id']
    record('idle', idle)
    record('project', project)
    available, locked, maximum = [ui.exports['upgrade_item' + suffix]
                                  for suffix in ('', '_locked', '_max')]
    card = record('available', available)
    record('locked', locked)
    record('max', maximum)
    timer = card['upgrade_timer']['id']
    record('timer', timer)

    def art(name, root, layers, frame=0, shared=None):
        image = draw(frame_layers(ui, name, root, layers, frame))
        path, png = asset(name, image, dict(clip=root, frame=frame, layers=layers))
        if shared:
            path = path.with_name(shared + '.png')
            require(png == path.read_bytes(), 'Check shared ' + name)
            meta['assets'][name]['path'] = str(path.relative_to(ROOT / 'public'))
        else:
            yield path, png

    border = [15443, 15444, 15443, 15444, 15445, 15446, 15447, 15448, 15447,
              10418, 10418, 10419, 10419, 10419, 10419, 15449, 15450, 15450]
    yield from art('idle', idle, border)
    yield from art('guide', idle, [532, 16219])
    yield from art('project', project, border)
    yield from art('area', entry, [16216])
    yield from art('arrow', panel['scroll_right']['id'], [507, 5442], 1, 'deployment-scroll')
    yield from art('level', card['lvlbadge']['id'], [562], 0, 'army-level')
    yield from art('available', available, [card['bg']['id']])
    yield from art('price', available, [15679])
    yield from art('max', maximum, [15679])
    yield from art('locked', locked, [15680])
    yield from art('requirement', locked, [15681])
    yield from art('timer', timer, [93])
    for name in ('elixir', 'dark_elixir'):
        yield from art(name, available, [card[name]['id']])
    yield ROOT / 'reference/hud/laboratory-19.json', (json.dumps(meta, indent=2) + '\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        outputs = list(generate(archive))
    for path, data in outputs:
        if args.check:
            require(path.read_bytes() == data, f'Laboratory differs: {path}')
        else:
            path.write_bytes(data)
    print('Laboratory:', len(outputs)-1, 'PNGs,', sum(len(b) for _, b in outputs[:-1]), 'bytes')
