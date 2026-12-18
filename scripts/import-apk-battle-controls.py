#!/usr/bin/env python3
"""Extract attack controls and confirmation text from the supplied UI."""
import argparse
import json
import math
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.deployment_layout import crop
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import extent, frame_layers, ui_renderer


def tutorial_arrow(ui, draw, asset):
    clip = ui.exports['tutorial_arrow']
    slots = placements(ui, clip)
    arrow = slots['arrow']['id']
    count = slots['Count']
    require(all(placements(ui, clip, frame) == slots
                for frame in range(len(ui.clip(clip)['frames']))), 'Review tutorial count position')
    require((clip, arrow, count['id']) == (22744, 22742, 22692), 'Review tutorial pointer')
    layers = frame_layers(ui, 'tutorial arrow', clip, [arrow])
    origin = [math.floor(min(extent(d)[0, axis] for d in layers) + .001) for axis in (0, 1)]
    # The two highlights share a single shape. Keep its vertical transforms
    # and opacity separately so the base and the count can move independently.
    movie = ui.clip(arrow)
    motion = []
    for frame in movie['frames']:
        slot, transform, _ = frame[0]
        m = ui.matrix(movie['bank'], transform)
        require(movie['children'][slot] == 10434 and m[0, 0] == 1 and
                m[0, 1] == m[1, 0] == m[0, 2] == 0, 'Review arrow motion')
        motion.append([round(float(m[1, 1]), 5), round(float(m[1, 2]), 2)])
    require(len(motion) == 49 and movie['fps'] == 60, 'Review arrow timing')
    require(movie['children'] == [10434, 10435, 10435] and
            movie['blending'] == [0, 0, 0], 'Review tutorial highlight layers')
    light = draw(list(ui.draw_list(10435, 0)))
    require(light.size == (77, 68), 'Review tutorial highlight bounds')
    tracks = []
    for index in (1, 2):
        samples = []
        x = scale = None
        for frame_no, frame in enumerate(movie['frames']):
            if len(frame) <= index:
                continue
            layer, transform, tint = frame[index]
            m = ui.matrix(movie['bank'], transform)
            mul, add = ui.color(movie['bank'], tint)
            if x is None:
                x, scale = m[0, 2], m[0, 0]
            require(layer == index and m[0, 2] == x and m[0, 0] == scale and
                    m[0, 1] == m[1, 0] == 0 and all(mul[:3] == 1) and not any(add),
                    'Review tutorial highlight track')
            samples.append([frame_no, round(float(m[1, 1]), 5), round(float(m[1, 2]), 2),
                            round(float(mul[3]), 5)])
        require([sample[0] for sample in samples] == list(range(1, 20)),
                'Review tutorial highlight timing')
        tracks.append(dict(x=round(float(x), 2), scale=round(float(scale), 5), samples=samples))
    yield asset('arrow-light', light, dict(shape=10435, tracks=tracks))
    yield asset('arrow', draw(layers), dict(clip=clip, slots=slots, origin=origin,
                fontSize=ui.text_field(count['id'])['fontSize'], fps=movie['fps'], motion=motion))


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    source = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}

    attack = placements(ui, ui.exports['attack_menu'])
    controls = dict(next=attack['next_match']['id'], end=ui.exports['end_button'],
                    home=ui.exports['go_home_button'])
    require(controls == dict(next=6247, end=6340, home=6028), 'Review attack button artwork')
    end = placements(ui, ui.exports['end_battle_item'])['end_battle']
    require(end['id'] == controls['end'], 'Review End Battle placement')
    forward = placements(ui, ui.exports['fast_forward_item'])['fast_forward_button']
    controls['speed'] = forward['id']
    speed_label = placements(ui, forward['id'])['Text']
    require(forward['id'] == 6325 and speed_label['id'] == 5921, 'Review Fast Forward')
    tutorial = placements(ui, ui.exports['tutorial_item'])
    controls.update(play=tutorial['enable_tutorial']['id'], exit=tutorial['disable_tutorial']['id'])
    require((controls['play'], controls['exit']) == (6104, 6107), 'Review tutorial states')
    hint = placements(ui, ui.exports['hud_hint'])['text']
    client_csv = archive.read('assets/csv/client_globals.csv')
    client = records(decoded_rows(client_csv))
    thresholds = {key: int(client[key][0]['NumberValue'])
                  for key in ('PAN_THRESHOLD', 'PINCH_THRESHOLD')}
    require(all(value > 0 for value in thresholds.values()) and
            client['USE_REAL_WORLD_THRESHOLDS'][0]['BooleanValue'] == 'FALSE' and
            client['CANCEL_GAME_INPUT_ON_PAN_AND_PINCH'][0]['BooleanValue'] == 'TRUE',
            'Review map input cancellation and gesture units')
    globals_csv = archive.read('assets/logic/globals.csv')
    columns, _, *rows = decoded_rows(globals_csv)
    numbers = {r[0]: r[1] for r in rows if r[0]}
    switches = {r[0]: r[columns.index('BooleanValue')] for r in rows if r[0]}
    warning = switches['USE_DEPLOY_STEP_3STARS_WARNING_POPUP']
    require(warning in ('TRUE', 'FALSE'), 'Review perfect Practice restart prompt')
    active_spells = switches['APPLY_ACTIVE_SPELLS_FOR_DEPLOYED_TROOPS']
    require(active_spells == 'TRUE', 'Review active spell deployment and replay rules')
    spell_margin = int(numbers['SPELL_CAST_MAX_TILES_OUTSIDE_MAP'])
    require(spell_margin == 8, 'Review spell placement and recording bounds')
    prep = int(numbers['ATTACK_PREPARATION_LENGTH_SEC'])
    duration = int(numbers['ATTACK_LENGTH_SEC'])
    # Changing these values affects saved recordings and fixed-step simulation.
    require((prep, duration) == (30, 180), 'Review battle and replay timers')
    table = archive.read('assets/logic/townhall_levels.csv')
    fields, _, *levels = decoded_rows(table)
    cost = fields.index('AttackCost')
    prices = {r[0]: int(r[cost]) for r in levels if r[0]}
    require(list(map(int, prices)) == list(range(1, 20)) and min(prices.values()) > 0,
            'Review search costs')
    keys = ['NOT_ENOUGH_RESOURCE', 'NEXT_MATCH', 'BUTTON_HOME', 'SURRENDER_BUTTON', 'END_BATTLE_BUTTON',
            'SURRENDER_POPUP_TITLE', 'SURRENDER_POPUP_TEXT', 'END_BATTLE_POPUP_TITLE',
            'END_BATTLE_POPUP_TEXT', 'BUTTON_ENABLE_TUTORIAL', 'BUTTON_DISABLE_TUTORIAL',
            'NPC_DEPLOY_STEPS_OFF_TITLE', 'NPC_DEPLOY_STEPS_OFF_TEXT',
            'NPC_DEPLOY_STEPS_ON_TITLE', 'NPC_DEPLOY_STEPS_ON_TEXT',
            'NPC_CHALLENGE_PROGRESS_WARNING_TITLE', 'NPC_CHALLENGE_PROGRESS_WARNING_TEXT',
            'PLACEMENT_HINT', 'ALL_TROOPS_USED', 'INVALID_PLACEMENT', 'BATTLE_FAST_FORWARD_COOLDOWN']
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(source), textures={}, assets={},
                clientSha256=digest(client_csv), thresholds=thresholds,
                globalsSha256=digest(globals_csv), prepSeconds=prep, battleSeconds=duration,
                spellCastMargin=spell_margin, applyActiveSpellsForDeployedTroops=active_spells == 'TRUE',
                levelsSha256=digest(table), attackCost=prices,
                threeStarWarning=warning == 'TRUE', nextPlacement=attack['next_match'],
                endPlacement=end, tutorial=tutorial,
                speedPlacement=forward, speedFont=ui.text_field(speed_label['id'])['fontSize'],
                hint=dict(**hint, fontSize=ui.text_field(hint['id'])['fontSize']),
                slots={key: placements(ui, clip) for key, clip in controls.items()},
                labels={key: labels['TID_' + key] for key in keys})
    slots = meta['slots']
    meta['fonts'] = {name: ui.text_field(field['id'])['fontSize'] for name, field in (
        ('next', slots['next']['TID_NEXT_MATCH']), ('cost', slots['next']['cost']),
        ('home', slots['home']['TID_BUTTON_HOME']), ('end', slots['end']['Text']))}
    draw, asset = ui_renderer(archive, ui, meta, 'combat')
    for name, parts in [('next', [6243, 6244, 5537, 743, 5538]), ('end', [5546, 249, 249]),
                        ('home', [96, 97, 96]), ('play', [5472, 5473, 5473]),
                        ('exit', [5474, 5475, 5475]), ('speed', [5586])]:
        clip = controls[name]
        layers = frame_layers(ui, name, clip, parts, 0)
        if name in ('next', 'speed', 'end', 'home'):
            meta[name+'Bounds'] = crop(layers)
        image = draw(layers)
        path, data = asset(name, image, dict(clip=clip, layers=parts))
        if name == 'home':
            existing = path.with_name('result-home.png')
            require(existing.read_bytes() == data, 'Review shared Return Home button')
            meta['assets'][name]['path'] = str(existing.relative_to(ROOT/'public'))
        else:
            yield path, data
    yield from tutorial_arrow(ui, draw, asset)
    yield ROOT/'reference/hud/battle-controls-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Battle controls differ: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
