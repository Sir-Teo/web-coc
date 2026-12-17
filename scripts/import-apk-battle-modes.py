#!/usr/bin/env python3
'''Read the Battle and Ranked Battle cards and rule tables in the supplied client.'''
import json

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.catalog_entry import run
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, ui_renderer


def generate(archive):
    _, data = attachment_source(archive, 'sc/map.sc')
    scene = SC6(data)
    sources = {}

    def table(path):
        raw = archive.read('assets/' + path + '.csv')
        sources[path] = digest(raw)
        fields, _, *rows = decoded_rows(raw)
        return fields, [row for row in rows if row[0]]

    _, texts = table('localization/texts')
    labels = {r[0]: r[1] for r in texts}
    _, globals_ = table('logic/globals')
    minimum, = [int(r[1]) for r in globals_ if r[0] == 'RANKED_MIN_TH']
    fields, rows = table('logic/league_tiers')
    leagues = []
    for row in rows:
        item = dict(zip(fields, row))
        leagues.append(dict(id=item['Name'], name=labels[item['TID']],
                            attacks=int(item['MaxBattleCount']),
                            minPlayers=int(item['GroupSizeMin']), maxPlayers=int(item['GroupSizeMax'])))
    require(rows[0][0] == 'Unranked' and leagues[0]['attacks'] == 0, 'Review league rows')
    keys = ['MULTIPLAYER', 'MODE_SELECT_CASUAL', 'MODE_SELECT_RANKED', 'PVP_BUTTON',
            'FORGE_SLOT_UNLOCKS', 'RANKED_MODE_INFO_TITLE']
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(data), sources=sources, minTownHall=minimum, leagues=leagues,
                labels={k: labels['TID_'+k] for k in keys}, cards={}, textures={}, assets={})
    draw, asset = ui_renderer(archive, scene, meta, 'battle-mode')

    def save(name, clip, ids, sc=scene, render=draw):
        layers = frame_layers(sc, name, clip, ids)
        box = list(map(int, pixel_bounds(np.array([extent(d) for d in layers]))))
        path, blob = asset(name, render(layers), dict(clip=clip, layers=ids, bounds=box))
        return str(path.relative_to(ROOT)), blob

    for name, export, ids in [
        ('wide', 'casual_mode_large_card', [1686, 415]),
        ('casual', 'casual_mode_default', [1686, 451]),
        ('locked', 'ranked_mode_locked_card', [1686, 467, 450, 186]),
        ('ranked', 'ranked_mode_default', [1686, 452]),
    ]:
        clip = scene.exports[export]
        slots = placements(scene, clip)
        require(slots['info']['id'] == 1724, 'Review card info control')
        if name in ('casual', 'wide'):
            require(slots['button_attack']['id'] == 2059 and slots['button_log']['id'] == 2077,
                    'Review casual mode controls')
        meta['cards'][name] = dict(export=export, clip=clip, slots=slots)
        yield save(name, clip, ids)

    # Skip the red notification badge and alternate revenge/live frames.
    require(scene.clip(2077)['labels'][0] == 'default', 'Review battle log state')
    yield save('log', 2077, [2060, 1834, 2061])
    yield save('find', 2059, [2058])
    meta['find'] = placements(scene, 2059)
    meta['cost'] = placements(scene, meta['find']['coin_cost']['id'])
    yield save('gold', 1410, [1408])
    ranked = meta['cards']['ranked']['slots']
    yield save('defense', ranked['button_defense']['id'], [2060, 460])
    yield save('signup', ranked['button_signup']['id'], [1717])
    meta['league'] = placements(scene, ranked['league_icon']['id'])
    meta['signup'] = placements(scene, ranked['button_signup']['id'])
    source = dict(zip(fields, rows[0]))
    _, raw = attachment_source(archive, source['IconSWF'])
    meta['uiSha256'] = digest(raw)
    ui = SC6(raw)
    badge = ui.exports[source['IconExportName']]
    ui_draw, _ = ui_renderer(archive, ui, meta, 'battle-mode')
    yield save('unranked', badge, [655], ui, ui_draw)

    # Pack the small HUD poses in one column. Levels remain live text so three
    # divisions share a single icon. Legend I has an empty first shimmer frame.
    badges = []
    exports = {}
    cells = {}
    for league, row in zip(leagues[1:], rows[1:]):
        item = dict(zip(fields, row))
        export = item['LeagueBannerIconHUD']
        require(item['IconSWF'] == source['IconSWF'], 'League moved to a different display')
        clip = ui.exports[export]
        if export not in exports:
            m = ui.clip(clip)
            base, field, *extra, level = m['children']
            require(base in ui.shapes and field == 13502 and level in (13894, 13898)
                    and extra in ([], [13783], [13856, 13783]), 'Review small league layers')
            if 13856 in extra:
                require(not list(ui.draw_list(13856, 0)), 'Review Legend I shimmer pose')
            ids = [base] + ([13783] if 13783 in extra else [])
            layers = frame_layers(ui, export, clip, ids)
            box = list(map(int, pixel_bounds(np.array([extent(d) for d in layers]))))
            image = ui_draw(layers)
            require(min(box) >= -32 and max(box) <= 32, 'Badge exceeds cell')
            cell = Image.new('RGBA', (64, 64))
            cell.alpha_composite(image, (32 + box[0], 32 + box[1]))
            key = digest(cell.tobytes())
            if key not in cells:
                cells[key] = len(badges)
                badges.append(cell)
            anchor = placements(ui, clip)['league_level']
            text = placements(ui, level)['level']
            position = [round(v + anchor[axis] + 32, 2)
                        for v, axis in zip(text['bounds'], ['x', 'y', 'x', 'y'])]
            exports[export] = dict(clip=clip, layers=ids, cell=cells[key], text=position)
        number = labels[item['TIDShort']].split()[-1]
        require(league['name'].endswith(' ' + number), 'Review division label')
        league.update(icon=export, level=number, short=labels[item['TIDShort']])
    sheet = Image.new('RGBA', (64, 64 * len(badges)))
    for index, cell in enumerate(badges):
        sheet.paste(cell, (0, 64 * index))
    path, blob = asset('leagues', sheet, dict(exports=exports, cells=len(badges)))
    yield str(path.relative_to(ROOT)), blob
    yield 'reference/hud/battle-modes-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
