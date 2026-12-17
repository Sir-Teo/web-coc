"""Resolve playable Super Troop tryouts and their supplied armies from a user APK."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records


def generate(apk):
    sources = {}

    def table(key):
        raw = apk.read('assets/' + key + '.csv')
        sources[key] = digest(raw)
        return decoded_rows(raw)

    version = json.loads(apk.read('assets/fingerprint.json'))['version']
    licenses = records(table('logic/super_licences'))
    npcs = records(table('logic/npcs'))
    texts = {row[0]: row[1] for row in table('localization/texts')[2:] if len(row) > 1}
    _, display = attachment_source(apk, 'sc/ui.sc')
    sources['sc/ui.sc'] = digest(display)
    ui = SC6(display)
    slots = placements(ui, ui.exports['troop_info'])
    button = slots['super_troop_try_button']
    label, = placements(ui, button['id'])
    layer = ui.clip(button['id'])['children'][0]
    require(layer == ui.clip(slots['button_barracks']['id'])['children'][0],
            'Try button needs its own background')
    trials = {}
    layouts = set()
    for entries in licenses.values():
        name = entries[0]['Replacement']
        npc = entries[0]['TrialNPC']
        rows = npcs[npc]
        first = rows[0]
        require(first['Type'] == 'TROOP_INTRO' and first['UseFullMapSize'] == 'TRUE'
                and first['FixedArmyUnitType'] == name and first['SinglePlayer'] == 'TRUE',
                'Review trial for ' + name)
        layouts.add((first['LevelFile'], int(first['TutorialTHLevel']), first['TID']))
        army = []
        for row in rows:
            require(not row.get('FixedArmyUnitAlliance') and not row.get('DeploySteps'),
                    'Unexpected reinforcements or tutorial for ' + npc)
            army.append(dict(unit=row['FixedArmyUnitType'], level=int(row['FixedArmyUnitLevel']),
                             count=int(row['FixedArmyUnitCountOrStage'])))
        trials[name] = dict(npc=npc, army=army)
    require(len(trials) == 17, 'Review supported Super Troops')
    (level, th, title), = layouts
    require(level == 'level/challenge_super_troop_tryout.json' and th == 13,
            'Review the trial layout')
    data = dict(version=version, sources=sources, button=dict(**button, layer=layer, text=texts[label]),
                title=texts[title], levelFile=level, townHall=th, trials=trials)
    return (json.dumps(data, indent=2) + '\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        output = generate(archive)
    path = ROOT / 'reference/hud/super-trials-19.json'
    if args.check:
        require(path.read_bytes() == output, 'Super Troop trials differ')
    else:
        path.write_bytes(output)
    print(len(json.loads(output)['trials']), 'Super Troop trials,', len(output), 'bytes')
