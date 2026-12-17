#!/usr/bin/env python3
"""Export the Home Village additions supported at Town Hall 19, one family per pack."""
import argparse
from io import BytesIO
import json
from zipfile import ZipFile

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.scene_graph import crop_textures, graph_for
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.static_icon import IconTextures, static_pose
from native_art.ui_atlas import Atlas

LEVELS = {
    'townhall': ('Town Hall', 19),
    'guardianshrine': ('Guardian Building', 1),
    'goldstorage': ('Gold Storage', 20),
    'elixirstorage': ('Elixir Storage', 20),
    'darkstorage': ('Dark Elixir Storage', 14),
    'wall': ('Wall', 20),
    'airdefense': ('Air Defense', 17),
    'airbomb': ('Air Bomb', 14),
    'springtrap': ('Spring Trap', 14),
    'skeletontrap': ('Skeleton Trap', 6),
}


class Sheet(Atlas):
    """Decode only the sampled rectangles, including the bilinear gutter."""
    @property
    def size(self):
        return self.shape[1], self.shape[0]

    def crop(self, rect):
        l, t, r, b = rect
        y, x = np.indices((b-t, r-l))
        return Image.fromarray(np.rint(self[y+t, x+l]*255).astype('uint8'))


def png(image):
    buf = BytesIO()
    image.save(buf, format='PNG')
    return buf.getvalue()


def generate(archive):
    pins = {}

    def source(path):
        data = (attachment_source(archive, path)[1] if path.startswith('sc/')
                else archive.read('assets/' + path))
        pins[path] = digest(data)
        return data

    scenes = {key: SC6(source('sc/'+key+'.sc')) for key in ('buildings', 'building_bases')}
    buildings = records(decoded_rows(source('logic/buildings.csv')))
    traps = records(decoded_rows(source('logic/traps.csv')))
    projectiles = records(decoded_rows(source('logic/projectiles.csv')))
    halls = records(decoded_rows(source('logic/townhall_levels.csv')))
    labels = {r[0]: r[1] for r in decoded_rows(source('localization/texts.csv'))[2:] if len(r)>1}
    require(buildings['Town Hall'][17]['HousesGuardians'] == 'TRUE'
            and buildings['Town Hall'][18]['HousesGuardians'] == 'FALSE'
            and buildings['Guardian Building'][0]['HousesGuardians'] == 'TRUE',
            'Review Guardian housing')
    tier = halls['19'][0]
    result = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                  sources=pins, levels={}, treasury={
                      k: int(tier['TreasuryWar'+r]) for k, r in
                      [('gold','Gold'), ('elixir','Elixir'), ('dark','DarkElixir')]})
    def pack(key, names, root):
        scene = scenes[key]
        graph = graph_for(scene, names)
        pages = sorted({t for group in graph['shapes'].values() for t, _ in group})
        decoded = {t: Sheet(source('sc/'+scene.textures[t]['external'])) for t in pages}
        outputs, _, cropped = crop_textures(graph, decoded, root+'/'+key)
        for path, image in outputs.items():
            yield 'public/'+path, png(image)
        return cropped

    result['combat'] = dict(buildings={}, traps={})
    result['projectiles'] = {}
    for kind, (name, level) in LEVELS.items():
        trap = name in traps
        row = inherited_levels((traps if trap else buildings)[name])[level-1]
        require(int(row['Level' if trap else 'BuildingLevel']) == level and row['SWF'] == 'sc/buildings.sc',
                'Review ' + name)
        root = 'assets/home-19/' + kind
        refs, packs = {}, {}
        fields = ['ExportNameBase', 'ExportName', 'ExportNameDamaged']
        if trap:
            fields = ['ExportName', 'ExportNameTriggered', 'ExportNameBroken']
            if kind == 'skeletontrap':
                fields += [field+'Air' for field in fields]
        if kind == 'wall':
            for corner in ('', '_corner'):
                for direction in ('', '_1', '_2', '_3'):
                    suffix = corner+direction
                    if suffix:
                        row['ExportName'+suffix] = row['ExportName']+suffix
                        fields.append('ExportName'+suffix)
        for field in fields:
            if field not in row:
                require(kind == 'wall' and field == 'ExportNameBase', 'Missing ' + field)
                continue
            export = row[field]
            sheet = next(key for key, scene in scenes.items() if export in scene.exports)
            refs[field] = dict(scene=sheet, export=export)
        for key, scene in scenes.items():
            names = [ref['export'] for ref in refs.values() if ref['scene'] == key]
            if not names:
                continue
            packs[key] = yield from pack(key, names, root)
        data = dict(levels=[dict(level=level, refs=refs)], scenes=packs)
        yield 'public/'+root+'/scene.json', json.dumps(data, separators=(',', ':')).encode()
        main = scenes['buildings']
        textures = IconTextures(archive, main, dict(textures={}))
        pose, _ = static_pose(main, row['ExportName'], textures, 256, omit_glows=True)
        yield 'public/'+root+'/portrait.png', png(pose)
        if kind == 'skeletontrap':
            air, _ = static_pose(main, row['ExportNameAir'], textures, 256, omit_glows=True)
            yield 'public/'+root+'/air.png', png(air)
        if trap or kind in ('wall', 'airdefense'):
            result['combat']['traps' if trap else 'buildings'][name] = {
                k: v for k, v in row.items() if k not in ('Name', 'TID', 'SWF') and not k.startswith('Export')}
        if kind in ('airdefense', 'airbomb'):
            shot = row['Projectile']
            projectile, = projectiles[shot]
            require(projectile['SWF'] == 'sc/buildings.sc' and projectile['DirectionCount'] == '0',
                    'Review projectile ' + shot)
            names = [projectile['ExportName']]
            if 'ShadowExportName' in projectile:
                require(projectile['ShadowSWF'] == projectile['SWF'], 'Review shadow scene')
                names.append(projectile['ShadowExportName'])
            graph = yield from pack('buildings', names, root+'/flight')
            flight = dict(kind=kind, projectiles={shot: dict(projectile, exports=names[:1])},
                          effects={}, emitters={}, scenes=dict(buildings=graph))
            path = root+'/flight/graph.json'
            yield 'public/'+path, json.dumps(flight, separators=(',', ':')).encode()
            result['projectiles'][shot] = path
        stats = dict(name=name, level=level, townhall=int(row['TownHallLevel']),
                     hp=1 if trap else int(row['Hitpoints']), size=int(row['Width']), export=row['ExportName'],
                     storedGold=int(row.get('MaxStoredGold', 0)),
                     storedElixir=int(row.get('MaxStoredElixir', 0)),
                     storedDark=int(row.get('MaxStoredDarkElixir', 0)))
        if kind == 'wall':
            stats['upgradeLimit'] = int(row['AmountCanBeUpgraded'])
        if kind == 'guardianshrine':
            stats.update(title=labels[row['TID']], description=labels[row['InfoTID']])
        result['levels'][kind] = stats
    yield 'reference/full-client/home-19.json', (json.dumps(result, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require((ROOT/path).read_bytes() == data, 'Changed ' + path)
            else:
                (ROOT/path).parent.mkdir(parents=True, exist_ok=True)
                (ROOT/path).write_bytes(data)
            print(path, len(data))
