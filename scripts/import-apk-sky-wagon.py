#!/usr/bin/env python3
"""Trace the ninth Workshop unlock from character to projectile to summoned units."""
import argparse
import json
from io import BytesIO
from native_art.scene_graph import graph_for, crop_textures
from native3d.sctx3d import decode_sctx3d
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.sc6 import SC6, require
from native_art.source_csv import animation_blocks, decoded_rows, inherited_levels, records

NAME = 'Air Troop Launcher'


def artwork(archive, scene, animations, result):
    scene_id = 'chr_air_troop_launcher'
    levels, roots = [], {}
    for level in result['levels']:
        states = {}
        for event in animations[level['animation']]['rows']:
            state = event['Name'].lower()
            if not state or state in states:
                continue
            require(event['SWF'] == 'sc/' + scene_id + '.sc', 'Unexpected animation bank')
            prefix = event['ExportName']
            names = [prefix]
            if event['HasDirections'] == 'TRUE':
                names = [prefix + '_' + str(i+1) for i in range(int(event['DirectionCount']))]
            states[state] = dict(scene=scene_id, exports=names, scale=int(event['Scale'])/100,
                                 actionFrame=int(event['ActionFrame'] or 0), loop=event['Looping']=='TRUE')
        require({'walk','idle','attack','die','parked'} <= states.keys(), 'Review wagon states')
        roots[level['level']] = {n for state in states.values() for n in state['exports']}
        levels.append(dict(level=level['level'], animation=level['animation'], states=states))

    def pack(sc, names, directory, level_roots=None):
        graph = graph_for(sc, sorted(names))
        used = {idx for commands in graph['shapes'].values() for idx, _ in commands}
        pages = {}
        for idx in used:
            name = sc.textures[idx]['external']
            pages[idx] = decode_sctx3d(attachment_source(archive, 'sc/'+name)[1])[0]
        images, _, runtime = crop_textures(graph, pages, directory)
        if level_roots:
            for texture in runtime['textures'].values():
                texture['levels'] = []
            for level, names in level_roots.items():
                partial = graph_for(sc, sorted(names))
                for idx in {t for commands in partial['shapes'].values() for t, _ in commands}:
                    runtime['textures'][str(idx)]['levels'].append(level)
        for path, image in images.items():
            buf = BytesIO()
            if level_roots:
                # Every direction uses the shared hull page. Preserve dimensions,
                # alpha and mesh coordinates while reducing its transfer size.
                replacement = path.removesuffix('.png') + '.webp'
                next(t for t in runtime['textures'].values() if t['path']==path)['path'] = replacement
                image.save(buf, 'WEBP', quality=94, method=3, exact=True)
                path = replacement
            else:
                image.save(buf, 'PNG', compress_level=3)
            yield ROOT/'public'/path, buf.getvalue()
        return runtime

    def encoded(value):
        return (json.dumps(value, separators=(',', ':'))+'\n').encode()

    folder = 'assets/troops-native/skywagon'
    graph = yield from pack(scene, set.union(*roots.values()), folder+'/'+scene_id, roots)
    yield ROOT/'public'/folder/'graph.json', encoded(dict(kind='skywagon', levels=levels, scenes={scene_id: graph}))

    projectiles, exports = {}, set()
    for name, (row,) in result['projectiles'].items():
        require(row['DirectionCount']=='18' and row['ShadowExportName']=='simple_shadow_small',
                'Review barrel directions or shadow')
        names = [row['ExportName']+'_'+str(i) for i in range(1,10)]
        exports.update(names)
        projectiles[name] = dict(row, exports=names)
    folder = 'assets/projectiles-native/skywagon'
    flight = yield from pack(scene, exports, folder+'/'+scene_id)
    buildings = SC6(attachment_source(archive, 'sc/buildings.sc')[1])
    shadow = yield from pack(buildings, ['simple_shadow_small'], folder+'/buildings')
    yield ROOT/'public'/folder/'graph.json', encoded(dict(projectiles=projectiles,
        scenes={scene_id: flight, 'buildings': shadow}, effects={}, emitters={}))


