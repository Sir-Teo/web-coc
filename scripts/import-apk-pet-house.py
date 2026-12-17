#!/usr/bin/env python3
"""Extract the Pet House display list and changes to inherited pet and ability rows from the local APK."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.ui_atlas import frame_layers, ui_renderer


def pet_changes(archive, version):
    base = json.loads((ROOT / 'reference/full-client/combat.json').read_bytes())
    out = dict(version=version, base=base['clientVersion'], sources={}, pets={}, abilities={})
    for group, file, names in [
        ('pets', 'pets', base['roster']['pets']),
        ('abilities', 'special_abilities',
         ['DiggyStunOnSurface', 'AngryJellyAbility', 'AngryJellyGivenMaster']),
    ]:
        data = archive.read(f'assets/logic/{file}.csv')
        out['sources'][file] = digest(data)
        source = records(decoded_rows(data))
        for name in names:
            declared = base[group][name]
            rows = source[name]
            require(len(rows) >= len(declared), 'Review level removal: ' + name)
            current, changes = {}, []
            for index, row in enumerate(inherited_levels(rows)):
                if index < len(declared):
                    current.update(declared[index])
                # Compare after applying the base change for this level. An earlier
                # override persists until either table changes that field again.
                fields = current.keys() | (rows[index].keys() if index >= len(declared) else set())
                change = {k: row[k] for k in sorted(fields) if current.get(k) != row[k]}
                if index < len(declared):
                    require(change.keys() <= {'UpgradeTimeH', 'UpgradeCost'},
                            'Review combat compatibility: ' + name)
                changes.append(change)
                current.update(change)
            if any(changes):
                out[group][name] = changes
    return out


def generate(archive):
    _, ui = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(ui)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    version = json.loads(archive.read('assets/fingerprint.json'))['version']
    changes = pet_changes(archive, version)
    yield ROOT / 'reference/full-client/pets-19.json', (json.dumps(changes, indent=2)+'\n').encode()
    exports = ['pet_shop_02', 'pet_block_02', 'pet_block_locked', 'pet_hero_assign_window_03']
    slots = {k: placements(sc, sc.exports[k]) for k in exports}
    slots['idle'] = placements(sc, slots['pet_shop_02']['box1']['id'])
    slots['working'] = placements(sc, slots['pet_shop_02']['box2']['id'])
    slots['assignment'] = placements(sc, slots['pet_hero_assign_window_03']['h1']['id'])
    slots['finish'] = placements(sc, slots['working']['finish_box']['id'])
    slots['speedup'] = placements(sc, slots['working']['boost_box']['id'])
    labels = {k: labels['TID_' + k] for k in ['PET_SHOP', 'PET_DESCRIPTION', 'TROOP_UPGRADE_TIME',
                                             'LABORATORY_UPGRADING', 'PET_SHOP_UPGRADING',
                                             'UPGRADE_FINISH_NOW', 'BOOST_PETS']}
    meta = dict(version=version, displaySha256=digest(ui), textsSha256=digest(texts),
                slots=slots, labels=labels, textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'pets')
    for name, clip_id, layers in [
        ('frame', sc.exports['pet_shop_02'], [12292, 15525, 7540, 17811, 4377, 17812]),
        ('banner', slots['pet_shop_02']['box1']['id'],
         [15443, 15444, 15443, 15444, 15445, 15446, 15447, 15448, 15447, 10418, 10418,
          10419, 10419, 10419, 10419, 15449, 15450, 15450]),
        ('paw', 17829, [17828]),
        ('card', sc.exports['pet_block_02'], [18242, 15858]),
        ('locked', sc.exports['pet_block_locked'], [18238, 15858]),
        ('price', slots['pet_block_02']['pet_upgrade_price']['id'], [17852]),
        ('choice', slots['pet_hero_assign_window_03']['h1']['id'], [15544]),
        ('companion', slots['assignment']['pet_icon']['id'], [15545, 15546]),
        ('clear', slots['pet_hero_assign_window_03']['clear_hero']['id'], [17838, 15548]),
        ('level', 17862, [562]),
        ('hero', slots['pet_block_02']['hero']['id'], [15545, 15860]),
        ('finish', slots['finish']['finish_button']['id'], [15264, 17818]),
        ('speedup', slots['speedup']['boost_button_01']['id'], [17816]),
        ('controls', slots['working']['finish_box']['id'], [7540]),
        ('info', slots['pet_block_02']['info']['id'], [8546]),
    ]:
        draws = frame_layers(sc, name, clip_id, layers)
        img = draw(draws)
        yield asset(name, img, layers)
    yield ROOT / 'reference/hud/pet-house-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Pet House export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
