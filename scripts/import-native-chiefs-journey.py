"""Build the Home Village Chief's Journey cards and screen from the pinned English client."""
import argparse
import json
import re
from io import BytesIO

from native_art.bundle import BUNDLE, ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_frame import FrameRenderer


def build():
    tables = ['characters', 'buildings', 'traps', 'heroes', 'spells', 'pets']
    paths = ['sc/chiefs_journey.sc', 'localization/texts.csv', 'csv/chiefs_journey_features.csv',
             *[f'logic/{table}.csv' for table in tables]]
    pins = {f['path']: f['sha256'] for f in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files'] if f['path'] in paths}
    strings = {k: v for k, v, *_ in decoded_rows(source('localization/texts.csv', pins))[2:]}
    journey = FrameRenderer(paths[0], pins)
    s = journey.scene
    outputs, art = {}, {}
    prefix = 'assets/hud-native/chiefs-journey/'

    def bake(name, node, omit=(), frame=0):
        hidden = set()
        if omit:
            clip = s.clip(node)
            require(set(omit) <= set(clip['names']), f'Unknown children: {omit}')
            hidden = {child for key, child in zip(clip['names'], clip['children']) if key in omit}
        img = journey.frame(node, (940, 650), (-470, -325), omit=hidden, frame=frame)
        img = img.crop(img.getbbox())
        path = prefix + name + '.webp'
        buf = BytesIO()
        img.save(buf, 'WEBP', lossless=True, method=6)
        outputs[ROOT / 'public' / path] = buf.getvalue()
        art[name] = dict(path=path, size=list(img.size))
        return path

    bake('window', s.exports['chiefs_journey'], ['cj_image_bb'])
    for name, export in [('item', 'item'), ('feature', 'feature_item'), ('hall', 'townhall_item')]:
        bake(name, s.exports['chiefs_journey_' + export], ['locked', 'new_tag', 'category_color'])
    item = s.clip(s.exports['chiefs_journey_item'])
    parts = dict(zip(item['names'], item['children']))
    for i, label in enumerate(s.clip(parts['category_color'])['labels']):
        if label == 'boost':
            continue
        bake('category-' + label, parts['category_color'], frame=i)
    bake('lock', parts['locked'])
    hall = s.clip(s.exports['chiefs_journey_th_item'])
    bake('marker', hall['children'][hall['names'].index('current_th')])
    roster = json.loads((ROOT / 'reference/full-client/progression.json').read_text())['troopDefs']
    catalog = json.loads((ROOT / 'reference/townhall/catalog.json').read_text())
    portraits = {(p['name'], p['level']): p['path'] for p in json.loads(
        (ROOT / 'public/assets/catalog-native/catalog.json').read_text())['portraits']}
    tiers = [[] for _ in catalog['townHalls']]
    gates = catalog['gates']

    def add(th, category, title, desc, path, order):
        if not desc or not path or not 1 <= th <= len(tiers):
            return
        require(path.startswith(prefix) or (ROOT / 'public' / path).is_file(), f'Missing portrait {path}')
        tiers[th-1].append(dict(category=category, title=title, description=desc, image=path, order=order))

    def icon(kind, name):
        return 'assets/catalog-native/roster/' + kind + '-' + re.sub(r'[^a-z0-9]+', '-', name.lower()) + '.png'

    def short(row):
        return strings.get(row['InfoTID'] + '_SHORT') or strings.get(row['TID'] + '_INFO_SHORT')

    for th in range(1, len(tiers) + 1):
        add(th, 'townhall', strings['TID_BUILDING_TOWN_HALL'] + ' ' + str(th),
            strings[f'TID_TOWN_HALL_{th}_INFO_SHORT'], portraits['Town Hall', th], 0)
    for row in roster.values():
        name, facility, level = row['Name'], row.get('ProductionBuilding'), int(row.get('BarrackLevel') or 0)
        if facility not in ['Barracks', 'Dark Barracks', 'Siege Workshop'] or not 1 <= level <= len(gates[facility]):
            continue
        category = 'siege_machine' if facility == 'Siege Workshop' else 'troop'
        priority = {'Barracks': 300000, 'Dark Barracks': 300100, 'Siege Workshop': 600000}[facility]
        add(gates[facility][level-1], category, strings[row['TID']], short(row), icon('troop', name), priority + level)
    for table in ['spells', 'buildings', 'traps', 'heroes', 'pets']:
        for name, rows in records(decoded_rows(source('logic/' + table + '.csv', pins))).items():
            row = rows[0]
            if not row.get('TID') or not row.get('InfoTID') or not short(row):
                continue
            title = strings.get(row['TID'], name)
            if table in ['buildings', 'traps']:
                th = next((r['level'] for r in catalog['townHalls'] if r['counts'].get(name)), 0)
                add(th, 'building' if table == 'buildings' else 'trap', title, short(row),
                    portraits.get((name, 1)), 700000 if table == 'buildings' else 800000)
            elif table == 'heroes' and name in [
                    'Barbarian King', 'Archer Queen', 'Minion Prince', 'Grand Warden', 'Royal Champion', 'Dragon Duke']:
                add(int(row['RequiredTownHallLevel']), 'hero', title, short(row), icon('hero', name), 200000)
            elif table == 'spells':
                facility, level = row.get('ProductionBuilding'), int(row.get('SpellForgeLevel') or 0)
                if facility in ['Spell Factory', 'Mini Spell Factory', 'Dark Spell Factory'] and 0 < level <= len(gates.get(facility, [])):
                    add(gates[facility][level-1], 'spell', title, short(row), icon('spell', name), 500000+level)
            elif table == 'pets' and name in ['LASSI', 'Mighty Yak', 'Electro Owl', 'Unicorn', 'Frosty', 'Diggy',
                                               'Poison Lizard', 'Phoenix', 'Spirit Fox', 'Angry Jelly', 'Sneezy', 'Crow']:
                level = int(row.get('LaboratoryLevel') or 0)
                if 0 < level <= len(gates['Pet House']):
                    add(gates['Pet House'][level-1], 'pet', title, short(row), icon('pet', name), 400000+level)
    for rows in records(decoded_rows(source('csv/chiefs_journey_features.csv', pins))).values():
        row = rows[0]
        if row['Destination'] != '0':
            continue
        path = bake(row['Sprite'], s.exports[row['Sprite']])
        add(int(row['UnlockedTownHall'])+1, 'feature', strings[row['TID']], strings[row['InfoTID']], path,
            int(row.get('ExplicitPriority') or 900000))
    for tier in tiers:
        tier.sort(key=lambda card: card['order'])
        for card in tier:
            del card['order']
    data = dict(bundle=BUNDLE, sources=pins, title=strings['TID_CHIEFS_JOURNEY'], art=art, tiers=tiers)
    outputs[ROOT / 'reference/hud/chiefs-journey.json'] = (json.dumps(data, indent=2) + '\n').encode()
    return outputs


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    for path, content in build().items():
        if check:
            require(path.read_bytes() == content, f'Output differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
