#!/usr/bin/env python3
"""Extract the defensive posts, card button and placement labels from the supplied APK."""
import json

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.catalog_entry import run, verified_tables
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, ui_renderer


def generate(archive):
    table, meta = verified_tables(archive)
    flag, = table('hero_flags')['EmptyHeroFlag']
    require(flag['Width'] == flag['Height'] == '2', 'Review banner footprint')
    meta.update(flag=flag, textures={}, assets={}, heroes={})
    heroes = table('heroes')
    raw = archive.read('assets/localization/texts.csv')
    meta['sources']['localization/texts.csv'] = digest(raw)
    labels = {row[0]: row[1] for row in decoded_rows(raw) if len(row) > 1}
    meta['labels'] = {k: labels['TID_'+k] for k in (
        'HERO_SWAP', 'INFO_SCREEN_TITLE_HERO_FLAG', 'HERO_TAVERN_POP_UP_DEFENCE_TEXT',
        'HERO_FLAG', 'HERO_FLAG_INFO', 'HERO_SLOT_DESCRIPTION', 'NO_HERO_FLAGS_PLACED',
        'HERO_TAVERN_POP_UP_DEFENCE_BUTTON', 'HERO_TAVERN_POP_UP_UNPLACED_FLAG_BUTTON')}

    def scene(name):
        key = 'sc/'+name+'.sc'
        _, blob = attachment_source(archive, key)
        meta['sources'][key] = digest(blob)
        ui = SC6(blob)
        return ui, ui_renderer(archive, ui, meta, 'banner')

    hall, (draw, asset) = scene('hero_tavern')
    card = placements(hall, hall.exports['hero_card_unlock'])['hero_card']['id']
    meta['buttons'] = {k: placements(hall, card)[k] for k in ('defending_button', 'attacking_button')}
    info = placements(hall, card)['info_button']
    clip = hall.clip(card)
    transform, = [hall.matrix(clip['bank'], ref) for index, ref, _ in clip['frames'][0]
                  if clip['children'][index] == info['id']]
    require(transform[0, 1] == transform[1, 0] == 0 and transform[0, 0] == transform[1, 1],
            'Review rotated or stretched Hero Hall info button')
    meta['infoButton'] = dict(info, scale=float(transform[0, 0]))
    button = meta['buttons']['defending_button']['id']
    frame = hall.clip(button)['labels'].index('defending')
    layers = [417, 102]
    path, png = asset('defend', draw(frame_layers(hall, 'defend', button, layers, frame)),
                      dict(clip=button, frame=frame, layers=layers))
    yield str(path.relative_to(ROOT)), png

    # Keep the live hero portrait, level and upgrade state separate from the swap symbol.
    ui, (draw_swap, _) = scene('ui')
    swap = ui.exports['buildingbutton_hero_swap']
    slots = placements(ui, swap)
    layers = frame_layers(ui, 'swap', swap, [slots['icon_swap']['id']])
    left, top, *_ = pixel_bounds(np.array([extent(d) for d in layers]))
    cell = Image.new('RGBA', (100, 100))
    cell.alpha_composite(draw_swap(layers), (int(left)+50, int(top)+50))
    path, png = asset('swap', cell, dict(clip=swap, slots=slots))
    yield str(path.relative_to(ROOT)), png

    body, (paint, _) = scene('buildings')
    bases, (ground, _) = scene('building_bases')
    for key, name in dict(king='Barbarian King', queen='Archer Queen', prince='Minion Prince',
                          warden='Grand Warden', champion='Royal Champion', duke='Dragon Duke').items():
        row = heroes[name][0]
        require(row['HeroFlagSWF'] == flag['SWF'] == 'sc/buildings.sc', 'Review hero flag source')
        post = row['HeroFlagExportName']
        base = row['HeroFlagBaseExportName']
        clip = body.exports[post]
        animation = body.clip(clip)
        frames = [list(body.draw_list(clip, i)) for i in range(len(animation['frames']))]
        stone = list(bases.draw_list(bases.exports[base], 0))

        def crop(layers):
            return list(map(int, pixel_bounds(np.array([extent(d) for d in layers]))))

        # The two files have their own texture indices. Composite about their shared origin.
        x, y, r, b = crop(stone + [layer for f in frames for layer in f])
        size = r-x, b-y
        platform = Image.new('RGBA', size)
        l, t, *_ = crop(stone)
        platform.alpha_composite(ground(stone), (l-x, t-y))
        sheet = Image.new('RGBA', (size[0]*len(frames), size[1]))
        for i, layers in enumerate(frames):
            l, t, *_ = crop(layers)
            image = platform.copy()
            image.alpha_composite(paint(layers), (l-x, t-y))
            sheet.paste(image, (i*size[0], 0))
            if i == 0:
                path, png = asset(key, image, dict(post=post, base=base))
                yield str(path.relative_to(ROOT)), png
        path, png = asset(key+'-motion', sheet, dict(clip=clip, frames=len(frames)))
        yield str(path.relative_to(ROOT)), png
        fields = ('AttackSpeed', 'NewTargetAttackDelay', 'AttackRange',
                  'AlertRadius', 'MaxSearchRadiusForDefender')
        def guard_stats(level):
            return {field: int(level.get(field, 0)) for field in fields}
        guard = guard_stats(row)
        require(all(guard_stats(level) == guard for level in inherited_levels(heroes[name])),
                'Review level-specific guard settings for ' + name)
        meta['heroes'][key] = dict(name=name, guard=guard, width=size[0], height=size[1],
                                   originX=-x/size[0], originY=-y/size[1],
                                   frames=len(frames), fps=animation['fps'])
    yield 'reference/hud/hero-banners-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