def generate(archive):
    sources = {}

    def read(path):
        data = archive.read('assets/' + path) if path.endswith('.csv') else attachment_source(archive, path)[1]
        sources[path] = digest(data)
        return data

    def table(name):
        return records(decoded_rows(read('logic/' + name + '.csv')))

    characters = table('characters')
    unit = inherited_levels(characters[NAME])
    base = unit[0]
    projectiles = table('projectiles')
    spells = table('spells')
    ability = base['SpecialAbilities']
    ability_rows = table('special_abilities')[ability]
    require(ability_rows[0]['SelfDestruct'] == 'TRUE' and ability_rows[0]['ActiveAfterPlayerInput'] == 'TRUE',
            'Review manual release')
    workshop = inherited_levels(table('buildings')[base['ProductionBuilding']])
    title = next(r[1] for r in decoded_rows(read('localization/texts.csv')) if r and r[0] == base['TID'])
    require(title == 'Sky Wagon' and base['ProductionBuilding'] == 'Siege Workshop' and
            base['BarrackLevel'] == '9', 'Review Workshop unlock')
    # Other events can have empty tracks. Validate only the four named animation blocks.
    wanted = {r['Animation'] for r in unit}
    active = False
    rows = []
    for row in decoded_rows(read('csv/animations.csv')):
        if row and row[0]:
            active = row[0] in wanted
        if active:
            rows.append(row)
    animations = animation_blocks(rows)
    require(animations.keys() == wanted, 'Missing Sky Wagon movements')
    scene = SC6(read('sc/chr_air_troop_launcher.sc'))
    catalog = json.loads((ROOT/'reference/troops/catalog.json').read_bytes())['roster'][NAME]
    prices = json.loads((ROOT/'reference/troops/research-19.json').read_bytes())['roster'][NAME]
    require(len(unit) == len(catalog['levels']) == 4, 'Review Sky Wagon levels')
    levels = []
    for i, row in enumerate(unit):
        projectile = projectiles[row['Projectile']][0]
        spell = projectile['HitSpell']
        payload = inherited_levels(spells[spell])[int(projectile['HitSpellLevel']) - 1]
        require(projectile['HasBunkerTroops'] == 'TRUE' and projectile['DontTrackTarget'] == 'TRUE',
                'Review barrel targeting and cargo')
        cargo = []
        columns = [payload[key].split(';') for key in
                   ['SummonTroop', 'UnitsToSpawn', 'SpawnUpgradeLevel', 'SpawnDuration']]
        require(all(len(column) == 3 for column in columns), 'Review barrel columns')
        for name, count, level, duration in zip(*columns):
            require(0 < int(level) <= len(characters[name]), 'Invalid barrel reinforcement level')
            cargo.append(dict(name=name, count=int(count), level=int(level), spawnMs=int(duration)))
        require([a['name'] for a in cargo] == ['Minion', 'Balloon', 'Baby Dragon'], 'Review barrel payload')
        event = next(e for e in animations[row['Animation']]['rows'] if e['Name'] == 'attack')
        prefix = event['ExportName'] + '_'
        directions = [k for k in scene.exports if k.startswith(prefix)]
        require(len(directions) == int(event['DirectionCount']) and
                projectile['ExportName'] in scene.exports, 'Missing attack or projectile art')
        current = catalog['levels'][i]
        require(current['hp'] == int(row['Hitpoints']) and current['dps'] == int(row['DPS']),
                'Review Sky Wagon combat values')
        if i:
            payment = unit[i-1]
            research = prices.get(str(i + 1), current)
            require(int(row['LaboratoryLevel']) == current['laboratory'] and
                    int(payment['UpgradeCost']) == research['cost'] and
                    int(payment['UpgradeTimeH'])*3600 == research['seconds'], 'Research quote differs')
        levels.append(dict(level=i+1, hp=int(row['Hitpoints']), dps=int(row['DPS']),
                           barrels=int(row['AttackCount']), projectile=row['Projectile'],
                           travelMs=int(projectile['FixedTravelTime']), payload=cargo,
                           animation=row['Animation'], actionFrame=int(event['ActionFrame'])))
    result = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                name=title, sourceName=NAME, sources=sources,
                workshop=int(base['BarrackLevel']), townHall=int(workshop[int(base['BarrackLevel'])-1]['TownHallLevel']),
                range=int(base['AttackRange']) / 100, intervalMs=int(base['AttackSpeed']),
                statBars=base['StatBars'].split(';'), levels=levels,
                characters={NAME: characters[NAME]}, abilities={ability: ability_rows},
                projectiles={r['Projectile']: projectiles[r['Projectile']] for r in unit},
                spells={spell: spells[spell] for spell in
                        sorted({projectiles[r['Projectile']][0]['HitSpell'] for r in unit})})

    return result, scene, animations


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--art', action='store_true', help='Also export level textures and barrel flight')
    args = parser.parse_args()

    def emit(path, output):
        if args.check:
            require(path.read_bytes() == output, f'Sky Wagon differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(output)
        print(path.name, len(output), flush=True)

    with ZipFile(args.apk) as archive:
        result, scene, animations = generate(archive)
        emit(ROOT/'reference/full-client/sky-wagon-19.json', (json.dumps(result, indent=2)+'\n').encode())
        if args.art:
            graphs = {}
            for path, output in artwork(archive, scene, animations, result):
                emit(path, output)
                if path.name == 'graph.json':
                    relative = path.relative_to(ROOT / 'public')
                    graphs[relative.parts[1]] = dict(path=relative.as_posix(), sha256=digest(output))
            index = dict(version=result['version'], skywagon=graphs['troops-native'],
                         barrels=graphs['projectiles-native'])
            emit(ROOT/'reference/full-client/sky-wagon-art-19.json', (json.dumps(index, indent=2)+'\n').encode())
