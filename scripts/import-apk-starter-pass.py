#!/usr/bin/env python3
"""Import the supplied pass controls and the icon assignments for the local free track."""
import argparse
import json
from zipfile import ZipFile

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.static_scene import FrameZeroScene
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, placed_layer, ui_renderer
from native_art.static_icon import IconTextures, static_pose

CELL = 96
COLUMNS = 8


def reward_track(archive, panel, meta, draw, asset):
    # These schemas describe the shared season pass UI. Starter-specific tier
    # eligibility and payouts still come from the pinned free-track catalog.
    track = meta['track'] = dict(schemas={})

    def schema(name):
        path = f'ui/seasonpass/{name}.json'
        data = archive.read('assets/' + path)
        track['schemas'][path] = digest(data)
        return json.loads(data)

    view = schema('seasonpass_rewards_view')['root']
    container, = view['children']
    nodes = {c['name']: c for c in container['children']}
    scroll = nodes['rewards_scroll_area']['comps'][0]
    require(scroll['horizontal'] and scroll['pan'], 'Review pass scrolling')
    timeline = schema('timeline_track_button_states')
    states = [state for _, state in timeline['labels']]
    require(states == ['check', 'drop', 'trophy'] and
            timeline['anims']['nodes'][1:] == ['button_base/_clip/' + k for k in states],
            'Review track button states')
    track['states'] = states
    for side, face in [('left', 188), ('right', 190)]:
        name = 'track_button_' + side
        path = nodes[name]['base'].split(' | ')[0]
        require(path == 'ui/seasonpass/seasonpass_' + name, 'Review track button path')
        button = schema('seasonpass_' + name)['root']
        canvas, manager = button['comps']
        require(canvas['properties']['leftwards'] == (side == 'left') and
                manager['timelines'][0]['asset'].startswith('ui/seasonpass/timeline_track_button_states |'),
                'Review track button direction or states')
        root = panel.exports[name]
        icons = placements(panel, root)
        for state in states:
            key = f'{side}-{state}'
            layers = [face, icons[state]['id']]
            yield asset(key, draw(frame_layers(panel, key, root, layers)),
                        dict(clip=root, layers=layers, state=state))

    # Keep the quantity plate and its package icon together. The text
    # field is local to the plate's parent, which itself is scaled on the card.
    card = panel.clip(panel.exports['sp_reward_component'])
    slot, transform, _ = next(row for row in card['frames'][0]
                              if card['names'][row[0]] == 'reward_amount')
    matrix = panel.matrix(card['bank'], transform)
    root = card['children'][slot]
    layers = frame_layers(panel, 'amount', root, [749, 109])
    crop = list(map(int, pixel_bounds(np.array([extent(d) for d in layers]))))
    bounds = placements(panel, root)['amount']['bounds']
    require(crop == [-50, -15, 50, 15] and bounds == [-23.3, -10.1, 40.7, 9.9]
            and np.allclose(matrix[:2, :2], np.eye(2)*1.2, atol=.001), 'Review quantity plate')
    yield asset('amount', draw(layers), dict(clip=root, layers=[749, 109], crop=crop,
                                            scale=1.2, text=bounds))
    current = panel.exports['gp_current_points']
    require(panel.clip(current)['labels'] == ['left', 'right'], 'Review points badge')
    track['current'] = placements(panel, current)
    yield asset('current', draw(frame_layers(panel, 'current', current, [186, 408])),
                dict(clip=current, frame=0, layers=[186, 408]))

    bar = schema('seasonpass_progress_bar')['root']
    width, height = bar['comps'][0]['local_bounds']['s']
    fill = bar['children'][1]['comps'][1]
    require([width, height] == [1000, 20] and all(
        (fill[axis]['offset_min'], fill[axis]['offset_max']) == (1, -1)
        for axis in ('x', 'y')), 'Review progress bar insets')
    for key, inset in [('empty', 0), ('fill', 1)]:
        clip = panel.exports['gp_bar_' + key]
        f, t = panel.clips[clip]
        shape, = f.values(t, 5, 'H')
        size = np.max(np.vstack([v[:, :2] for _, v in panel.commands(shape)]), axis=0)
        scale = [width - 2*inset, height - 2*inset] / size
        layers = list(placed_layer(panel, clip, np.diag([*scale, 1.]), panel.color(0, 65535)))
        yield asset('bar-' + key, draw(layers), dict(clip=clip, inset=inset))


