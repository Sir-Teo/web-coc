#!/usr/bin/env python3
"""Extract battle_mode_info_window and both sets of info_content pages."""
import json

import numpy as np
from PIL import ImageChops

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.catalog_entry import run
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, placed_layer, ui_renderer


def bounds(draws):
    return list(map(int, pixel_bounds(np.array([extent(d) for d in draws]))))


def generate(archive):
    _, data = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(data)
    raw = archive.read('assets/localization/texts.csv')
    labels = {row[0]: row[1] for row in decoded_rows(raw)[2:] if row[0]}
    window = ui.exports['battle_mode_info_window']
    require(ui.clip(window)['labels'] == ['3_tabs', '4_tabs'], 'Review guide tabs')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                uiSha256=digest(data), textSha256=digest(raw), clip=window,
                textures={}, assets={}, guides={})
    draw, asset = ui_renderer(archive, ui, meta, 'battle-guide')

    def save(name, clip, image, box, **fields):
        path, blob = asset(name, image, dict(clip=clip, bounds=box, **fields))
        return str(path.relative_to(ROOT)), blob

    def parts(clip, matrix=None):
        """Keep duplicate grids and mask markers in their original display order."""
        seq = ui.clip(clip)
        parent = np.eye(3) if matrix is None else matrix
        for slot, transform, tint in seq['frames'][0]:
            child = seq['children'][slot]
            matrix = parent @ ui.matrix(seq['bank'], transform)
            yield child, matrix, ui.color(seq['bank'], tint)

    def illustration(clip, parent=None, inherited=None):
        for child, matrix, color in parts(clip, parent):
            if inherited is not None:
                mul, add = inherited
                color = (mul * color[0], mul * color[1] + add)
            if child in (4397, 4409, 4410, 4411, 4412):
                yield from illustration(child, matrix, color)
            elif child in ui.modifiers:
                yield child
            elif child in ui.textfields or child == 4414 or (child == 4396 and clip != 4409 and clip != 4397):
                continue
            else:
                yield list(placed_layer(ui, child, matrix, color))

    for name, clip, ids, frame in [
        ('window', window, [4857, 3831, 3831], 0),
        ('content', window, [4396], 0),
        ('selected', 4859, [4396], 0),
        ('deselected', 4859, [4396], 1),
        ('close', 4861, [4860, 3831, 649], 0),
    ]:
        layers = frame_layers(ui, name, clip, ids, frame)
        yield save(name, clip, draw(layers), bounds(layers), frame=frame, layers=ids)

    for frame, (mode, pages) in enumerate([
        ('battle', ['overview', 'shield', 'revenge']),
        ('ranked', ['overview', 'prep', 'battle', 'results']),
    ]):
        slots = placements(ui, window, frame)
        title = labels['TID_' + mode.upper() + '_MODE_INFO_TITLE']
        guide = dict(title=title, slots=slots, pages=[])
        meta['guides'][mode] = guide
        for page in pages:
            export = 'info_content_' + mode + '_' + page
            clip = ui.exports[export]
            key = mode + '-' + page
            tab = 'PREPARATION' if page == 'prep' else page.upper()
            label = labels['TID_LEAGUE_INFO_POPUP_TAB_' + tab]
            rows = [list(placed_layer(ui, i, mat, c)) for i, mat, c in parts(clip) if i == 4396]
            fields = [(k, v) for k, v in placements(ui, clip).items() if k.startswith('TID_')]
            require(len(fields) == len(rows), 'Guide row count changed')
            lines = []
            for (tid, field), row in zip(fields, rows):
                style = ui.text_field(field['id'])
                require(style['fontSize'] == 20 and style['fontColor'] == 0xff473f3e,
                        'Review page font')
                lines.append(dict(tid=tid, text=labels[tid], bounds=field['bounds'], plate=bounds(row)))
            if page == 'overview' and mode == 'battle':
                yield save('row', clip, draw(rows[0]), bounds(rows[0]))
            registration, = [mat for i, mat, _ in parts(clip) if i == slots['content_area']['id']]
            l, t, r, b = ui.text_field(slots['content_area']['id'])['bounds']
            plate = [round(float(value), 2) for x, y in [(l, t), (r, b)]
                     for value in (registration @ [x, y, 1])[:2]]
            guide['pages'].append(dict(export=export, clip=clip, key=key, label=label,
                                       bounds=plate, lines=lines))

            layers = list(illustration(clip))
            if 4399 in layers:
                base, begin, mask, middle, painting, end, *icons = layers
                require((begin, middle, end) == (4399, 4400, 4401) and bounds(base) == bounds(mask),
                        'Review guide illustration mask')
                # Share the masked background on all four ranked pages.
                box = bounds(base)
                if not icons or 'ranked' not in meta['assets']:
                    image = draw(base)
                    mask_image = draw(mask)
                    ink = draw(painting)
                    left, top = bounds(base)[:2]
                    x, y = bounds(painting)[:2]
                    cut = ink.crop((left-x, top-y, left-x+image.width, top-y+image.height))
                    cut.putalpha(ImageChops.multiply(cut.getchannel('A'), mask_image.getchannel('A')))
                    image.alpha_composite(cut)
                    if icons:
                        yield save('ranked', 4409, image, box)
                if icons:
                    require(mode == 'ranked' and box == meta['assets']['ranked']['source']['bounds'],
                            'Review ranked painting')
                    merged = [d for icon in icons for d in icon]
                    image, box = draw(merged), bounds(merged)
            else:
                merged = [d for layer in layers for d in layer]
                image, box = draw(merged), bounds(merged)
            yield save(key, clip, image, box)

    yield 'reference/hud/battle-guides-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
