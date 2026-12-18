#!/usr/bin/env python3
"""Extract the damage meter and live star feedback from a supplied APK."""
import argparse
import json
from zipfile import ZipFile

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.deployment_layout import crop
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import extent, frame_layers, ui_renderer


def generate(archive):
    _, source = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    strings = {row[0]: row[1] for row in decoded_rows(texts)[2:] if len(row) > 1}
    client = archive.read('assets/csv/client_globals.csv')
    flags = {r[0]: r[2] == 'TRUE' for r in decoded_rows(client)[2:] if len(r) > 2}
    inspection = {k: flags[k] for k in ['USE_GAMEOBJECT_SELECTION_IN_REPLAYS', 'SHOW_AOE_IN_REPLAYS']}
    require(all(inspection.values()), 'Review replay selection and range overlays')
    names = ['overall_damage', 'overall_damage_progress', 'overall_damage_replay']
    slots = {key: placements(ui, ui.exports[key]) for key in names}
    for key in ['star1', 'star2', 'star3', 'damage_text', 'TID_OVERALL_DAMAGE']:
        live, progress, replay = (slots[k][key] for k in names)
        require(live == progress and live['id'] == replay['id'] and live['x'] == replay['x']
                and live['y'] - replay['y'] == 16, 'Review shared score positions')
    meter = slots[names[1]]
    first, second, third = (meter[key] for key in ('star1', 'star2', 'star3'))
    require(first['y'] == second['y'] == third['y'] and
            round(second['x']-first['x'], 2) == round(third['x']-second['x'], 2) == 29,
            'Review score socket spacing and flash size')
    star = first['id']
    bar = meter['progress_bar']['id']
    feedback = ui.exports['attack_feedback_star_anim']
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts),
                clientSha256=digest(client), replay=inspection,
                title=strings['TID_OVERALL_DAMAGE'],
                praise=[strings['TID_STAR'+str(i)] for i in range(1, 4)],
                titleSize=ui.text_field(meter['TID_OVERALL_DAMAGE']['id'])['fontSize'],
                valueSize=ui.text_field(meter['damage_text']['id'])['fontSize'],
                slots=slots, textures={}, assets={})
    timer = placements(ui, ui.exports['attack_time'])
    replay_timer = placements(ui, ui.exports['attack_time_replay'])
    for live, replay in [(timer['time'], replay_timer['time']),
                         (timer['time_title'], replay_timer['TID_REPLAY_TIME'])]:
        require(live['id'] == replay['id'] and replay['x']-live['x'] == 1 and live['y']-replay['y'] == 191,
                'Review replay timer positions')
    heading = ui.text_field(timer['time_title']['id'])
    meta['clock'] = dict(start=strings['TID_BATTLE_START_TIME'], end=strings['TID_BATTLE_TIME_TITLE'],
                         replay=strings['TID_REPLAY_TIME'],
                         minutes=strings['TID_TIME_MINS'], seconds=strings['TID_TIME_SECS'],
                         slots=timer, replaySlots=replay_timer,
                         titleColor='#%06x' % (heading['fontColor'] & 0xffffff),
                         titleSize=heading['fontSize'], timeSize=ui.text_field(timer['time']['id'])['fontSize'])
    draw, asset = ui_renderer(archive, ui, meta, 'score')
    for name, parent, shape, frame in [
            ('panel', ui.exports[names[2]], 5482, 0),
            ('progress', ui.exports[names[1]], 5483, 0),
            ('track', bar, 5280, 0), ('fill', bar, 5282, 99),
            ('empty', star, 5440, 0), ('earned', star, 5440, 23),
            ('feedback', feedback, 5393, 0)]:
        layers = frame_layers(ui, name, parent, [shape], frame)
        if name != 'feedback':
            meta[name+'Bounds'] = crop(layers)
        yield asset(name, draw(layers), [parent, shape])
    # Clip 6052 first shows an empty socket, then a blank separator. Keep
    # the rotating rays separate so the browser can add them over the star and map.
    clip = ui.clip(star)
    require(len(clip['frames']) == 24 and not clip['frames'][1], 'Review score star frames')
    size = 48
    sheet = Image.new('RGBA', (size * 22, size))
    glow_size = 64
    glow = Image.new('RGBA', (glow_size * 22, glow_size))
    for index in range(2, 24):
        layers = frame_layers(ui, 'flash', star, [5440], index)
        x, y = np.floor(np.min([extent(d)[0] for d in layers], axis=0) + .001).astype(int)
        frame = draw(layers)
        require(x >= -24 and y >= -24 and x+frame.width <= 24 and y+frame.height <= 24,
                'Score star exceeds frame')
        sheet.paste(frame, ((index-2)*size + 24 + x, 24 + y))
        face, rays = ui.instances(star, index)
        require(face['id'] == 5440 and rays['id'] == 5987 and rays['blend'] == 8,
                'Review score star additive layer')
        if rays['color'][0][3] == 0:
            continue
        layers = list(ui.draw_list(rays['id'], rays['frame'], rays['matrix'], rays['color']))
        x, y, right, bottom = crop(layers)
        radius = glow_size // 2
        require(min(x, y) >= -radius and max(right, bottom) <= radius, 'Score rays exceed frame')
        glow.paste(draw(layers), ((index-2)*glow_size + radius + x, radius + y))
    meta['flash'] = dict(frames=22, fps=clip['fps'], size=size)
    yield asset('flash', sheet, [star, 5440])
    yield asset('glow', glow, [star, 5987])
    # The large star rotates about one pivot. Preserve its unwrapped angle
    # curve as keyframes instead of shipping 120 nearly identical images.
    clip = ui.clip(feedback)
    angles = []
    for index in range(len(clip['frames'])):
        item, = ui.instances(feedback, index)
        m = item['matrix']
        require(item['id'] == 5393 and abs(np.linalg.det(m[:2, :2])-1) < .01
                and np.linalg.norm((m @ [0, 7, 1])[:2]) < .2, 'Review feedback transform')
        angles.append(np.arctan2(m[1, 0], m[0, 0]))
    turns = np.degrees(np.unwrap(angles)).round(2).tolist()
    meta['feedback'] = dict(fps=clip['fps'], frames=len(turns),
                            rotation=[[i, angle] for i, angle in enumerate(turns)
                                      if i in (0, len(turns)-1)
                                      or not turns[i-1] == angle == turns[i+1]])
    yield ROOT/'reference/hud/battle-score-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Battle score export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
