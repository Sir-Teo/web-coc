#!/usr/bin/env python3
"""Reproduce the Hero Hall cards and the upgrade changes for playable village levels."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.ui_atlas import frame_layers, ui_renderer


def quotes(archive, version):
    base = json.loads((ROOT / 'reference/full-client/combat.json').read_bytes())
    data = archive.read('assets/logic/heroes.csv')
    heroes = records(decoded_rows(data))
    result = dict(version=version, base=base['clientVersion'], heroesSha256=digest(data),
                  changes={}, laterLevels={})
    for name in base['roster']['heroes']:
        old = inherited_levels(base['heroes'][name])
        rows = inherited_levels(heroes[name])
        require(len(rows) >= len(old), 'Review removed levels for ' + name)
        changes = {}
        for i, previous in enumerate(old, 1):
            row = rows[i-1]
            diff = {k for k in previous if previous[k] != row[k]}
            require(diff <= {'UpgradeCost', 'UpgradeTimeH'}, 'Review hero combat or gate: ' + name)
            if diff and i < len(old):
                changes[i] = dict(cost=int(row['UpgradeCost']), seconds=int(row['UpgradeTimeH'])*3600)
        result['changes'][name] = changes
        # Preserve the gates and rows for the next village tier without extending
        # the playable range independently of its buildings, storage and abilities.
        result['laterLevels'][name] = [
            dict(level=i+1, townhall=int(row['RequiredTownHallLevel']),
                 hall=int(row['RequiredHeroTavernLevel']), hp=int(row['Hitpoints']),
                 dps=int(row['DPS']), cost=int(rows[i-1]['UpgradeCost']),
                 seconds=int(rows[i-1]['UpgradeTimeH'])*3600)
            for i, row in enumerate(rows[len(old):], len(old))
        ]
    return result


def generate(archive):
    version = json.loads(archive.read('assets/fingerprint.json'))['version']
    changes = quotes(archive, version)
    yield ROOT / 'reference/full-client/hero-upgrades-19.json', (json.dumps(changes, indent=2)+'\n').encode()
    _, data = attachment_source(archive, 'sc/hero_tavern.sc')
    sc = SC6(data)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    keys = ['HERO_TAVERN', 'HERO_TAVERN_LATER_TH_UNLOCKS', 'HERO_TAVERN_POP_UP_DEFENCE_TITLE',
            'HERO_TAVERN_POP_UP_DEFENCE_TEXT', 'HERO_TAVERN_POP_UP_ATTACK_BUTTON',
            'HERO_TAVERN_POP_UP_BLACKSMITH_BUTTON', 'HERO_TAVERN_POP_UP_PET_SHOP_BUTTON',
            'BUTTON_SPEEDUP', 'HERO_HALL_TAB_HEROES', 'HERO_HALL_TAB_REWARDS']
    slots = {k: placements(sc, sc.exports[k]) for k in
             ['hero_tavern', 'hero_hall_popup', 'content_heroes', 'hero_card_unlock']}
    card = slots['hero_card_unlock']['hero_card']['id']
    slots['card'] = placements(sc, card)
    slots['upgrade'] = placements(sc, 399)
    slots['working'] = placements(sc, 411)
    meta = dict(version=version, displaySha256=digest(data), textsSha256=digest(texts),
                slots=slots, labels={k: labels['TID_'+k] for k in keys}, textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'hall')
    for name, clip, layers in [
        ('wood', sc.exports['hero_tavern'], [277, 277]),
        ('card', card, [393, 394]),
        ('close', 320, [318, 319, 57]),
        ('arrow', 298, [41]),
        ('info', 348, [78]),
        ('upgrade', 399, [316]),
        ('locked', 401, [400, 116]),
        ('cancel', 410, [300, 128]),
        ('finish', 411, [316, 288]),
        ('wallet', 295, [279]),
        ('shortcut', 302, [300]),
        ('attack', 311, [47]),
        ('defence', 313, [48]),
        ('pets', 310, [46]),
        ('smith', 309, [43]),
    ]:
        yield asset(name, draw(frame_layers(sc, name, clip, layers)), [clip, *layers])
    for frame, name, plate in [(0, 'tab-current', 382), (1, 'tab', 384)]:
        layers = [plate, 98, 98]
        yield asset(name, draw(frame_layers(sc, name, 385, layers, frame)), [385, *layers])
    banner = slots['card']['hero_card_art']['id']
    heroes = {'bk': 'king', 'aq': 'queen', 'gw': 'warden', 'rc': 'champion',
              'mp': 'prince', 'dd': 'duke'}
    frames = sc.clip(banner)['labels']
    require(sorted(frames) == sorted(heroes), 'Review hero banners')
    require(sc.clip(385)['labels'] == ['active', 'inactive'], 'Review tab states')
    for i, label in enumerate(frames):
        name = heroes[label]
        layers = [108, 109+i]
        yield asset(name, draw(frame_layers(sc, name, banner, layers, i)), [banner, *layers])
    yield ROOT / 'reference/hud/hero-hall-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Hero Hall export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
