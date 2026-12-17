#!/usr/bin/env python3
"""Read home resource meters and detail bubbles from the supplied HUD attachment."""
import argparse
import json
from zipfile import ZipFile
import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import extent, frame_layers, stretch, ui_renderer


def shine(hud, clip):
    # The gloss is shorter than two fixed slice corners. Stretch the horizontal
    # middle only, then apply the authored vertical scale to the whole strip.
    bar = hud.clip(clip)
    (slot, transform, tint), = [v for v in bar['frames'][0] if bar['children'][v[0]] == 369]
    fields, table = hud.clips[369]
    shape, = fields.values(table, 5, 'H')
    commands = list(hud.commands(shape))
    matrix = hud.matrix(bar['bank'], transform)
    scale = matrix[1, 1]
    require(scale < 1 and not bar['blending'][slot], 'Review gloss')
    matrix[1, 1] = 1
    stretch(commands, matrix)
    matrix[1, 1] = scale
    return [(idx, vertices, matrix, hud.color(bar['bank'], tint)) for idx, vertices in commands]


def treasury_backing(hud, container, draw):
    """Resolve the rectangular stencil between the shadow and front frame."""
    clip = hud.clip(container)
    frame = clip['frames'][0]
    ids = [clip['children'][slot] for slot, _, _ in frame]
    require(ids[:10] == [565, 491, 151, 492, 566, 567, 568, 569, 493, 565] and
            [hud.modifiers[i] for i in (491, 492, 493)] == [38, 39, 40] and
            not any(clip['blending']), 'Review Treasury mask order')
    rim = frame_layers(hud, 'Treasury rims', container, [565, 565])
    mask = frame_layers(hud, 'Treasury stencil', container, [151])
    inside = frame_layers(hud, 'Treasury stone', container, [566, 567, 568])

    # The three-slice highlight is narrower than its two fixed ends together.
    # Keep the complete source highlight, scaling the strip as one piece.
    _, transform, tint = frame[7]
    fields, table = hud.clips[569]
    shape, = fields.values(table, 5, 'H')
    matrix = hud.matrix(clip['bank'], transform)
    color = hud.color(clip['bank'], tint)
    strip = list(hud.commands(shape))
    require(len(strip) == 3 and len(rim) == 18 and len(mask) == 1, 'Review Treasury geometry')
    inside.extend((idx, vertices, matrix, color) for idx, vertices in strip)

    def bounds(layers):
        boxes = np.array([extent(d) for d in layers])
        return np.r_[np.floor(boxes[:, 0].min(0) + .001),
                     np.ceil(boxes[:, 1].max(0) - .001)].astype(int).tolist()

    left, top, right, bottom = bounds(rim)
    image = Image.new('RGBA', (right-left, bottom-top))
    for layers in [rim[:9], inside, rim[9:]]:
        x, y, _, _ = bounds(layers)
        part = draw(layers)
        if layers is inside:
            # The mask samples one opaque texel. The container has no rotation.
            _, verts, mat, _ = mask[0]
            require(len(verts) == 4 and len(np.unique(verts[:, 2:], axis=0)) == 1 and
                    all(len(np.unique(verts[:, axis])) == 2 for axis in (0, 1)) and
                    mat[0, 1] == mat[1, 0] == 0 and draw(mask).getchannel('A').getextrema()[1] == 255,
                    'Review Treasury stencil')
            x0, y0, x1, y1 = np.ceil(extent(mask[0]).flatten() - .5).astype(int).tolist()
            part = part.crop((x0-x, y0-y, x1-x, y1-y))
            x, y = x0, y0
        image.alpha_composite(part, (x-left, y-top))
    return image, [left, top, right, bottom]


