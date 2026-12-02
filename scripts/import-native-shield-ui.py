#!/usr/bin/env python3
"""Extract Classic Magic Shield UI, scene entry timing, and gem offers from the pinned client."""
import argparse
import json
import tomllib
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

    # Follow the popup schema: the monolithic ui.sc also contains a legacy
    # shield_popup_2025 export that uses three identical placeholder illustrations.
    schema = tomllib.loads(source('ui/shield/shield_popup.toml', pins).decode())['root']
    canvas = schema['comps'][0]
    require(canvas['code_class'] == 'MagicShieldPopupSchema', 'Unexpected shield controller')
    path, export = schema['children'][0]['comps'][0]['resource_mc'].split(' | ')[0].rsplit('/', 1)
    popup = FrameRenderer(path+'.sc', pins)
    sc = popup.scene
    timeline = sc.clip(sc.exports[export])
    image('heading', popup.frame(314, (976, 300), (0, -210), omit={313}))
    for i, node in enumerate([317,318,319], 1):
        image('item-'+str(i), popup.frame(node, (304, 360), (-149, -208)))
    image('continue', popup.frame(321, (246, 86), (-122, -41)))
    for key, frame in [('empty',2), ('standard',0)]:
        im = popup.frame(313, (202, 127), (-101,-64), omit={308,310,311,312})
        status = sc.clip(313)
        i, mat, tint = next(part for part in status['frames'][0] if status['names'][part[0]] == 'shield_icon')
        popup.paint(im,status['children'][i],np.array([-101,-64]),sc.matrix(status['bank'],mat),
                    sc.color(status['bank'],tint),(),frame)
        image('status-'+key,im)
    for node, name in [(310,'remove'),(311,'buy')]:
        image(name,popup.frame(node,(106,41),(-53,-21)))
    image('cooldown',popup.frame(312,(189,54),(-94,-28)))
    backdrop = popup.art.sprite(sc.draw_list(302, 0))
    image('backdrop', backdrop.resize((1115,322), Image.Resampling.LANCZOS))
    # Reproduce the source 60 Hz arrivals without shipping dozens of duplicate pictures.
    end = timeline['labels'].index('anim_stop')
    require(end == 59 and timeline['fps'] == 60, 'Unexpected shield entry timeline')
    css = ['/* Generated from MagicShieldPopupSchema / bl_info_popup. Distances use source scene units. */']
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
        'buy':'SHOP_TITLE','remove':'REMOVE','low':'SHIELD_LOW','cooldown':'COOLDOWN_TIME','next':'CONTINUE','section':'SHOP_CATEGORY_SHIELD',
        'confirmBuy':'BUY_SHIELD_HEADER','buyText':'BUY_SHIELD_TEXT','bought':'SHIELD_BUY_CONFIRMATION',
        'confirmRemove':'POPUP_BREAK_SHIELD','removeText':'POPUP_BREAK_SHIELD_TEXT','cooling':'SHIELD_ON_COOLDOWN',
    }.items()}
    close_frame = timeline['labels'].index('anim_close')
    exit_alpha = {}
    for layer in ['title','info_item1','info_item2','info_item3','button_continue','bg']:
        idx = timeline['names'].index(layer)
        exit_alpha[layer] = [
            next((round(float(sc.color(timeline['bank'],tint)[0][3]),4)
                  for i,_,tint in frame if i==idx),0)
            for frame in timeline['frames'][close_frame:]]
    data = dict(fps=timeline['fps'],exitAlpha=exit_alpha,lowSeconds=canvas['properties']['low_threshold_seconds'],newVillageHours=int(glob['NEWBIE_SHIELD_HOURS'][0]['NumberValue']),labels=labels,
                instructions=[strings['TID_SHIELD_INFO_ITEM'+str(i)] for i in range(1,4)], offers=offers)
    output('reference/hud/magic-shield.json', (json.dumps(data, indent=2, ensure_ascii=False)+'\n').encode())
    print('Verified both Classic shield faces, shield information, and all three Magic Shield offers.')


if __name__=='__main__':
    main()
