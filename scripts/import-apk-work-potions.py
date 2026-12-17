#!/usr/bin/env python3
"""Read the shared booster prompt, button and timed work effects from the local APK."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import stretch, ui_renderer


def generate(archive):
    _, ui = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(ui)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    source = archive.read('assets/logic/globals.csv')
    rules = records(decoded_rows(source))
    catalog = json.loads((ROOT / 'reference/magic-items/catalog.json').read_bytes())
    export = 'pop_up_booster_purchase'
    root = sc.exports[export]
    slots = placements(sc, root)
    button = slots['button']['id']
    lab = placements(sc, sc.exports['research_content_2'])
    require(lab['booster_button']['id'] == button, 'Review research button')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(ui), textsSha256=digest(texts), globalsSha256=digest(source),
                export=export, slots=slots, button=placements(sc, button), use=labels['TID_BOOSTER_USE_BUTTON'],
                effects={}, textures={}, assets={})
    for boost, key, prompt in [('builders', 'BUILDERS', 'BUILDERS'),
                               ('laboratory', 'LABORATORY', 'RESEARCH'),
                               ('pets', 'PET_SHOP', 'PET_SHOP')]:
        item, = [v for v in catalog['items'] if v['effect'].get('boost') == boost]
        effect = dict(multiplier=int(rules[f'BOOSTER_{key}_SPEEDUP'][0]['NumberValue']),
                      seconds=int(rules[f'BOOSTER_{key}_DURATION'][0]['NumberValue']))
        require(item['effect'] == dict(boost=boost, **effect), f'Review {boost} potion effect')
        meta['effects'][boost] = dict(item=item['id'], **effect,
                                      title=labels[f'TID_POPUP_BOOST_{prompt}_TITLE'],
                                      prompt=labels[f'TID_POPUP_BOOST_{prompt}_TEXT'])

    draw, asset = ui_renderer(archive, sc, meta, 'potion')
    for name, clip_id, layers in [
        ('frame', root, [178, 179, 179, 180, 181, 181, 182, 178, 183, 10419, 10419,
                         10419, 10419, 10418, 10418, 10418, 117, 7634, 117]),
        ('button', button, [8671, 4377]),
    ]:
        clip = sc.clip(clip_id)
        draws, used = [], []
        for slot, transform, tint in clip['frames'][0]:
            child = clip['children'][slot]
            if child not in layers:
                continue
            used.append(child)
            matrix = sc.matrix(clip['bank'], transform)
            color = sc.color(clip['bank'], tint)
            if name == 'button':
                fields, table = sc.clips[child]
                shape, = fields.values(table, 5, 'H')
                commands = list(sc.commands(shape))
                stretch(commands, matrix)
                draws.extend((idx, verts, matrix, color) for idx, verts in commands)
            else:
                draws.extend(sc.draw_list(child, 0, matrix, color))
        require(used == layers, 'Review ' + name + ' layers')
        img = draw(draws)
        require(img.size == ((446, 271) if name == 'frame' else (176, 83)), 'Review slices')
        yield asset(name, img, layers)
    yield ROOT / 'reference/hud/work-potions-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Work potion export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