def generate(archive):
    catalog = json.loads((ROOT/'reference/starter-challenges/catalog.json').read_text())
    raw = archive.read('assets/logic/starter_pass_tasks.csv')
    tasks = records(decoded_rows(raw))
    tiers = archive.read('assets/logic/starter_pass.csv')
    text = archive.read('assets/localization/texts.csv')
    strings = {r[0]: r[1] for r in decoded_rows(text)[2:] if len(r) >= 2}
    require(strings['TID_STARTER_PASS'] == catalog['title'] and
            strings['TID_STARTER_PASS_TIMER_TEXT'] == catalog['endText'], 'Review pass name or end rule')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displays={}, textures={}, assets={}, tasksSha256=digest(raw),
                tiersSha256=digest(tiers), tierRows=len(decoded_rows(tiers))-2,
                textSha256=digest(text), icons={}, sources=[])
    require(meta['tierRows'] == 0, 'Review new package reward rows against the pinned free track')

    def source(name):
        _, data = attachment_source(archive, name)
        meta['displays'][name] = digest(data)
        return SC6(data)

    hud = source('sc/hud.sc')
    draw, asset = ui_renderer(archive, hud, meta, 'starter')
    corner = placements(hud, hud.exports['ui_bottom_left_02'])
    placement = corner['button_battle_pass']
    meta['battle'] = corner['button_fight']
    button = placement['id']
    require(button == hud.exports['hud_button_seasonpass'] and
            hud.clip(button)['labels'] == ['gold', 'silver'], 'Review free pass face')
    meta.update(placement=placement, button=placements(hud, button, 1))
    yield asset('silver', draw(frame_layers(hud, 'silver', button, [624, 176], 1)),
                dict(clip=button, frame=1, layers=[624, 176]))
    emblem = hud.exports['hud_icon_season_pass']
    require(hud.clip(emblem)['labels'] == ['gold', 'silver'], 'Review pass emblem')
    yield asset('emblem', draw(frame_layers(hud, 'emblem', emblem, [143], 1)),
                dict(clip=emblem, export='hud_icon_season_pass', frame=1, layers=[143]))
    panel = source('ui/sc/goldpass_ui.sc')
    draw, asset = ui_renderer(archive, panel, meta, 'starter', directory='ui/sc/')
    card = panel.exports['sp_reward_component']
    slots = placements(panel, card)
    require(card == 751 and slots['reward_name']['bounds'] == [-91.35, 51.1, 89.65, 97.1],
            'Review reward layout')
    meta.update(card=slots, points=placements(panel, panel.exports['gp_checkpoint_points']))
    for name, root, layers in [
        ('card', card, [slots['gp_reward_bg']['id']]),
        ('claim', slots['reward_claim_button']['id'], [498]),
        ('check', slots['checkmark']['id'], [36]),
        ('point', panel.exports['gp_point_icon'], [25]),
        ('lock', panel.exports['icon_lock'], [37]),
    ]:
        yield asset(name, draw(frame_layers(panel, name, root, layers)), dict(clip=root, layers=layers))

    yield from reward_track(archive, panel, meta, draw, asset)

    # The APK also lists three tasks absent from the local progression table.
    # Do not assign a Town Hall or reward to those without a mapping.
    resources = archive.read('assets/logic/resources.csv')
    resource_rows = records(decoded_rows(resources))
    meta['resourcesSha256'] = digest(resources)
    by_source = {}
    for challenge in catalog['challenges']:
        name = challenge['id']
        task, = tasks[name]
        for column, key in [('TaskType', 'type'), ('Score', 'score'), ('Quantity', 'quantity'),
                            ('Quantity2', 'quantity2'), ('Data1', 'subject')]:
            require(task.get(column, '') == str(challenge.get(key, '')), f'Review {name} {column}')
        require(task['ProgressType'].lower() == challenge['progress'], f'Review progress for {name}')
        pair = (task['IconSWF'], task['IconExportName'])
        meta['icons'][name] = by_source.setdefault(pair, len(by_source))
    meta['additionalTasks'] = sorted(set(tasks) - set(meta['icons']))
    sheet = Image.new('RGBA', (CELL*COLUMNS, CELL*((len(by_source)+COLUMNS-1)//COLUMNS)))
    for path in sorted({'sc/ui.sc'} | {path for path, name in by_source}):
        scene = FrameZeroScene(source(path))

        textures = IconTextures(archive, scene, meta)
        if path == 'sc/ui.sc':
            for key, resource in [('gold', 'Gold'), ('elixir', 'Elixir'), ('gems', 'Diamonds')]:
                row, = resource_rows[resource]
                require(row['IconSWF'] == path, f'Review resource source for {resource}')
                name = row['IconExportName']
                yield asset(key, static_pose(scene, name, textures, CELL)[0],
                            dict(file=path, export=name, clip=scene.exports[name]))
        for (swf, name), index in by_source.items():
            if swf != path:
                continue
            icon = static_pose(scene, name, textures, CELL)[0]
            sheet.paste(icon, (index % COLUMNS * CELL, index // COLUMNS * CELL))
            meta['sources'].append(dict(index=index, file=path, export=name, clip=scene.exports[name]))
    yield asset('tasks', sheet, dict(cell=CELL, columns=COLUMNS))
    yield ROOT/'reference/starter-challenges/ui-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Starter Pass differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
