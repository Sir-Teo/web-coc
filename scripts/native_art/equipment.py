"""Read a post-18.400 equipment record and verify its linked data and icon."""
import argparse
import hashlib
from io import BytesIO
import json
from zipfile import ZipFile

from .apk import attachment_source
from .bundle import ROOT, digest
from .sc6 import SC6, require
from .source_csv import decoded_rows, inherited_levels, records
from .static_icon import IconTextures, static_pose


def sparse(rows, fields):
    previous = {}
    for row in rows:
        values = {k: row[k] for k in fields.split()}
        yield {k: v for k, v in values.items() if previous.get(k) != v}
        previous = values


def equipment(archive, name):
    fingerprint = json.loads(archive.read('assets/fingerprint.json'))
    hashes = {entry['file']: entry['sha'] for entry in fingerprint['files']}
    pins = {}

    def table(name):
        path = 'logic/' + name + '.csv'
        data = archive.read('assets/' + path)
        require(hashlib.sha1(data).hexdigest() == hashes[path], 'Bad fingerprint for ' + path)
        pins[path] = digest(data)
        return records(decoded_rows(data))

    items = table('character_items')
    index = list(items).index(name)
    original = json.loads((ROOT/'reference/army-codes/index.json').read_bytes())['items']
    require(index >= len(original) and all(
        old == new or (old, new) == ('Piercing Arrow', 'Giant Arrow')
        for old, new in zip(original, items)), 'Review equipment code indices')
    levels = inherited_levels(items[name])
    item = levels[0]
    ability = item['MainAbilities']
    tiers = inherited_levels(table('special_abilities')[ability])
    require(all(r['MainAbilities'] == ability and int(r['Level']) == i and
                1 <= int(r['MainAbilityLevels']) <= len(tiers) and
                r['Claimable'] == 'TRUE' and r.get('Deprecated') != 'TRUE'
                for i, r in enumerate(levels, 1)), 'Review equipment levels')
    return levels, ability, tiers, table, dict(version=fingerprint['version'], sources=pins, index=index)


def inventory_art(archive, profile, item, slug):
    pins = profile['sources']
    data = archive.read('assets/localization/texts.csv')
    pins['localization/texts.csv'] = digest(data)
    labels = {row[0]: row[1] for row in decoded_rows(data) if len(row) > 1}
    sheet = attachment_source(archive, item['IconSWF'])[1]
    pins[item['IconSWF']] = digest(sheet)
    scene = SC6(sheet)
    meta = dict(textures={})
    textures = IconTextures(archive, scene, meta)
    export = item['IconExportName']
    pose, _ = static_pose(scene, export, textures, 144)
    png = BytesIO()
    pose.save(png, format='PNG')
    path = f'assets/catalog-native/roster/equipment-{slug}.png'
    fields = dict(title=labels[item['TID']], info=labels[item['InfoTID']],
                  statBars=item['StatBars'].split(';'),
                  icon=dict(path=path, export=export, clip=scene.exports[export],
                            sha256=digest(png.getvalue())))
    return fields, png.getvalue(), meta


def run(description, generate):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require((ROOT / path).read_bytes() == data, 'Changed ' + path)
            else:
                (ROOT / path).write_bytes(data)
            print(path, len(data))
