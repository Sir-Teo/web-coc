#!/usr/bin/env python3
"""Resolve the opening defense through the supplied mission, NPC and character tables."""
import argparse
import json
from zipfile import ZipFile

from native_art.bundle import ROOT, digest
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records


def profile(archive):
    sources = {}

    def table(name):
        path = f'logic/{name}.csv'
        blob = archive.read('assets/' + path)
        sources[path] = digest(blob)
        return records(decoded_rows(blob))

    missions = table('missions')
    build = missions['step1 cannon'][0]
    mission = missions['step2 defend'][0]
    attack = missions['step3 first attack'][0]
    require(mission['Dependencies'] == build['Name'] and attack['Dependencies'] == mission['Name']
            and attack['AttackNPC'] == mission['DefendNPC'] and attack['CustomData'] == '0'
            and build['BuildBuilding'] == 'Cannon' and build['BuildBuildingLevel'] == '1'
            and build['BuildBuildingCount'] == '1' and mission['RewardTroop'] == 'Wizard'
            and int(mission['RewardTroopCount']) == 3, 'Review opening mission sequence')
    path = 'localization/texts.csv'
    blob = archive.read('assets/' + path)
    sources[path] = digest(blob)
    labels = {r[0]: r[1] for r in decoded_rows(blob)[2:] if len(r) >= 2}
    cannon = {r['TutorialStep']: labels[r['TutorialText']] for r in missions[build['Name']]
              if r.get('TutorialStep')}
    require(set(cannon) == {'1', '2', '3'}, 'Review Cannon placement and speedup hints')
    coach = dict(build=cannon['1'], place=cannon['2'], speedup=cannon['3'],
                 defend=labels[mission['ButtonText']], attack=labels[attack['ButtonText']])
    route = []
    previous = None
    kinds = {'Builders Hut': 'builder', 'Elixir Collector': 'collector', 'Elixir Storage': 'elixirstorage',
             'Gold Storage': 'goldstorage', 'Barracks': 'barracks', 'Town Hall': 'townhall', 'Cannon': 'cannon'}
    for number in range(1, 13):
        row, = [rows[0] for key, rows in missions.items() if key.startswith(f'step{number} ')]
        if previous and number != 12:
            require(row['Dependencies'] == previous, 'Review dependencies for ' + row['Name'])
        previous = row['Name']
        step = dict(name=previous)
        if row.get('BuildBuilding'):
            step.update(building=kinds[row['BuildBuilding']], count=int(row['BuildBuildingCount']),
                        level=int(row['BuildBuildingLevel']))
        elif row.get('AttackNPC'):
            step.update(attack=int(row['CustomData']))
        elif row.get('TrainTroops'):
            step.update(train=int(row['TrainTroops']))
        elif number == 11:
            require(row['Action'] == 'change_name', 'Review name mission')
        else:
            require(number == 2, 'Unknown opening mission')
        if row.get('RewardResource'):
            step.update(resource=row['RewardResource'].lower(), amount=int(row['RewardResourceCount']))
        route.append(step)
    hint = missions['step13 show builder menu'][0]
    require(hint['Dependencies'] == previous and hint['MissionCategory'] == 'INFO'
            and hint['ClientCondition'] == 'noPopups && townHallLevel() < 3'
            and hint['AutoCompleteCondition'] == 'townHallLevel() >= 4 || isHudMigrationEligible'
            and hint['HighlightArrowPath'] == 'UI:HUD.buildermenu'
            and hint['HighlightArrowDirection'] == 'right', 'Review post-upgrade Builder hint')
    intro = missions['starter challenge intro'][0]
    rewards = missions['starter challenge rewards'][0]
    require(intro['FirstStep'] == 'TRUE' and rewards['Dependencies'] == intro['Name']
            and intro['ClientCondition'] == 'noPopups && !isBuilderMenuVisible && townHallLevel() < 7'
            and rewards['ClientCondition'] == 'showingPopup(TEXT_BOX_BATTLE_PASS_SCREEN)'
            and intro['HighlightArrowPath'] == 'UI:HUD.seasonchallenges'
            and rewards['HighlightArrowPath'] == 'UI:Popup.tab1'
            and intro['HighlightArrowDirection'] == 'down' and rewards['HighlightArrowDirection'] == 'up'
            and all(row['MissionCategory'] == 'INFO' and row['AutoCompleteCondition'] == 'isNewSeasonPassActive'
                    for row in (intro, rewards)), 'Review Starter Pass hints')
    npc = table('npcs')[mission['DefendNPC']][0]
    units = table('characters')
    actor = units[npc['UnitType']][0]
    require(npc['UnitType'] == 'Tutorial Goblin' and int(npc['UnitCount']) == 6,
            'Review the opening raid formation')
    for field in ('DPS', 'AttackSpeed', 'AttackRange', 'HousingSpace', 'PreferedTargetDamageMod',
                  'PreferedTargetBuildingClass', 'GroundTargets', 'AirTargets'):
        require(actor[field] == units['Goblin'][0][field], 'Review tutorial combat: ' + field)
    return dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                sources=sources, defense=build['BuildBuilding'], reward=mission['RewardTroop'],
                rewardCount=int(mission['RewardTroopCount']), attackIndex=int(attack['CustomData']),
                npc=mission['DefendNPC'], unit=npc['UnitType'],
                missions=route, coach=coach, builderHint=dict(target=hint['HighlightArrowPath'],
                direction=hint['HighlightArrowDirection'], belowTownHall=3, retireAt=4),
                starterHints=[dict(name=row['Name'], target=row['HighlightArrowPath'],
                                   direction=row['HighlightArrowDirection']) for row in (intro, rewards)],
                count=int(npc['UnitCount']), hp=int(actor['Hitpoints']), speed=int(actor['Speed']) / 100)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        output = json.dumps(profile(archive), indent=2) + '\n'
    path = ROOT / 'reference/campaign/opening-raid-19.json'
    if args.check:
        require(path.read_text() == output, 'Opening raid differs')
    else:
        path.write_text(output)
