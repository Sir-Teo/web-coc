#!/usr/bin/env python3
"""Render registered Home Village building/trap portraits from the supplied APK."""
import argparse
import hashlib
import json
import re
from functools import lru_cache
import numpy as np
from PIL import Image
from zipfile import ZipFile
from native_art.bundle import ROOT, digest
from native_art.village_source import VillageSource
from native_art.sc6 import SC6, decode_sctx, require
from native_art.source_csv import records, decoded_rows, inherited_levels
from native_art.scene_graph import graph_for
from native_art.static_scene import FrameZeroScene
from native_art.multiply_scene import nodes, compose

ARCHIVE = ROOT/'art/source/native-client-18.400.21'
PREFIX = 'assets/catalog-native'
PINS = {}


def read(path):
    target = ARCHIVE/'files'/path
    if not target.exists(): target = ROOT/'output/native-campaign-source'/path
    data = target.read_bytes()
    require(hashlib.sha1(data).hexdigest() == MEMBERS[path], f'Source mismatch: {path}')
    PINS[path] = digest(data)
    return data


@lru_cache(maxsize=8)
def scene(path): return SC6(read(path), max_decompressed_bytes=512 * 1024 * 1024)


@lru_cache(maxsize=12)
def texture(path): return np.array(decode_sctx(read(path)), dtype=float)/255


@lru_cache(maxsize=8)
def embedded_texture(path,index): return np.array(scene(path).embedded_texture(index),dtype=float)/255


def source_texture(path,index):
    if scene(path).textures[index]['external'] is None:return embedded_texture(path,index)
    return texture(path.removesuffix('.sc')+f'_{index}.sctx')


def coordinates(poses):
    points=[]
    for pose in poses:
        if 'group' in pose: points.extend(coordinates(pose['group']))
        else:
            v=np.array(pose['vertices']).reshape(-1,4)
            m=np.array(pose['matrix']).reshape(2,3)
            points.extend(np.column_stack([v[:,:2],np.ones(len(v))]) @ m.T)
    return points


def render(components, *, frame_zero=False, source=None):
    get_scene = source.scene if source else scene
    get_texture = source.texture if source else source_texture
    graphs=[(path, name, graph_for(FrameZeroScene(get_scene(path)) if frame_zero else get_scene(path),[name]))
            for path,name in components]
    def qualify(poses,path):
        for pose in poses:
            if 'group' in pose: qualify(pose['group'],path)
            else: pose['texture']=f'{path}:{pose["texture"]}'
        return poses
    def sample(root):
        return [p for path,name,graph in graphs for p in qualify(nodes(graph,graph['exports'][name],0,root),path)]
    xy=np.array(coordinates(sample(np.eye(3))))
    require(len(xy)>0,'Empty source portrait')
    low, high=np.floor(xy.min(0)).astype(int)-2,np.ceil(xy.max(0)).astype(int)+2
    w,h=(high-low).tolist()
    require(0 < max(w,h) <= 2048,'Unexpected source bounds')
    root=np.array([[1,0,-low[0]],[0,1,-low[1]],[0,0,1]])
    textures={f'{path}:{t}':get_texture(path,t)
              for path,_,graph in graphs for commands in graph['shapes'].values() for t,_ in commands}
    rgba=compose(sample(root),textures,max(w,h))[:h,:w]
    a=rgba[:,:,3:4]
    rgb=np.divide(rgba[:,:,:3],a,out=np.zeros_like(rgba[:,:,:3]),where=a>0)
    pixels=np.round(np.clip(np.concatenate([rgb,a],axis=2),0,1)*255).astype(np.uint8)
    image=Image.fromarray(pixels)
    return image,dict(width=w,height=h,bounds=[int(x) for x in [*low,*high]],originX=float(-low[0]/w),originY=float(-low[1]/h),rgbaSha256=digest(pixels.tobytes()))


def portrait_file(path, image, check):
    target = ROOT / 'public' / path
    if target.exists():
        with Image.open(target) as old:
            if old.mode == image.mode and old.size == image.size and old.tobytes() == image.tobytes():
                return
    require(not check, f'Portrait pixels differ: {target}')
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, optimize=True)


