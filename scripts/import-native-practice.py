#!/usr/bin/env python3
"""Import Practice Mode's levels from the client's logic/npcs.csv.

The original's Practice Mode is a set of single-player villages, Town Halls 4 to 13. Each one
comes with its own army, so the player trains nothing. The levels are the `TUTORIAL` rows named
`CHALLENGE_TH<level>_<army>`. A level's army is listed across the record's continuation rows:

- `FixedArmyUnitType`, `FixedArmyUnitLevel` and `FixedArmyUnitCountOrStage` give each unit;
- `FixedArmyUnitAlliance` marks the Clan Castle's units;
- `FixedArmyUnitPet`, `FixedArmyGear1` and `FixedArmyGear2` (with their levels) equip a hero.
  No level sets them in this client, so a hero brings its default items at level 1.

`TutorialUnlockTHLevel` is the Town Hall that opens the level. The villages themselves are
imported with the campaign (scripts/import-native-campaign.py), which this catalog points to
by stage.

The first attempt's step-by-step tutorial is the record's `DeploySteps` column, in order: names
of csv/deploy_steps.csv rows. A step says what to deploy (`DeployType`, `DeployCount`), where
(`PosX`, `PosY` on the level's own grid, `Radius` in hundredths of a tile), whether the battle
waits for it (`PauseGame`, or runs slowed by `SlowdownPercentage`) and what it forces
(`ForceType`, `ForceLocation`, `ForceExactLocation`). Other steps wait (`Duration` in ms, or
`WaitUntilDestroyed`), point out a building (`ShowObject`) or ask for a hero's ability
(`UseAbility`). A building is named by its instance id (`ObjectGID`), which the level file
gives each building: this importer resolves it to the building's data and tile. Level files are
read as the campaign importer pinned them (reference/campaign/provenance.json), including all
19 lessons. The same files place each defending hero on a hero flag
(`heroFlags`: the hero's GlobalID, 28000000 plus its heroes.csv row, and the flag's tile).

Every source is downloaded from the pinned bundle into output/native-campaign-source and must
match its SHA-256 in reference/full-client/manifest.json.

  python3 scripts/import-native-practice.py           # write the catalog
  python3 scripts/import-native-practice.py --check   # verify it reproduces
"""
import argparse
import hashlib
import importlib.util
import json
import re
import subprocess
import sys
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
TARGET = ROOT / 'reference/practice/catalog.json'
CAMPAIGN = ROOT / 'reference/campaign/catalog.json'
PROVENANCE = ROOT / 'reference/campaign/provenance.json'
LEVEL = re.compile(r'CHALLENGE_TH(\d+)_[A-Z0-9]+$')
TEXTS = dict(title='TID_TRAINING_LEVELS', info='TID_TRAINING_LEVELS_DESCRIPTION',
             unlocks='TID_PRACTICE_MODE_UNLOCKS_LATER',
             repeatQuestion='TID_NPC_CHALLENGE_PROGRESS_WARNING_TEXT')


def decorations():
    """scripts/import-native-decorations.py: its pinned reader."""
    spec = importlib.util.spec_from_file_location('decorations',
                                                  ROOT / 'scripts/import-native-decorations.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def level_file(source, path):
    """A level file, checked against the campaign's pins."""
    pins = json.loads(PROVENANCE.read_text())['sources']
    source.require(path in pins, f'{path} is not pinned by the campaign import')
    target = source.CACHE / path
    if not target.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '--fail', '--silent', '--show-error', '--retry', '2',
                        source.BASE + path, '-o', str(target)], check=True)
    data = target.read_bytes()
    source.require(hashlib.sha256(data).hexdigest() == pins[path], f'Checksum differs: {path}')
    source.USED[path] = pins[path]
    level, _ = json.JSONDecoder().raw_decode(data.decode('utf-8'))
    return level


def level_objects(level):
    """A level's buildings and traps by the instance id its file gives each one."""
    return {entity['id']: dict(data=entity['data'], x=entity['x'], y=entity['y'])
            for key in ('buildings', 'traps') for entity in level.get(key, [])}


# Both level files already lack the building required by this wait. Keep the
# original id for review, and refuse any additional unresolved wait.
ABSENT_WAITS = {
    ('CHALLENGE_TH10_MINER', 'TH10_Miner_Wait_For_Rage'): 500000234,
    ('CHALLENGE_TH13_HYBRID', 'TH13_Hybrid_Wait_For_Queen'): 500000108,
}


