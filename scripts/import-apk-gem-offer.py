#!/usr/bin/env python3
"""Check the web gem curves and extract the supplied SC6 purchase popup."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import stretch, ui_renderer


def check_catalog(archive):
    catalog = json.loads((ROOT/'reference/gem-costs/catalog.json').read_text())
    hashes = {}

    def table(name):
        data = archive.read('assets/'+name+'.csv')
        hashes[name] = digest(data)
        return decoded_rows(data)

    source = records(table('logic/globals'))
    seconds = {'1_MIN': 60, '1_HOUR': 3600, '24_HOURS': 86400, '1_WEEK': 604800}
    for field, prefix in [('time', 'SPEED_UP'), ('resource', 'RESOURCE'), ('dark', 'DARK_ELIXIR')]:
        stem = prefix + '_DIAMOND_COST_'
        points = []
        for key, values in source.items():
            if key.startswith(stem):
                amount = key[len(stem):]
                points.append([seconds[amount] if field == 'time' else int(amount),
                               int(values[0]['NumberValue'])])
        require(sorted(points) == catalog[field], f'Review {field} gem prices')

    texts = {r[0]: r[1] for r in table('localization/texts')[2:] if len(r) > 1}
    for field, key in [('header', 'TID_BUY_MISSING_RESOURCES_HEADER'),
                       ('text', 'TID_BUY_MISSING_RESOURCES_TEXT'),
                       ('packHeader', 'TID_BUY_RESOURCE_PACK_HEADER'),
                       ('packText', 'TID_BUY_RESOURCE_PACK_TEXT'),
                       ('packLocked', 'TID_RESOURCE_PACK_LOCKED'),
                       ('cancel', 'TID_BUTTON_CANCEL'),
                       ('notEnoughGems', 'TID_POPUP_NOT_ENOUGH_DIAMONDS_TITLE')]:
        require(texts[key] == catalog['texts'][field], f'Review {key}')
    names = {'Gold': 'gold', 'Elixir': 'elixir', 'DarkElixir': 'dark'}
    packs = [(names[r['Resource']], int(r['CapacityPercentage']), texts[r['TID']])
             for rows in records(table('csv/resource_packs')).values() for r in rows
             if r['Resource'] in names]
    require(packs == [(p['resource'], p['share'], p['name']) for p in catalog['packs']],
            'Review Home Village resource packs')
    return hashes


def generate(archive):
    sources = check_catalog(archive)
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    export = 'pop_up_gem_purchase_new'
    root = ui.exports[export]
    slots = placements(ui, root)
    button = slots['button']['id']
    purchase = placements(ui, button)
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                sources=sources, displaySha256=digest(display), export=export,
                slots=slots, purchase=purchase, textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'offer')
    layers = []
    for part in ui.instances(root, 0):
        if part['id'] in ui.shapes:
            require(part['blend'] == 0, 'Unexpected panel blend')
            layers.extend(ui.draw_list(part['id'], 0, part['matrix'], part['color']))
    yield asset('frame', draw(layers), root)

    clip = ui.clip(button)
    layers = []
    for slot, transform, tint in clip['frames'][0][:2]:
        grid = clip['children'][slot]
        f, offset = ui.clips[grid]
        shape, = f.values(offset, 5, 'H')
        matrix = ui.matrix(clip['bank'], transform)
        color = ui.color(clip['bank'], tint)
        commands = list(ui.commands(shape))
        stretch(commands, matrix)
        layers.extend((i, v, matrix, color) for i, v in commands)
    yield asset('buy', draw(layers), button)

    currency = purchase['currency_switcher']['id']
    require(ui.clip(currency)['labels'][0] == 'gem', 'Review currency states')
    yield asset('gem', draw(list(ui.draw_list(currency, 0))), currency)
    yield ROOT/'reference/gem-costs/offer-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        outputs = list(generate(archive))
    for path, data in outputs:
        if args.check:
            require(path.read_bytes() == data, f'Gem offer differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        print(path.name, len(data))
