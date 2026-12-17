#!/usr/bin/env python3
"""Extract visit loot, trophy stakes and attack storage meters from the supplied UI."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import frame_layers, ui_renderer


def verify_npc_loot(archive):
    """The game already ships the village values. Check them against this APK in place."""
    raw = archive.read('assets/logic/npcs.csv')
    fields, _, *rows = decoded_rows(raw)
    source = {r[0]: dict(zip(fields, r)) for r in rows if r[0]}
    folder = ROOT / 'reference/campaign'
    catalog = json.loads((folder / 'catalog.json').read_bytes())['stages']
    stages = json.loads((folder / 'runtime.json').read_bytes())['stages']
    require(len(catalog) == len(stages) == 109, 'Review NPC roster')
    verified = []
    for record, stage in zip(catalog, stages):
        row = source[record['id']]
        amounts = [int(row[k] or 0) for k in ('Gold', 'Elixir', 'DarkElixir')]
        require(record['stage'] == stage['stage'] and row['SinglePlayer'] == 'TRUE'
                and amounts == [stage[k] for k in ('gold', 'elixir', 'darkElixir')],
                'Review village loot for ' + record['id'])
        verified.append([stage['stage'], record['id'], *amounts])
    return dict(npcsSha256=digest(raw), rows=len(verified),
                lootSha256=digest(json.dumps(verified, separators=(',', ':')).encode()))


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    source = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}


    visit = placements(ui, ui.exports['ui_top_left_visit'])
    two = placements(ui, visit['available_loot']['id'])
    three = placements(ui, visit['available_loot2']['id'])
    right = placements(ui, ui.exports['ui_top_right2_attack'])
    pair = placements(ui, ui.exports['ui_top_right_attack'])
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(source), textures={}, assets={},
                visit=visit, player=placements(ui, visit['player_name']['id']),
                available=two, availableDark=three, storage=pair, storageDark=right, meters={}, colors={},
                labels=dict(available=labels['TID_AVAILABLE_LOOT'], defeat=labels['TID_IF_LOST']))
    meta['npcLoot'] = verify_npc_loot(archive)
    draw, asset = ui_renderer(archive, ui, meta, 'raid')
    for key, source_name, backing, gloss in [
            ('gold', 'gold', 23047, [23052]),
            ('elixir', 'elixir', 23047, [23054, 23055, 23055]),
            ('dark', 'dark_elixir', 23053, [23054, 23055, 23055])]:
        field = source_name + '_bar'
        if key != 'dark':
            require(right[field]['id'] == pair[field]['id'] and three[source_name] == two[source_name],
                    'Review two-resource placement')
        meter = placements(ui, right[field]['id'])
        bar = meter['bar']['id']
        require(len(ui.clip(bar)['frames']) == 200, 'Review meter timeline')
        meta['meters'][key] = meter
        color = ui.text_field(three['loot_' + source_name]['id'])['fontColor']
        meta['colors'][key] = f'#{color & 0xffffff:06x}'
        icon = three[source_name]['id']
        # Use the unscaled resource symbol on both sides. The meter reveals
        # the colored face from right to left, with fixed gloss at either end.
        for name, clip, parts, frame in [
                (key, icon, [ui.clip(icon)['children'][0]], 0),
                (key + '-full', bar, [backing, 23048, 23049, 23050, *gloss], 0),
                (key + '-empty', bar, [backing, *gloss], 199)]:
            image = draw(frame_layers(ui, name, clip, parts, frame))
            yield asset(name, image, dict(clip=clip, frame=frame, layers=parts))
    lost = two['if_lost']['id']
    require(lost == three['if_lost']['id'], 'Review trophy loss')
    meta['loss'] = placements(ui, lost)
    meta['win'] = placements(ui, two['score']['id'])
    yield asset('trophy', draw(frame_layers(ui, 'trophy', lost, [654])),
                dict(clip=lost, frame=0, layers=[654]))
    yield ROOT/'reference/hud/battle-loot-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Loot HUD differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
