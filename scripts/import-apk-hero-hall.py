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


def progression(archive, version):
    combat = (ROOT / 'reference/full-client/combat.json').read_bytes()
    base = json.loads(combat)
    data = archive.read('assets/logic/heroes.csv')
    abilities = archive.read('assets/logic/special_abilities.csv')
    heroes = records(decoded_rows(data))
    effects = records(decoded_rows(abilities))
    result = dict(version=version, base=base['clientVersion'], combatSha256=digest(combat),
                  heroesSha256=digest(data), abilitiesSha256=digest(abilities),
                  heroes={}, abilities={})
    for name in base['roster']['heroes']:
        original = base['heroes'][name]
        rows = inherited_levels(heroes[name])
        require(len(rows) == len(original) + 5, 'Review hero levels for ' + name)
        # Apply each archived declaration before emitting the fields still needed
        # to reconstruct the APK row. An omitted value inherits the last change.
        keys = sorted(inherited_levels(original)[-1])
        changes = result['heroes'][name] = []
        current = {}
        for i, row in enumerate(rows):
            require(int(row['VisualLevel']) == i+1, 'Review level order for ' + name)
            if i < len(original):
                current.update(original[i])
            else:
                require(row['RequiredTownHallLevel'] == '19' and
                        row['RequiredHeroTavernLevel'] == '13', 'Review hero gate for ' + name)
            delta = {k: row[k] for k in keys if row.get(k) != current.get(k)}
            if i < len(original):
                require(delta.keys() <= {'UpgradeCost', 'UpgradeTimeH'},
                        'Review archived combat or gate for ' + name)
            changes.append(delta)
            current.update(delta)

        # Dragon Duke has a separate passive in slot one. Keep both references.
        slots = [s.strip() for s in rows[-1]['SpecialAbilities'].split(';') if s.strip()]
        tiers = [int(s) for s in rows[-1]['SpecialAbilitiesLevel'].split(';') if s.strip()]
        require(len(slots) == len(tiers), 'Review hero abilities for ' + name)
        for key, tier in zip(slots, tiers):
            old = inherited_levels(base['abilities'][key])
            if tier <= len(old):
                continue
            new = inherited_levels(effects[key])
            require(tier == len(old)+1 == len(new) and 'HealOnActivation' in new[-1] and
                    all(r['HealOnActivation'] == new[i]['HealOnActivation']
                        for i, r in enumerate(old)), 'Review healing for ' + key)
            result['abilities'][key] = {k: new[-1][k] for k in ('Level', 'HealOnActivation')}
    require(len(result['abilities']) == 6, 'Review hero recovery tiers')
    return result


def generate(archive):
    version = json.loads(archive.read('assets/fingerprint.json'))['version']
    changes = progression(archive, version)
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
    badge = placements(sc, slots['card']['hero_level']['id'])['lvlbadge']['id']
    attack = slots['card']['attacking_button']['id']
    swap = sc.exports['hero_swap']
    slots['swap'] = placements(sc, swap)
    slots['candidate'] = placements(sc, sc.exports['hero_container_small'])
    for name, clip, state, layers in [
        ('attacking', attack, 'attacking', [417, 132]),
        ('level', badge, 'hero', [13]),
        ('max', badge, 'hero_max', [11, 253]),
        ('boost', badge, 'hero_boost', [13, 255]),
        ('cap', slots['card']['button_states']['id'], 'max_level_no_heart', [402]),
        ('stat-arrow', sc.exports['stat_arrow'], '', [138]),
        ('swap', swap, '4_hero', [427]),
        ('pointer', swap, '4_hero', [428]),
        ('busy', sc.exports['hero_container_small'], '', [308]),
    ]:
        frame = sc.clip(clip)['labels'].index(state)
        image = draw(frame_layers(sc, name, clip, layers, frame))
        yield asset(name, image, dict(clip=clip, frame=frame, label=state, layers=layers))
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