def step(row, texts, objects, source, lesson):
    """One tutorial step, in the client's terms; absent fields are false or zero."""
    result = dict(name=row['Name'])
    if row.get('TID'):
        result['text'] = source.text(texts, row['TID'])
    if row.get('DeployType'):
        result['unit'] = row['DeployType']
        if row.get('DeployCount'):
            result['count'] = int(row['DeployCount'])
    if row.get('PosX'):
        result['at'] = [int(row['PosX']), int(row['PosY'])]
        result['radius'] = int(row['Radius']) / 100
    for key, flag in (('pause', 'PauseGame'), ('forceType', 'ForceType'),
                      ('forceLocation', 'ForceLocation'), ('exact', 'ForceExactLocation'),
                      ('ability', 'UseAbility')):
        if row.get(flag) == 'TRUE':
            result[key] = True
    if row.get('SlowdownPercentage'):
        result['slowdown'] = int(row['SlowdownPercentage'])
    if row.get('Duration'):
        result['duration'] = int(row['Duration'])
    if row.get('ObjectGID'):
        target = objects.get(int(row['ObjectGID']))
        waits = row.get('WaitUntilDestroyed') == 'TRUE'
        # One step points at an id its level file no longer has (TH11_Lavaloon_Info_Queen);
        # pointing out is only a highlight, so it keeps its text and time without one.
        if waits and not target:
            gid = int(row['ObjectGID'])
            source.require(ABSENT_WAITS.get((lesson, row['Name'])) == gid,
                           f'{lesson}: {row["Name"]}: no object {gid}')
            result['absentWaitId'] = gid
        if target:
            result['waitFor' if waits else 'show'] = target
    return result


def check_apk(path, catalog, pinned_npcs, require):
    """Compare gameplay rows, wait rules and English prompts without unpacking art."""
    from native_art.source_csv import decoded_rows, records

    with ZipFile(path) as archive:
        npcs = records(decoded_rows(archive.read('assets/logic/npcs.csv')))
        apk_heroes = records(decoded_rows(archive.read('assets/logic/heroes.csv')))
        flag, = records(decoded_rows(archive.read('assets/logic/hero_flags.csv')))['EmptyHeroFlag']
        require(flag['Width'] == flag['Height'] == '2', 'Review lesson banner footprints')
        guide = archive.read('assets/csv/deploy_steps.csv')
        require(hashlib.sha256(guide).hexdigest() == catalog['sources']['csv/deploy_steps.csv'],
                'APK deployment rules differ')
        steps = records(decoded_rows(guide))
        texts = {r[0]: r[1] for r in decoded_rows(archive.read('assets/localization/texts.csv'))[2:]
                 if len(r) > 1}

    def normalized(rows):
        # The new CSV writes explicit FALSE on non-Castle units in the Hybrid lesson.
        return [{k: v for k, v in row.items() if (k, v) != ('FixedArmyUnitAlliance', 'FALSE')}
                for row in rows]

    lessons = {name for name, rows in npcs.items()
               if LEVEL.fullmatch(name) and rows[0].get('Type') == 'TUTORIAL'}
    require(lessons == {level['id'] for level in catalog['levels']}, 'APK lesson list differs')
    total = 0
    campaign = {s['stage']: s for s in json.loads(CAMPAIGN.with_name('runtime.json').read_text())['stages']}
    for level in catalog['levels']:
        name = level['id']
        declared = [dict(hero=r['DefendingHero'], level=int(r['DefendingHeroLevel']))
                    for r in npcs[name] if r.get('DefendingHero')]
        require(campaign[level['stage']].get('defendingHeroes', []) == declared,
                f'{name}: APK defending roster differs')
        posts = level['heroFlags']
        require(sorted(f['hero'] for f in posts) == sorted(h['hero'] for h in declared),
                f'{name}: level flags differ from defending roster')
        for post in posts:
            require(apk_heroes[post['hero']][0].get('HeroFlagExportName'),
                    f'{name}: no banner art for {post["hero"]}')
        total += len(posts)
        require(normalized(npcs[name]) == normalized(pinned_npcs[name]), f'{name}: APK rows differ')
        require(texts[npcs[name][0]['TID']] == level['name'], f'{name}: APK title differs')
        for entry in level['steps']:
            tid = steps[entry['name']][0].get('TID')
            if tid:
                require(texts[tid] == entry.get('text'), f'{tid}: APK prompt differs')
    print(f'Checked {len(lessons)} APK lessons, {total} pinned posts, deployment rules and English prompts.')


