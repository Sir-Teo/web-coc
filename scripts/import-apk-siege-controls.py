#!/usr/bin/env python3
"""Export the Workshop training faces and the distinct siege release controls."""
import argparse
import json
import re
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import ui_renderer, frame_layers


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    manifest = json.loads((ROOT/'reference/hud/unit-info-19.json').read_bytes())
    require(manifest['displaySha256'] == digest(display), 'Recheck unit information first')
    meta = dict(version=manifest['version'], displaySha256=digest(display), tables={},
                textures={}, assets={}, machines={})
    draw, asset = ui_renderer(archive, ui, meta, 'siege')

    def table(name):
        data = archive.read('assets/logic/'+name+'.csv')
        meta['tables'][name] = digest(data)
        return records(decoded_rows(data))

    abilities = table('special_abilities')
    for name, (row, *_) in table('characters').items():
        if row.get('ProductionBuilding') != 'Siege Workshop' or name not in manifest['pictures']:
            continue
        ability, = [abilities[key][0] for key in row['SpecialAbilities'].split(';')
                    if abilities[key][0].get('SelfDestruct') == 'TRUE']
        require(ability['ActiveAfterPlayerInput'] == 'TRUE', 'Review manual release')
        slug = re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')
        machine = meta['machines'][name] = {}
        for role, export in [('train', row['IconExportName']+'_train'),
                             ('release', ability['IconExportName'])]:
            clip = ui.exports[export]
            slots = placements(ui, clip)
            layers = [child for child in ui.clip(clip)['children']
                      if child not in {slot['id'] for slot in slots.values()}]
            require(len(layers)==1, 'Review '+export)
            if role == 'release':
                require(slots['siege_health_bar']['id'] == 9151 and slots['deploy']['id'] == 9107,
                        'Review health or deployment emblem')
                layers.append(slots['deploy']['id'])
            key = role+'-'+slug
            machine[role] = dict(asset=key, slots=slots)
            yield asset(key, draw(frame_layers(ui, key, clip, layers)),
                        dict(export=export, clip=clip, layers=layers))
    require(len(meta['machines']) == 9, 'Review Workshop roster')
    frames = len(ui.clip(9151)['frames'])
    for key, child, frame in [('track', 8738, 0), ('fill', 9150, frames-1)]:
        yield asset(key, draw(frame_layers(ui, key, 9151, [child], frame)),
                    dict(clip=9151, layer=child, frame=frame))
    yield ROOT/'reference/hud/siege-controls-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Siege control differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