def mode_portraits(source, catalog, check):
    """Use the same registration and pixel hashes for every consumer of a catalog image."""
    records_by_kind = {'dark-elixir-drill': 'dark-drill', 'inferno-tower': 'inferno',
                       'multi-gear-tower': 'multi-gear'}
    for kind, folder in records_by_kind.items():
        portraits = []
        for entry in catalog['portraits']:
            if entry['kind'] != kind:
                continue
            level = entry['level']
            normal = {k: entry[k] for k in ('path', 'width', 'height', 'bounds', 'originX', 'originY', 'rgbaSha256')}
            if folder == 'dark-drill':
                portraits.append(dict(level=level, **normal))
                continue
            base, body = entry['components']
            alternate = entry['artReferences']['AlternateExportName']
            image, meta = render([(base['source'], base['export']), (body['source'], alternate)], source=source)
            if folder == 'inferno':
                path = f'assets/inferno-native/portrait/{level}-multi.png'
                portraits.extend([dict(level=level, mode='single', **normal),
                                  dict(level=level, mode='multi', path=path, **meta)])
            else:
                # Both firing modes must keep the same ground anchor when toggled.
                path = f'assets/multi-gear-native/preview-{level}-fast.png'
                n, f = normal['bounds'], meta['bounds']
                require(f[0] >= n[0] and f[1] >= n[1] and f[2] <= n[2] and f[3] <= n[3],
                        'Fast Attack geometry exceeds the normal canvas')
                offset = [f[0] - n[0], f[1] - n[1]]
                padded = Image.new('RGBA', (normal['width'], normal['height']))
                padded.paste(image, tuple(offset))
                image = padded
                fast = {**normal, 'path': path, 'rgbaSha256': digest(image.tobytes()),
                        'originalBounds': f, 'originalRgbaSha256': meta['rgbaSha256'], 'offset': offset}
                names = dict(scene=body['source'], base=base['export'], long=body['export'], fast=alternate)
                portraits.append(dict(level=level, source=names, long=normal, fast=fast))
            portrait_file(path, image, check)
        document = dict(clientVersion=source.version, sourceSha256=digest((ROOT/'reference/full-client/catalog.json').read_bytes()),
                        nativePlaybackVerified=False, portraits=portraits)
        target = ROOT / 'reference' / folder / 'portraits.json'
        data = json.dumps(document, indent=2) + '\n'
        if check:
            require(target.read_text() == data, 'Portrait registration differs: ' + folder)
        else:
            target.write_text(data)



# Only these buildings use the shared world portrait renderer. Other families
# have their own registration or mode-specific sprite sheets.
WORLD = '''townhall goldmine collector goldstorage elixirstorage darkdrill barracks
    builder laboratory spellfactory herohall blacksmith archertower airdefense
    darkbarracks darkspellfactory workshop pethouse multiarchertower ricochetcannon
    firespitter revengetower superwizardtower bomb springtrap airbomb giantbomb gigabomb wall camp clancastle darkstorage'''.split()


def portrait_components(source, row):
    # Prefer the declared scene even when the shared library also has this base.
    paths = dict.fromkeys([row.get('SWF', 'sc/buildings.sc'), 'sc/building_bases.sc', 'sc/buildings2.sc'])
    components = []
    for field in ('ExportNameBase', 'ExportName'):
        export = row.get(field)
        if export:
            matches = [p for p in paths if export in source.scene(p).exports]
            require(matches, f'Missing original export: {export}')
            components.append((matches[0], export))
    return components


