#!/usr/bin/env python3
"""Extract the static controls for the supplied info_screen_new building and Supercharge views."""
import argparse
import json
from zipfile import ZipFile

from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import stretch, ui_renderer


def layers(ui, root, parts, frame=0):
    """Select the static children in painter order, respecting their own nine-slice grids."""
    clip = ui.clip(root)
    found = []
    for slot, transform, tint in clip['frames'][frame]:
        child = clip['children'][slot]
        if child not in parts:
            continue
        found.append(child)
        require(not clip['blending'][slot], 'Review information screen blend')
        matrix, color = ui.matrix(clip['bank'], transform), ui.color(clip['bank'], tint)
        if child in ui.clips:
            f, offset = ui.clips[child]
            if f.field(offset, 11) is not None:
                shape, = f.values(offset, 5, 'H')
                commands = list(ui.commands(shape))
                stretch(commands, matrix)
                yield from ((i, v, matrix, color) for i, v in commands)
                continue
        yield from ui.draw_list(child, 0, matrix, color)
    require(found == parts, f'Review information screen layers in {root}')


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    export = 'info_screen_new'
    root = ui.exports[export]
    slots = placements(ui, root)
    source = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}
    keys = dict(title='TID_INFO_SCREEN_TITLE_UPGRADE_MINI_LEVEL',
                action='TID_INFO_SCREEN_INFO_MINI_LEVEL_UPGRADE',
                time='TID_UPGRADE_TIME', info='TID_INFO_SCREEN_MINI_LEVEL_INFO_TEXT',
                hint='TID_INFO_SCREEN_MINI_LEVEL_DEFAULT_INFO',
                helpTitle='TID_MINI_LEVEL_INFO_TITLE',
                **{f'item{i}': f'TID_MINI_LEVEL_INFO_ITEM{i}' for i in (1, 2, 3)})
    maximum = slots['max_level']['id']
    require(ui.clip(maximum)['labels'] == ['maxed_out', 'maxed_out_mini_level_info'],
            'Review the maximum-level states')
    purchase = slots['upgrade_mini_level_button']['id']
    timer = slots['upgrade_timer']['id']
    area = slots['info_area']['id']
    portrait = placements(ui, slots['character_bg']['id'])['character_bg_content']['id']
    charges = placements(ui, slots['mini_levels']['id'])
    marker = placements(ui, charges['mini_levels_2']['id'])['mini_level_01']['id']
    require(ui.clip(marker)['labels'] == ['mini_level', 'no_mini_level'], 'Review bolt frames')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(source), export=export,
                texts={k: labels[v].replace('\\n', '\n') for k, v in keys.items()},
                slots=slots, purchase=placements(ui, purchase), timer=placements(ui, timer),
                portrait=placements(ui, portrait), stats=placements(ui, area), charges=charges,
                maximum=placements(ui, maximum), maximumWithCharge=placements(ui, maximum, 1),
                textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'info')
    stat = ui.exports['info_stat_bar_half']
    meta['stat'] = placements(ui, stat)
    regular = slots['upgrade_button']['id']
    meta['upgrade'] = placements(ui, regular)
    require(meta['upgrade']['currencies']['id'] == meta['purchase']['currencies']['id'],
            'Review upgrade currency frames')
    yield asset('upgrade', draw(list(layers(ui, regular, [7610]))), regular)
    background = ui.clip(meta['stat']['bar_background']['id'])
    require(background['labels'] == ['not_changed', 'changed', 'changed_mini_level'],
            'Review the stat row states')
    progress = meta['stat']['progress_bar']['id']
    bars = placements(ui, progress)
    meta['progress'] = bars
    for key in ('extra', 'fill'):
        clip = bars[key]['id']
        frames = ui.clip(clip)['frames']
        require(len(frames) == 300, 'Review progress bar states')
        yield asset(key, draw(list(layers(ui, clip, [12140], len(frames)-1))), clip)
    for name, clip, parts in [
        ('stat', background['id'], [12071]),
        ('charged', background['children'][2], [12175]),
        ('track', progress, [12139]),
        ('frame', root, [8677, 3831]),
        ('portrait', portrait, [11974, 12209]),
        ('stats', area, [11974]),
        ('maximum', maximum, [12223]),
        ('buy', purchase, [7610, 12088]),
        ('time', timer, [12071]),
        ('help', slots['button_info']['id'], [8546]),
        ('close', slots['close_button']['id'], [4860, 3831, 6716]),
    ]:
        yield asset(name, draw(list(layers(ui, clip, parts))), clip)
    currency = meta['purchase']['currencies']['id']
    for name in ['gold', 'dark_elixir', 'elixir']:
        frame = ui.clip(currency)['labels'].index(name)
        yield asset(name, draw(list(ui.draw_list(currency, frame))), currency)
    sheet = Image.new('RGBA', (64, 32))
    for frame in range(2):
        bolt = draw(list(ui.draw_list(marker, frame)))
        sheet.paste(bolt, (frame*32 + (32-bolt.width)//2, (32-bolt.height)//2))
    yield asset('charges', sheet, marker)
    yield ROOT/'reference/hud/building-info-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Building info differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