def treasury_tray(hud, draw, asset, meta):
    tray = meta['tray'] = {}
    for name, family in [('small', 'initial'), ('large', 'slots')]:
        export = hud.exports['treasury_hud_'+name]
        require(export == meta[family]['treasury_container_'+name]['id'], 'Review Treasury variant')
        clip = hud.clip(export)
        require(clip['labels'][0] == 'appear_start' and clip['labels'][-1] == 'appear_end',
                'Review Treasury entrance')
        container = placements(hud, export)['container']['id']
        poses = []
        for (entry,) in clip['frames']:
            slot, transform, tint = entry
            matrix = hud.matrix(clip['bank'], transform)
            mul, add = hud.color(clip['bank'], tint)
            require(clip['children'][slot] == container and not clip['blending'][slot] and
                    np.array_equal(matrix[:2, :2], np.eye(2)) and all(mul[:3] == 1) and
                    not any(add), 'Review Treasury pose')
            poses.append([round(float(matrix[0, 2]), 2), round(float(matrix[1, 2]), 2),
                          round(float(mul[3]), 5)])
        motion = dict(fps=clip['fps'], poses=poses)
        require(tray.setdefault('motion', motion) == motion, 'Treasury entrances differ')
        image, bounds = treasury_backing(hud, container, draw)
        slots = placements(hud, container)
        rows = {}
        for kind in ['gold', 'elixir'] + (['dark_elixir'] if name == 'large' else []):
            slot = 'war_'+kind+'_counter'
            row = slots[slot]
            parts = placements(hud, row['id'])
            require(parts['icon']['id'] == 363 and
                    parts['bar']['id'] == placements(hud, meta[family][kind+'_counter']['id'])['bar']['id'],
                    'Review Treasury counter')
            # Dark Elixir's shorter bar has an asymmetric origin. Derive its left
            # edge from the mesh rather than centering it on the slot.
            short = kind == 'dark_elixir'
            bar = parts['bar']
            track = frame_layers(hud, 'Treasury bar', bar['id'], [6 if short else 156])
            x = min(float(extent(d)[0, 0]) for d in track) + bar['x']
            icon = frame_layers(hud, 'Treasury icon', row['id'], [363])
            icon_left = min(extent(d)[0, 0] for d in icon)
            width = meta['assets']['short' if short else 'long']['size'][0]
            rows['dark' if short else kind] = dict(
                slot=slot, counter=row['id'], left=round(row['x']+x-bounds[0], 2),
                centerY=round(row['y']-bounds[1], 2), width=width,
                iconLeft=round(float(icon_left)-x, 2),
                textInset=round(width+x-parts['text']['bounds'][2], 2))
        tray[name] = dict(export=export, container=container, bounds=bounds, rows=rows)
        yield asset('tray-'+name, image, [export, container])
    yield asset('tray-icon', draw(frame_layers(hud, 'Treasury icon', 576, [363])), [576, 363])


def generate(archive):
    _, display = attachment_source(archive, 'sc/hud.sc')
    hud = SC6(display)
    texts = archive.read('assets/localization/texts.csv')
    strings = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    root = hud.exports['hud_resource_bars_bm']
    bubble = hud.exports['hud_resource_bubble_item']
    require(hud.clip(bubble)['labels'] == ['gold', 'elixir', 'dark_elixir'], 'Review resource types')
    slots = placements(hud, root, 1)
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(texts),
                labels={k: strings[k] for k in ['TID_RESOURCE_MAX', 'TID_RESOURCE_PRODUCTION',
                                                'TID_RESOURCE_IN_TREASURY']},
                initial=placements(hud, root), slots=slots, detail=placements(hud, bubble),
                counters={}, textures={}, assets={})
    draw, asset = ui_renderer(archive, hud, meta, 'wallet')
    for frame, (name, source) in enumerate([('gold', 'gold'), ('elixir', 'elixir'),
                                            ('dark', 'dark_elixir'), ('gems', 'gem')]):
        counter = slots[source+'_counter']['id']
        parts = placements(hud, counter)
        meta['counters'][name] = parts
        icon = parts['icon']['id']
        yield asset(name, draw(frame_layers(hud, name, counter, [icon])), [counter, icon])
        if name == 'gems':
            plus = parts['add_diamonds_button']['id']
            yield asset('add', draw(frame_layers(hud, 'add', plus, [474, 162])), [plus, 474, 162])
            yield asset('gems-bar', draw(frame_layers(hud, name, counter, [364]) + shine(hud, counter)),
                        [counter, 364, 369])
            continue
        bar = parts['bar']['id']
        meter = placements(hud, bubble, frame)['progress_'+source]['id']
        for parent, prefix in [(bar, ''), (meter, 'treasury-')]:
            clip = hud.clip(parent)
            require(len(clip['frames']) == 200 and
                    all(clip['blending'][s] == 0 for s, _, _ in clip['frames'][0]), 'Review fill')
            # Frame zero is full. The left edge moves toward the icon as the bar empties.
            fill = [7, 8, 9]
            yield asset(prefix+name+'-fill', draw(frame_layers(hud, name, parent, fill)), [parent, *fill])
            if parent in (575, 570):
                base = 156 if parent == 575 else 6
                suffix = 'long' if parent == 575 else 'short'
                yield asset(suffix, draw(frame_layers(hud, name, parent, [base])), [parent, base])
                yield asset(suffix+'-shine', draw(shine(hud, parent)), [parent, 369])
    for name, layers in [('bubble', [358, 2]), ('tail', [359]), ('production', [3]), ('treasury', [363])]:
        yield asset(name, draw(frame_layers(hud, name, bubble, layers)), [bubble, *layers])
    yield from treasury_tray(hud, draw, asset, meta)
    yield ROOT/'reference/hud/wallet-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Resource export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
