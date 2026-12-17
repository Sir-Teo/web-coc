#!/usr/bin/env python3
"""Read Star Bonus snack packs, consumables and unranked Ladder rewards."""
import argparse
import json
from zipfile import ZipFile

from native_art.layout import placements
from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import frame_layers, stretch, ui_renderer


def generate(archive):
    _, source = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts), tables={},
                textures={}, assets={}, packs={}, items={})
    draw, asset = ui_renderer(archive, sc, meta, 'snack')

    def table(name):
        data = archive.read('assets/logic/'+name+'.csv')
        meta['tables'][name] = digest(data)
        return records(decoded_rows(data))

    boxes = table('random_reward_boxes')
    rewards = table('random_rewards')
    snacks = table('consumables')
    ids = {'Multiplayer Signature Muffins': 'battle-bake-2', 'Multiplayer Pro Muffins': 'battle-bake-3',
           'Multiplayer Elite Muffins': 'battle-bake-4', 'Builder Bite': 'builder-bite',
           'Lab Licorice': 'study-soup', 'Hero Honey': 'mighty-morsel', 'Power Pancakes': 'power-pancakes',
           'Clan Castle Crumbs': 'castle-slice', 'Loot Lollipop': 'loot-cart-lolly', 'Star Snicker': 'star-snack'}
    for size, key in [('Small', '2'), ('Large', '5')]:
        box = boxes['StarBonusChest'+size]
        choices = []
        for row in box:
            weight = int(row['Weight'])
            if weight == 0:
                continue
            reward, = rewards[row['Reward']]
            require(reward['RewardType'] == 'Consumable' and reward['MinAmount'] == reward['MaxAmount'] == '1',
                    'Review '+row['Reward'])
            choices.append(dict(id=ids[reward['RewardName']], weight=weight, th=int(reward['RequiredTHLevel'])))
        require(sum(c['weight'] for c in choices) == 100, 'Review pack weights')
        name = 'pack-'+key
        clip = sc.exports[box[0]['IconExportName']]
        mesh, = sc.clip(clip)['children']
        yield asset(name, draw(frame_layers(sc, name, clip, [mesh])), [clip, mesh])
        meta['packs'][name] = dict(name=labels['TID_CHEST_STARBONUS_'+key], choices=choices)
    for name, key in ids.items():
        row, = snacks[name]
        clip = sc.exports[row['IconExportName']]
        bounds, mesh = sc.clip(clip)['children']
        require(bounds == 7745, 'Review '+name)
        if key != 'mighty-morsel':
            yield asset(key, draw(frame_layers(sc, key, clip, [mesh])), [clip, mesh])
        meta['items'][key] = dict(name=labels[row['TID']], description=labels[row['InfoTID']],
                                   activation=int(row['ActivationExpirySeconds']),
                                   unique=row.get('UniqueInStorage') == 'TRUE',
                                   duration=int(row.get('DurationSeconds', 0)),
                                   rate=int(row.get('BoostMultiplier', 0)),
                                   loot=int(row.get('BoostLootPercentage', 0)),
                                   battles=int(row.get('BattleUsages', row.get('AutoFillCCBattles', 0))),
                                   defenses=int(row.get('DefenseUsages', 0)),
                                   defenseLoot=int(row.get('BoostDefenseLootPercentage', 0)),
                                   extra=int(row.get('ExtraStarBonuses', 0)))
    tiers = table('league_tiers')['Unranked']
    require(all(int(r['TH']) == i for i, r in enumerate(tiers, 1)), 'Review unranked tiers')
    meta['unranked'] = [dict(gold=int(r['GoldReward']), elixir=int(r['ElixirReward']),
                             dark=int(r['DarkElixirReward'])) for r in tiers]
    meta['curve'] = [[int(r['NumberArray']), int(r['AltNumberArray'])]
                     for r in table('globals')['LEAGUE_BONUS_PERCENTAGES']]
    meta['label'] = labels['TID_LEAGUE_BONUS']
    window = sc.exports['starbonus_info_popup_05']
    require(sc.clip(window)['labels'] == ['ore_excluded', 'ore_included'], 'Review Star Bonus panels')
    meta['slots'] = {}
    keys = ['STAR_BONUS_WINDOW_TITLE', 'ALLIANCE_WAR_STAT_NUM_2STARS',
            'STARBONUS_INFO_TITLE_FIVE_STARS', 'STARBONUS_WINDOW_TREASURY',
            'STAR_BONUS_DESCRIPTION_BLACKSMITH', 'STORAGE_ITEM_USES_EXPIRES',
            'STORAGE_ITEM_USES_LEFT', 'STORAGE_ITEM_USES_ACTIVE', 'WAITING']
    meta['labels'] = {k: labels['TID_'+k] for k in keys}
    for frame, name in enumerate(['rewards', 'rewards-ore']):
        meta['slots'][name] = placements(sc, window, frame)
        # Resolve the wooden backing in its own coordinates, then apply the parent
        # transform. The three-slice strips have solid ends only three pixels wide.
        layers = []
        for clip, selected, outer in [(17750, [6369, 4621, 6347, 6371, 6346, 806], True),
                                       (window, [4621,13041,17794,12630,17799,17800], False)]:
            c = sc.clip(clip)
            parent = sc.clip(window)
            s, t, tint = parent['frames'][frame][1]
            require(parent['children'][s] == 17750 and tint == 65535, 'Review wood')
            transform = sc.matrix(parent['bank'], t)
            for slot, trans, color in c['frames'][0 if outer else frame]:
                child = c['children'][slot]
                if child not in selected:
                    continue
                matrix = sc.matrix(c['bank'], trans)
                tint = sc.color(c['bank'], color)
                if child in (4621,6371,6369,13041,17794):
                    fields, table = sc.clips[child]
                    mesh, = fields.values(table, 5, 'H')
                    commands = list(sc.commands(mesh))
                    if child not in (4621,6371):
                        stretch(commands, matrix)
                    else:
                        # Scale only the middle strip. Preserve the signed axis for the flipped shadow.
                        a,b,right,d = sorted({x for _,verts in commands for x in verts[:,0]})
                        scale = abs(matrix[0,0])
                        edges = {a:a*scale, b:a*scale+b-a, right:d*scale+right-d, d:d*scale}
                        for _, verts in commands:
                            verts[:,0] = [edges[x] for x in verts[:,0]]
                        matrix[0,0] /= scale
                    group = [(idx, v, matrix, tint) for idx,v in commands]
                else:
                    group = sc.draw_list(child, 0, matrix, tint)
                layers.extend((i,v,transform @ m if outer else m,col) for i,v,m,col in group)
        yield asset(name, draw(layers), [window, frame, 17750, 13041, 17794, 12630, 17799, 17800])
    for name, clip in [('resource', 4912), ('ore', 17785)]:
        yield asset(name, draw(frame_layers(sc, name, clip, [4070])), [clip,4070])
    yield ROOT/'reference/hud/snacks-19.json', (json.dumps(meta, indent=2)+'\n').encode()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Snack export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