def world_portraits(source, results, building, traps, check):
    # Keep only the local crop origin in the web bundle. Texture dimensions
    # give the other two edges and the runtime already knows the footprint.
    index = {}
    progression = json.loads((ROOT/'reference/full-client/progression.json').read_bytes())
    for kind in WORLD:
        name = progression['buildings'][kind]['name']
        rows = [r for r in results if r['name'] == name]
        if kind == 'builder':
            rows = rows[:4]  # Armed huts have a dedicated renderer.
        require(rows and [r['level'] for r in rows] == list(range(1, len(rows)+1)), name)
        slug = rows[0]['kind']
        origins = [r['bounds'][:2] for r in rows]
        if name in source.additions and kind != 'builder':
            # The standalone expansion icons are square body-only crops.
            # Rebuild the world pose including its inherited base.
            row = list(inherited_levels((building if name in building else traps)[name]))[-1]
            components = portrait_components(source, row)
            image, registration = render(components, source=source)
            origins.append(registration['bounds'][:2])
            require(len(origins) == source.additions[name], 'Review newest level ' + name)
            portrait_file(f'{PREFIX}/{slug}/level-{len(origins)}.png', image, check)
        index[kind] = dict(slug=slug, origins=origins)
    data = json.dumps(index, separators=(',', ':'))+'\n'
    target = ROOT/'reference/full-client/world-portraits.json'
    if check:
        require(target.read_text() == data, 'World portrait registration differs')
    else:
        target.write_text(data)
    print(sum(len(v['origins']) for v in index.values()), 'registered world portraits')


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('apk')
    p.add_argument('--check',action='store_true')
    args=p.parse_args()
    with ZipFile(args.apk) as archive:
        generate(VillageSource(archive), args.check)


def generate(source, check):
    building=records(decoded_rows(source.read('logic/buildings.csv')))
    traps=records(decoded_rows(source.read('logic/traps.csv')))
    home_names=list(building)[:list(building).index('Communications mast')]
    trap_names=['Bomb','Spring Trap','Air Bomb','Giant Bomb','Seeking Air Mine','Skeleton Trap','Tornado Trap','Giga Bomb']
    results, errors, reused=[],[],{}
    for category,table,names in [('building',building,home_names),('trap',traps,trap_names)]:
        for name in names:
            slug=re.sub('[^a-z0-9]+','-',name.lower()).strip('-')
            for row in inherited_levels(source.levels(name, table[name])):
                level=int(row.get('BuildingLevel',row.get('Level','1')))
                th=level if name=='Town Hall' else int(row.get('TownHallLevel','1'))
                path=row.get('SWF','sc/buildings.sc')
                exports=[row[k] for k in ['ExportNameBase','ExportName'] if row.get(k)]
                record=dict(id=f'{slug}-{level}',name=name,kind=slug,category=category,level=level,townHall=th,
                            source=path,exports=exports,artReferences={k:v for k,v in row.items() if 'Export' in k or k.endswith('SWF')},
                            path=f'{PREFIX}/{slug}/level-{level}.png',frame=0)
                try:
                    components = portrait_components(source, row)
                    record['components']=[dict(source=p,export=n) for p,n in components]
                    key=tuple(components)
                    if key not in reused:
                        image,registration=render(components,source=source)
                        reused[key]=(image,registration)
                    image,registration=reused[key]
                    record.update(registration)
                    portrait_file(record['path'], image, check)
                    results.append(record)
                except Exception as exc:
                    record['error']=str(exc);errors.append(record)
                    print(f'ERROR {record["id"]}: {exc}',flush=True)
            print(f'{name}: {len(results)} portraits, {len(errors)} unresolved',flush=True)
    catalog=dict(clientVersion=source.version,sources=dict(sorted(source.pins.items())),
                 description='Home Village buildings and permanent traps through TH18. Base + body source exports at frame zero; static portraits, not complete weapon/state playback.',
                 nativePlaybackVerified=False,portraits=results,errors=errors)
    require(len(results) == 552 and not errors, 'Incomplete building catalog')
    for path in ['reference/full-client/catalog.json',f'public/{PREFIX}/catalog.json']:
        target=ROOT/path; data=json.dumps(catalog,indent=2)+'\n'
        if check:require(target.read_text()==data,'Catalog differs')
        else:target.parent.mkdir(parents=True,exist_ok=True);target.write_text(data)
    mode_portraits(source, catalog, check)
    world_portraits(source, results, building, traps, check)
    print(f'{len(results)} portraits; {len(reused)} distinct source compositions; {len(errors)} unresolved',flush=True)
    require(not errors,'Some source previews could not be reconstructed; see catalog errors')

if __name__=='__main__': main()
