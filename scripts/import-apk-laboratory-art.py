#!/usr/bin/env python3
"""Build independent, on-demand packs for the additional Laboratory tiers."""
import argparse
import json
import re
from io import BytesIO
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.scene_graph import graph_for, crop_textures
from native_art.sc6 import SC6, require
from native_art.source_csv import animation_blocks, decoded_rows, inherited_levels, records
from native3d.sctx3d import decode_sctx3d

SUMMONS = {
    'golemite': 'Golemite', 'bear': 'Bear', 'yetimite': 'Yetimite', 'meteormite': 'Meteormite',
    'ruinknight': 'Ruin Knight', 'electromite': 'Electromite', 'superhog': 'Super Hog',
    'superrider': 'Super Rider', 'spellbat': 'Spell Bat', 'totem': 'Totem',
}


def pack(archive, folder, kind, tier, events, save):
    states, scenes = {}, {}
    for event in events:
        state = event['Name'].lower()
        prefix = event.get('ExportName')
        if not prefix or not state or state in states:
            continue
        path = event.get('SWF') or 'sc/characters.sc'
        if path not in scenes:
            scenes[path] = SC6(attachment_source(archive, path)[1]), set()
        sc, exports = scenes[path]
        names = [prefix] if prefix in sc.exports else sorted(
            [n for n in sc.exports if re.fullmatch(re.escape(prefix)+r'_\d+', n)],
            key=lambda n: int(n.rsplit('_', 1)[1]))
        require(names, f'Missing {path}:{prefix}')
        exports.update(names)
        states[state] = dict(scene=path.split('/')[-1].removesuffix('.sc'), exports=names,
                             scale=float(event.get('Scale') or 100)/100,
                             actionFrame=int(event.get('ActionFrame') or 0), loop=event['Looping']=='TRUE')
    require('walk' in states or 'idle' in states, 'Review locomotion for ' + kind)
    result = dict(kind=kind, levels=[dict(level=tier['level'], animation=tier['animation'], states=states)],
                  scenes={})
    for path, (sc, exports) in scenes.items():
        scene_id = path.split('/')[-1].removesuffix('.sc')
        graph = graph_for(sc, sorted(exports))
        used = {idx for commands in graph['shapes'].values() for idx, _ in commands}
        pages = {}
        for idx in used:
            external = sc.textures[idx]['external']
            pages[idx] = (decode_sctx3d(attachment_source(archive, 'sc/'+external)[1])[0]
                          if external else sc.embedded_texture(idx))
        images, _, runtime = crop_textures(graph, pages, folder+'/'+scene_id)
        for name, image in images.items():
            buf = BytesIO()
            image.save(buf, 'WEBP', quality=94, method=3, exact=True)
            target = name.removesuffix('.png') + '.webp'
            next(t for t in runtime['textures'].values() if t['path']==name)['path'] = target
            save(ROOT/'public'/target, buf.getvalue())
        result['scenes'][scene_id] = runtime
    data = (json.dumps(result, separators=(',', ':'))+'\n').encode()
    save(ROOT/'public'/folder/'graph.json', data)
    return digest(data)


def generate(archive, save):
    lab = json.loads((ROOT/'reference/troops/laboratory-17.json').read_bytes())
    defs = json.loads((ROOT/'reference/full-client/progression.json').read_bytes())['troopDefs']
    names = {k: row['Name'] for k, row in defs.items() if row['Name'] in lab['roster']}
    require(set(names.values()) == lab['roster'].keys(), 'Review troop names')
    names.update(SUMMONS)
    source = archive.read('assets/logic/characters.csv')
    require(digest(source) == lab['sources']['characters'], 'Regenerate research first')
    chars = records(decoded_rows(source))
    units = {}
    for kind, name in names.items():
        require(name in lab['combat']['characters'], 'Unexpected unit ' + name)
        levels = inherited_levels(chars[name])
        animation = levels[-1]['Animation']
        units[kind] = dict(level=len(levels), animation=animation, shared=levels[-2]['Animation']==animation)
    wanted = {row['animation'] for row in units.values() if not row['shared']}
    source = archive.read('assets/csv/animations.csv')
    rows, active = [], False
    for row in decoded_rows(source):
        if not row:
            continue
        if row[0]:
            active = row[0] in wanted
        if active:
            rows.append(row)
    animations = animation_blocks(rows)
    for kind, row in units.items():
        if row['shared']:
            continue
        folder = 'assets/troops-native/'+kind+'/lab17'
        row['sha256'] = pack(archive, folder, kind, row, animations[row['animation']]['rows'], save)
        print(kind, row['level'], row['animation'], flush=True)
    result = dict(version=lab['version'], animations=digest(source), units=units)
    save(ROOT/'reference/troops/laboratory-art-17.json', (json.dumps(result, indent=2)+'\n').encode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()

    def save(path, data):
        if args.check:
            require(path.read_bytes() == data, f'Art differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)

    with ZipFile(args.apk) as archive:
        generate(archive, save)