def build(apk=None):
    from native_art.source_csv import decoded_rows, records
    source = decorations()
    require = source.require

    def names(path):
        return {r[0] for r in decoded_rows(source.read(path))[2:] if r and r[0]}

    kinds = dict(troop=names('logic/characters.csv'), spell=names('logic/spells.csv'),
                 hero=names('logic/heroes.csv'))
    heroes = [r[0] for r in decoded_rows(source.read('logic/heroes.csv'))[2:] if r and r[0]]
    texts = {r[0]: r[1] for r in decoded_rows(source.read('localization/texts.csv'))[2:]
             if len(r) > 1}
    stages = {s['id']: s['stage'] for s in json.loads(CAMPAIGN.read_text())['stages']
              if s.get('id')}
    step_rows = decoded_rows(source.read('csv/deploy_steps.csv'))
    steps = {r[0]: {name: r[i] for i, name in enumerate(step_rows[0]) if i < len(r) and r[i]}
             for r in step_rows[2:] if r and r[0]}
    rows = decoded_rows(source.read('logic/npcs.csv'))
    header = rows[0]
    levels, current, objects = [], None, None
    for row in rows[2:]:
        value = {name: row[i] for i, name in enumerate(header) if i < len(row) and row[i]}
        if row and row[0]:
            current = None
            if value.get('Type') == 'TUTORIAL' and LEVEL.match(row[0]):
                current = dict(id=row[0], name=source.text(texts, value['TID']),
                               townHall=int(value['TutorialUnlockTHLevel']),
                               stage=stages[row[0]], gold=int(value.get('Gold', 0)),
                               elixir=int(value.get('Elixir', 0)),
                               dark=int(value.get('DarkElixir', 0)), army=[], steps=[])
                level = level_file(source, value['LevelFile'])
                objects = level_objects(level)
                # A defending hero's post: its hero flag (a 2x2 hero_flags.csv object).
                for flag in level.get('heroFlags', []):
                    require(flag['data'] == 94000000 and 0 <= flag['m_defendingHero_0'] - 28000000 < len(heroes),
                            f'{row[0]}: unknown flag or hero ID')
                current['heroFlags'] = [
                    dict(hero=heroes[flag['m_defendingHero_0'] - 28000000], x=flag['x'],
                         y=flag['y']) for flag in level.get('heroFlags', [])]
                levels.append(current)
        if current and value.get('DeploySteps'):
            name = value['DeploySteps']
            require(name in steps, f'{current["id"]}: unknown step {name}')
            current['steps'].append(step(steps[name], texts, objects, source, current['id']))
        unit = value.get('FixedArmyUnitType')
        if not current or not unit:
            continue
        kind = next((k for k, known in kinds.items() if unit in known), None)
        require(kind, f'{current["id"]}: unknown unit {unit}')
        entry = dict(unit=unit, kind=kind, level=int(value['FixedArmyUnitLevel']),
                     count=int(value['FixedArmyUnitCountOrStage']))
        if value.get('FixedArmyUnitAlliance') == 'TRUE':
            entry['castle'] = True
        if value.get('FixedArmyUnitPet'):
            entry['pet'] = [value['FixedArmyUnitPet'], int(value['FixedArmyUnitPetLevel'])]
        gear = [[value[f'FixedArmyGear{i}'], int(value[f'FixedArmyGear{i}Level'])]
                for i in (1, 2) if value.get(f'FixedArmyGear{i}')]
        if gear:
            entry['gear'] = gear
        current['army'].append(entry)
    require(len(levels) == 19, f'Expected 19 Practice levels, found {len(levels)}')
    require(all(level['army'] for level in levels), 'A Practice level has no army')
    require(all(level['steps'] for level in levels),
            'A Practice level has no tutorial')
    levels.sort(key=lambda level: (level['townHall'], level['stage'], level['id']))
    catalog = dict(clientVersion='18.400.21', bundle=source.BUNDLE, baseUrl=source.BASE,
                   sources=None, texts={k: source.text(texts, tid) for k, tid in TEXTS.items()},
                   levels=levels)
    catalog['sources'] = dict(sorted(source.USED.items()))
    if apk:
        check_apk(apk, catalog, records(rows), require)
    return {TARGET: (json.dumps(catalog, indent=2) + '\n').encode()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--apk', type=Path, help='Compare Practice data with a local client package')
    args = parser.parse_args()
    for path, data in build(args.apk).items():
        if args.check:
            if not (path.exists() and path.read_bytes() == data):
                raise SystemExit(f'Practice import: {path.relative_to(ROOT)} differs')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print('Practice levels reproduce the client.' if args.check
          else f'Wrote {TARGET.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
