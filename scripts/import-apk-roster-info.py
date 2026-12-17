#!/usr/bin/env python3
"""Extract profile descriptions, default hero skins and pet detail portraits."""
import argparse
import json
import re
from io import BytesIO
from zipfile import ZipFile

from native3d.sctx3d import decode_sctx3d
from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import portrait


def generate(archive):
    version = json.loads(archive.read('assets/fingerprint.json'))['version']
    meta = dict(version=version, sources={}, pictures={})
    entries = {}

    def table(path):
        data = archive.read('assets/' + path + '.csv')
        meta['sources'][path] = digest(data)
        return decoded_rows(data)

    labels = {r[0]: r[1] for r in table('localization/texts')[2:] if len(r) > 1}
    skins = records(table('logic/skins'))
    roster = json.loads((ROOT/'reference/full-client/combat.json').read_bytes())['roster']
    for group, expected in [('heroes', 6), ('pets', 12)]:
        rows = records(table('logic/' + group))
        names = [n for n in roster[group] if n != 'Phoenix Egg']
        require(len(names) == expected, 'Check playable ' + group)
        for name in names:
            row = rows[name][0]
            if group == 'heroes':
                # The Duke's BigPicture is a Battle Copter placeholder. Resolve
                # every hero from the matching default skin, including the Duke.
                export = row['DefaultSkin']
                skin = skins[export][0]
                require(skin['Character'] == name and skin['IsDefaultSkin'] == 'TRUE',
                        'Check default skin for ' + name)
                source = 'assets/' + skin['Icon']
                data = archive.read(source)
                image, _ = decode_sctx3d(data)
            else:
                source, export = row['BigPictureSWF'], row['BigPicture']
                _, data = attachment_source(archive, source)
                scene = SC6(data)
                image = portrait(scene, scene.exports[export])
            slug = re.sub('[^a-z0-9]+', '-', name.lower())
            path = 'assets/hud-native/v19/roster/' + slug + '.webp'
            buf = BytesIO()
            image.save(buf, 'WEBP', quality=92, method=4)
            output = buf.getvalue()
            meta['pictures'][name] = dict(source=source, export=export, sourceSha256=digest(data),
                                          path=path, size=image.size, sha256=digest(output))
            entries[name] = dict(description=labels[row['InfoTID']], path=path)
            yield ROOT/'public'/path, output
    for name, value in [('roster-info-19', entries), ('roster-sources-19', meta)]:
        yield ROOT/'reference/hud'/(name + '.json'), (json.dumps(value, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Roster picture differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
