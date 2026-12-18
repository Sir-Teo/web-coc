#!/usr/bin/env python3
"""Measure and export the shared weekly deal and information faces in shop.sc."""
import argparse
import json
from zipfile import ZipFile

import numpy as np
from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, ui_renderer


def generate(archive):
    _, scene = attachment_source(archive, 'sc/shop.sc')
    shop = SC6(scene)
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(scene), textures={}, assets={}, faces={})
    localization = archive.read('assets/localization/texts.csv')
    texts = {r[0]: r[1] for r in decoded_rows(localization) if len(r) > 1}
    meta['textsSha256'] = digest(localization)
    meta['confirmation'] = dict(title=texts['TID_TRADER_CONFIRM_TITLE'],
                                question=texts['TID_TRADER_CONFIRM_TEXT'])
    require(meta['confirmation'] == dict(title='Buy Deal?', question='Buy <num>x <item>?'),
            'Review Trader purchase wording')
    draw, asset = ui_renderer(archive, shop, meta, 'trader')
    for name in ('trader_item', 'trader_item_info'):
        ids = [shop.exports[name + str(i)] for i in range(1, 4)]
        clips = [shop.clip(i) for i in ids]
        require(all(all(c[key] == clips[0][key] for key in ('bank', 'children', 'frames', 'names'))
                    for c in clips), 'Review Trader face variants')
        meta['faces'][name] = dict(clips=ids, slots=placements(shop, ids[0]))
    front = meta['faces']['trader_item']
    card = front['clips'][0]
    info = front['slots']['button_info']['id']
    quantity = front['slots']['multiplier_item']['id']
    clip = shop.clip(quantity)
    transform = next(m for i, m, _ in clip['frames'][0] if clip['names'][i] == 'multiplier')
    meta['quantityMatrix'] = shop.matrix(clip['bank'], transform)[:2].tolist()
    meta['fields'] = {k: shop.text_field(v['id']) for k, v in {
        **front['slots'], **meta['faces']['trader_item_info']['slots'],
        **placements(shop, quantity)}.items() if k in (
            'price', 'item_name', 'Storage_Full_Text', 'title', 'description', 'multiplier')}
    # Leave text, the dynamic reward icon and the nonpainting tap areas to the DOM.
    for name, root, layers in [
        ('card', card, [1, 1143, 1144]),
        ('details', meta['faces']['trader_item_info']['clips'][0], [1]),
        ('price', card, [1145]),
        ('gem', card, [4]),
        ('amount', quantity, [5, 1147]),
        ('info', info, [7, 8, 9]),
    ]:
        draws = frame_layers(shop, name, root, layers)
        left, top, *_ = pixel_bounds(np.array([extent(d) for d in draws]))
        yield asset(name, draw(draws), dict(clip=root, layers=layers, origin=[int(left), int(top)]))
    for ore in ('shiny', 'glowy', 'starry'):
        name = f'icon_{ore}_ore'
        root = shop.exports[name]
        yield asset(ore, draw(list(shop.draw_list(root, 0))), dict(export=name, clip=root))
    yield ROOT/'reference/hud/trader-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as source:
        for path, data in generate(source):
            if args.check:
                require(path.read_bytes() == data, f'Trader asset differs: {path}')
            else:
                path.write_bytes(data)
            print(path.name, len(data))
