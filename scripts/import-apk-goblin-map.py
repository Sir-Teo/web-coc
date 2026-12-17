"""Recover the playable Goblin route from the supplied sc/map.sc display list."""
import argparse
from io import BytesIO
import json
from math import ceil, floor
from zipfile import ZipFile

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, rasterize, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import Atlas, extent, frame_layers, pixel_bounds, ui_renderer


def terrain(sc, clip):
    """Draw terrain, decorations and path stones. Names and interactive pins stay live."""
    for item in sc.instances(clip, 0):
        if item['id'] == 1984:
            for layer in sc.instances(item['id'], 0):
                if layer['id'] in sc.shapes:
                    yield from sc.draw_list(layer['id'], 0, item['matrix'] @ layer['matrix'],
                                            layer['color'])
        elif item['id'] == 366:
            yield from sc.draw_list(item['id'], 0, item['matrix'], item['color'])


def strips(archive, sc, meta):
    # Clip each textured mesh to a strip and its own bounds. Sampling the entire
    # map once per path stone would be prohibitive on a small machine.
    textures = {}
    layers = [(draw, extent(draw)) for draw in terrain(sc, meta['clip'])]
    for idx in sorted({draw[0] for draw, _ in layers}):
        name = sc.textures[idx]['external']
        _, data = attachment_source(archive, 'sc/' + name)
        meta['textures'][name] = digest(data)
        textures[idx] = Atlas(data)
    width, height = meta['width'], meta['height']
    for y in range(0, height, 512):
        bottom = min(height, y + 512)
        strip = Image.new('RGBA', (width, bottom-y))
        for draw, ((l, t), (r, b)) in layers:
            left, right = max(0, floor(l)), min(width, ceil(r))
            top, end = max(y, floor(t)), min(bottom, ceil(b))
            if right <= left or end <= top:
                continue
            for j in range(top, end, 128):
                patch = rasterize([draw], textures, [left, j, right, min(j+128, end)])
                strip.alpha_composite(patch, (left, j-y))
        out = BytesIO()
        strip.save(out, format='WEBP', quality=88, method=4)
        data = out.getvalue()
        path = f'assets/hud-native/v19/goblin-route-{y//512}.webp'
        meta['strips'].append(dict(path=path, y=y, height=bottom-y, sha256=digest(data)))
        yield ROOT/'public'/path, data


def generate(archive):
    _, display = attachment_source(archive, 'sc/map.sc')
    sc = SC6(display)
    source = archive.read('assets/logic/npcs.csv')
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    keys = ['SINGLEPLAYER', 'NPC_ATTACK_BUTTON', 'STARS_TOTAL', 'SINGLE_PLAYER_AVAILABLE_LOOT',
            'SINGLE_PLAYER_LEVEL_WARNING_HEADER', 'SINGLE_PLAYER_LEVEL_WARNING']
    clip = sc.exports['map']
    slots = placements(sc, clip)
    require(slots == placements(sc, sc.exports['map_02']), 'Review map variants')
    villages = json.loads((ROOT/'reference/campaign/runtime.json').read_text())['stages']
    rows = decoded_rows(source)
    pins = []
    for row in rows[2:]:
        npc = dict(zip(rows[0], row))
        key = npc.get('MapInstanceName', '')
        if not key.startswith('npc') or npc.get('SinglePlayer') != 'TRUE':
            continue
        stage = villages[len(pins)]
        require(key == f"npc{stage['stage']}" and labels[npc['TID']] == stage['name']
                and slots[key]['id'] == sc.exports['inactive_hotspot'], 'Review NPC ' + key)
        require(int(npc.get('minRecommendedTHLevel') or 0) == (stage['recommendedTownHall'] or 0),
                'Review Town Hall recommendation for ' + key)
        pins.append([slots[key]['x'], slots[key]['y']])
    require(len(pins) == 90, 'Review Goblin stage count')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), npcsSha256=digest(source), textsSha256=digest(texts),
                clip=clip, width=512, height=round(slots['area2']['bounds'][3]),
                stones=sum(x['id'] == 366 for x in sc.instances(clip, 0)), pins=pins,
                labels={k: labels['TID_'+k] for k in keys}, textures={}, assets={}, strips=[])
    # Follow the same generation of the Attack window as the Practice tab.
    layout = placements(sc, sc.exports['content_singleplayer_2025'])
    regular = layout['single_player_available_loot']['id']
    dark = layout['single_player_available_loot_de']['id']
    header = placements(sc, layout['singleplayer_header']['id'])
    stars = header['stars_asset']['id']
    warning = placements(sc, regular)['level_warning_container']['id']
    require(warning == placements(sc, dark)['level_warning_container']['id']
            and labels['TID_SINGLE_PLAYER_LEVEL_WARNING'].count('<number>') == 1,
            'Review Single Player warnings')

    def bounds(parent, shape):
        layers = frame_layers(sc, 'map panel', parent, [shape])
        return list(map(int, pixel_bounds(np.array([extent(d) for d in layers]))))

    def panel(parent):
        fields = placements(sc, parent)
        for field in fields.values():
            if field['id'] in sc.textfields:
                text = sc.text_field(field['id'])
                field.update(fontSize=text['fontSize'], font=text['font'], color=text['fontColor'])
        return dict(clip=parent, plate=bounds(parent, 1553), fields=fields)

    def loot(parent):
        icons = dict(gold=bounds(parent, 46), elixir=bounds(parent, 47))
        if parent == dark:
            icons['dark'] = bounds(parent, 45)
        return dict(**panel(parent), icons=icons)

    meta.update(layout=layout, heading=header, stars=panel(stars), warning=panel(warning),
                available=dict(regular=loot(regular), dark=loot(dark)))
    require(meta['stars']['fields']['star']['id'] == 1610, 'Review total star')
    require(sc.clip(warning)['children'][:2] == [1553, 175], 'Review warning layers')
    draw, asset = ui_renderer(archive, sc, meta, 'goblin')
    for name, symbol, layers, frame in [
            ('open', 'inactive_hotspot', [367], 0),
            ('active', 'active_hotspot', [367, 370], 0),
            ('locked', 'locked_hotspot', [375, 376], 0),
            ('empty', 1987, [341, 340], 0),
            ('star', 1987, [341], 1),
            ('attack', 1997, [298], 0),
            ('gold', dark, [46], 0),
            ('elixir', dark, [47], 0),
            ('dark', dark, [45], 0),
            ('loot', dark, [1553], 0),
            ('warning', warning, [1553, 175], 0),
            ('total', stars, [1553, 1610], 0),
            ('tab', 2180, [493], 0)]:
        i = sc.exports[symbol] if isinstance(symbol, str) else symbol
        image = draw(frame_layers(sc, name, i, layers, frame))
        yield asset(name, image, dict(clip=i, frame=frame, layers=layers))
    yield from strips(archive, sc, meta)
    yield ROOT/'reference/hud/goblin-map-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Goblin map differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), flush=True)
