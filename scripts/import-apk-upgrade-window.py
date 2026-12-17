#!/usr/bin/env python3
"""Read the supplied upgrade_window static layers and layout without baking in a quote."""
import argparse
import json
from zipfile import ZipFile

from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.ui_atlas import ui_renderer

STATS = ['hp', 'damage', 'attack_speed', 'range', 'capacity_gold', 'capacity_elixir',
         'capacity_dark_elixir', 'capacity_housing', 'rate_gold', 'rate_elixir',
         'rate_dark_elixir', 'capacity_spell', 'damage_radius', 'targets', 'wind_power',
         'spring_housing', 'capacity_siege', 'spell_storage_capacity']


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    slots = placements(ui, ui.exports['upgrade_window'])
    purchase = slots['upgrade_button']['id']
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), slots=slots, purchase=placements(ui, purchase),
                duration=placements(ui, slots['time_box']['id']), textures={}, assets={}, stats={})
    draw, asset = ui_renderer(archive, ui, meta, 'upgrade')

    for key, name in [('layer1', 'frame'), ('time_box', 'time'), ('close_button', 'close')]:
        root = slots[key]['id']
        layers = []
        for part in ui.instances(root, 0):
            if part['id'] in ui.textfields:
                continue
            require(part['blend'] == 0, 'Unexpected frame blend')
            layers.extend(ui.draw_list(part['id'], 0, part['matrix'], part['color']))
        yield asset(name, draw(layers), root)

    require(ui.clip(purchase)['children'][0] == 15264, 'Review purchase button states')
    yield asset('buy', draw(list(ui.draw_list(15264, 0))), 15264)
    for key in ['gold', 'elixir', 'dark_elixir']:
        root = meta['purchase'][key]['id']
        yield asset(key, draw(list(ui.draw_list(root, 0))), root)

    item = ui.exports['upgrade_item_new']
    meta['item'] = placements(ui, item)
    require(ui.clip(item)['children'][1] == 15677, 'Unexpected unlock tile')
    yield asset('item', draw(list(ui.draw_list(15677, 0))), 15677)

    columns = 4
    rows = (len(STATS) + columns - 1) // columns
    meta['statGrid'] = dict(columns=columns, rows=rows)
    sheet = Image.new('RGBA', (48 * columns, 48 * rows))
    for index, key in enumerate(STATS):
        root = ui.exports['info_icon_'+key]
        icon = draw(list(ui.draw_list(root, 0)))
        icon.thumbnail((46, 46), Image.Resampling.LANCZOS)
        x, y = index % columns, index // columns
        sheet.paste(icon, (48*x+(48-icon.width)//2, 48*y+(48-icon.height)//2))
        meta['stats'][key] = dict(id=root, x=x, y=y)
    yield asset('stats', sheet, 'info_icon_*')
    yield ROOT/'reference/hud/upgrade-window-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        outputs = list(generate(archive))
    for path, data in outputs:
        if args.check:
            require(path.read_bytes() == data, f'Upgrade control differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        print(path.name, len(data))
