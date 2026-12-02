#!/usr/bin/env python3
"""Extract Classic Magic Shield UI, scene entry timing, and gem offers from the pinned client."""
import argparse
import json
from io import BytesIO

import numpy as np
from PIL import Image

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_frame import FrameRenderer


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    def output(path, content):
        path = ROOT / path
        if check:
            require(path.is_file() and path.read_bytes() == content, f'Shield output differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)

    def image(name, im):
        data = BytesIO()
        im.save(data, 'WEBP', lossless=True, method=6)
        output(f'public/assets/shields/{name}.webp', data.getvalue())

    pins = {r['path']: r['sha256'] for r in json.loads((ROOT/'reference/full-client/manifest.json').read_text())['files']}
    ui = FrameRenderer('sc/ui.sc', pins)
    sc = ui.scene
    clip = sc.clip(sc.exports['ui_top'])
    shield, = [clip['children'][i] for i, _, _ in clip['frames'][0] if clip['names'][i] == 'shield']
    icon = next(part for part in sc.instances(shield, 0) if part['name'] == 'shield_icons')
    info = next(part for part in sc.instances(shield, 0) if part['name']=='remove_guard')
    for key in ['empty', 'standard']:
        im = ui.frame(shield, (152, 63), (-101, -32), omit={icon['id'], 22730})
        frame = sc.clip(icon['id'])['labels'].index('shield_'+key)
        ui.art.paint(im, sc.draw_list(icon['id'], frame, icon['matrix'], icon['color']), (-101, -32))
        ui.paint(im, info['id'], np.array([-101,-32]), info['matrix'], info['color'], ())
        image('hud-'+key, im)

    # Hold each panel at its resting registration point. Live text and actions are HTML.
    image('heading', ui.frame(18284, (976, 240), (0, -150), omit={18278, 18283}))
    for i, node in enumerate([18289,18290,18291], 1):
        image('item-'+str(i), ui.frame(node, (296, 374), (-148, -208)))
    image('continue', ui.frame(10311, (202, 86), (-101, -42)))
    image('status', ui.frame(18283, (202, 108), (-1, -1), omit={18276,18281}))
    image('buy', ui.frame(18282, (160, 46), (-68, -34)))
    # The Remove root has a scaling grid over multiple layers. Its parent places it
    # at native size, so its own grid does not stretch any internal artwork.
    f, t = sc.clips[18281]
    require(f.scalar(t, 3, 'H') == 1, 'Unexpected Remove timeline')
    children = f.values(t, 5, 'H')
    face = Image.new('RGBA', (210, 96))
    start = f.scalar(t, 9)
    for j in range(f.read(f.vector(t, 8, 8)[0])):
        i, mat, tint = [sc.ds.read(sc.elements[start + j * 3 + k], 'H') for k in range(3)]
        ui.paint(face, children[i], np.array([-105,-48]), sc.matrix(f.scalar(t,10),mat), sc.color(f.scalar(t,10),tint), ())
    image('remove', face.crop(face.getbbox()))
    backdrop = ui.art.sprite(sc.draw_list(10301, 0))
    image('backdrop', backdrop.resize((1115,322), Image.Resampling.LANCZOS))
    # Reproduce the source 60 Hz arrivals without shipping dozens of duplicate pictures.
    timeline = sc.clip(sc.exports['shield_popup_2025'])
    end = timeline['labels'].index('anim_stop')
    require(end == 59 and timeline['fps'] == 60, 'Unexpected shield entry timeline')
    css = ['/* Generated from shield_popup_2025. Distances use source scene units. */']
    for layer, selector in [('title','heading'),('info_item1','item-1'),('info_item2','item-2'),
                            ('info_item3','item-3'),('button_continue','continue')]:
        poses = []
        for index, frame in enumerate(timeline['frames'][:end+1]):
            for i, mat, tint in frame:
                if timeline['names'][i] == layer:
                    m = sc.matrix(timeline['bank'], mat)
                    poses.append((index, m[1,2], sc.color(timeline['bank'],tint)[0][3], m[0,0], m[1,1]))
        y = poses[-1][1]
        # Trim consecutive identical final frames. Missing early frames are covered by backwards fill.
        while len(poses)>1 and poses[-1][1:]==poses[-2][1:]:
            poses.pop()
        first, last = poses[0][0], poses[-1][0]
        css.append(f'.shield-screen .shield-{selector} {{ animation: shield-in-{selector} {(last-first)/60:.6f}s linear {first/60:.6f}s backwards; }}')
        css.append(f'@keyframes shield-in-{selector} {{')
        for index, pos, alpha, sx, sy in poses:
            css.append(f'  {100*(index-first)/(last-first):.3f}% {{ opacity: {alpha:.4f}; transform: translateY(calc({pos-y:.3f} * var(--su))) scale({sx:.4f}, {sy:.4f}); }}')
        css.append('}')
    output('src/ui/shield-entry.css', ('\n'.join(css)+'\n').encode())

    shop = FrameRenderer('sc/shop.sc', pins)
    image('shop-info', shop.frame(1148,(58,58),(-29,-29)))
    image('shop-tab', shop.art.sprite(shop.scene.draw_list(31, 0)))
    image('shop-heading', shop.art.sprite(shop.scene.draw_list(24, 0)))
    image('shop-shield', shop.frame(1767,(222,208),(-111,-104)))
    image('shop-card', shop.frame(1865,(248,332),(-124,-166),omit={1148,1857},frame=1))

    strings = {r[0]:r[1] for r in decoded_rows(source('localization/texts.csv', pins)) if len(r)>1}
    rows = records(decoded_rows(source('logic/shields.csv',pins)))
    offers = []
    for row, in rows.values():
        if row['Deprecated']=='TRUE' or row['IsLegends']=='TRUE':
            continue
        require(row['IconExportName']=='shield_standard_angle','Unexpected shield offer')
        offers.append(dict(hours=int(row['TimeH']), gems=int(row['Diamonds']), cooldown=int(row['CooldownS']),
                           name=strings[row['TID']], info=strings[row['InfoTID']]))
    glob = records(decoded_rows(source('logic/globals.csv',pins)))
    labels = {k:strings['TID_'+tid] for k,tid in {
        'none':'SHIELD_NONE','title':'MAGIC_SHIELD_TITLE','inactive':'NO_SHIELD_TEXT','active':'SHIELD_ACTIVE_TEXT',
        'buy':'BUY_SHIELD','remove':'SHIELD_POPUP_REMOVE_BUTTON','next':'CONTINUE','section':'SHOP_CATEGORY_SHIELD',
        'confirmBuy':'BUY_SHIELD_HEADER','buyText':'BUY_SHIELD_TEXT','bought':'SHIELD_BUY_CONFIRMATION',
        'confirmRemove':'POPUP_BREAK_SHIELD','removeText':'POPUP_BREAK_SHIELD_TEXT','cooling':'SHIELD_ON_COOLDOWN',
    }.items()}
    data = dict(newVillageHours=int(glob['NEWBIE_SHIELD_HOURS'][0]['NumberValue']),labels=labels,
                instructions=[strings['TID_SHIELD_INFO_ITEM'+str(i)] for i in range(1,4)], offers=offers)
    output('reference/hud/magic-shield.json', (json.dumps(data, indent=2, ensure_ascii=False)+'\n').encode())
    print('Verified both Classic shield faces, shield information, and all three Magic Shield offers.')


if __name__=='__main__':
    main()
