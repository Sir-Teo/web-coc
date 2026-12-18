#!/usr/bin/env python3
"""Read profile achievement rows and in-village achievement notices from the supplied client."""
import argparse
import json
from zipfile import ZipFile

import numpy as np

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import frame_layers, ui_renderer


def notice_motion(ui, meta):
    slider = meta['slider']
    frames = slider['frames']
    clips = [ui.exports['achievement_slider_' + suffix] for suffix in ('1_star', '2_stars', '3_stars')]
    slider['clips'] = clips
    for clip in clips:
        require(len(ui.clip(clip)['frames']) == frames and ui.clip(clip)['fps'] == slider['fps'],
                'Review tier notification length')
    stars = [[], [], []]
    shine = []
    offsets = {}
    for f in range(frames):
        layers = {v['name']: v for v in ui.instances(clips[2], f)}
        # Store only one timeline after verifying the smaller tiers are subsets.
        for tier, clip in enumerate(clips[:2], 1):
            visible = list(ui.instances(clip, f))
            require({v['name'] for v in visible} ==
                    set(layers).intersection(['slider', 'star_1', 'star_2'][:tier+1]),
                    'Review achievement notice layers')
            for v in visible:
                ref = layers[v['name']]
                require(v['id'] == ref['id'] and np.array_equal(v['matrix'], ref['matrix'])
                        and np.array_equal(v['color'], ref['color']), 'Review tier-specific motion')
        x = round(float(layers['slider']['matrix'][0,2]), 2)
        if not offsets or x != offsets[next(reversed(offsets))] or f == 74:
            offsets[f] = x
        for i, track in enumerate(stars, 1):
            key = 'star_' + str(i)
            if key not in layers:
                continue
            v = layers[key]
            mat = v['matrix']
            require(mat[0,0] == mat[1,1] and mat[0,1] == -mat[1,0], 'Review star skew')
            # Translation within the moving plate, followed by the two independent
            # coefficients of its rotation/scale matrix and its alpha.
            pose = [round(float(mat[0,2]) - x, 2),
                    round(float(mat[1,2]) - slider['hold']['slider']['y'], 2),
                    round(float(mat[0,0]), 5), round(float(mat[1,0]), 5),
                    round(float(v['color'][0][3]), 4)]
            if not track or track[-1][1:] != pose:
                track.append([f, *pose])
        if '' in layers:
            flash = layers['']
            require(flash['id'] == 16054 and np.allclose(flash['matrix'][:2],
                    [[1,0,-237.4], [0,1,-245.25]]), 'Review notification glint')
            shine.append([f, round(float(flash['color'][0][3]), 4)])
    # The notice clips each star until it comes within one sprite height.
    # Keep the preceding pose for interpolation at the upper edge.
    for track in stars:
        first = next(i for i, pose in enumerate(track) if pose[2] > -70)
        del track[:first - 1]
    title = ui.text_field(slider['title']['id'])
    slider.update(offsets=offsets, stars=stars, shine=shine, fontSize=title['fontSize'],
                  color='#%06x' % (title['fontColor'] & 0xffffff))


def generate(archive):
    catalog = json.loads((ROOT/'reference/achievements/catalog.json').read_text())
    raw = archive.read('assets/logic/achievements.csv')
    require(digest(raw) == catalog['sources']['logic/achievements.csv'],
            'Review tier requirements and payouts against the Home Village catalog')
    fields, _, *rows = decoded_rows(raw)
    visibility = {}
    for values in rows:
        row = dict(zip(fields, values))
        if row.get('UIGroup') != '0' or row.get('Deprecated') == 'TRUE':
            continue
        action = row['Action']
        show = row['ShowValue'] == 'TRUE'
        require(visibility.setdefault(action, show) == show, 'Review mixed progress visibility')
    text = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(text)[2:] if len(r) > 1}
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    row = ui.exports['player_profile_achievement_item']
    phone = ui.exports['iphone_player_profile_achievement_item']
    slots = placements(ui, row)
    compact = placements(ui, phone)
    for key in ['star_1', 'star_2', 'star_3', 'bar', 'reward', 'button_claim', 'achievement_completed']:
        require(slots[key]['id'] == compact[key]['id'], 'Review phone variant of ' + key)
    reward = slots['reward']['id']
    button = placements(ui, slots['button_claim']['id'])['button']['id']
    bar = slots['bar']['id']
    require(len(ui.clip(bar)['frames']) == 200, 'Review progress endpoints')
    require(slots['star_1']['id'] == slots['star_3']['id'], 'Review outer stars')
    slider = ui.exports['achievement_slider_3_stars']
    timeline = ui.clip(slider)
    hold = placements(ui, slider, 42)
    require(len(timeline['frames']) == 84 and timeline['fps'] == 60, 'Review slider timing')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textsSha256=digest(text), tasksSha256=digest(raw),
                textures={}, assets={}, row=slots, phone=compact, reward=placements(ui, reward),
                hideValues=sorted(k for k, show in visibility.items() if not show),
                title=labels['TID_POPUP_ACHIEVEMENTS_TITLE'],
                rewards=labels['TID_ACHIEVEMENTS_REWARD'],
                claim=labels['TID_ACHIEVEMENT_CLAIM_BUTTON'],
                slider=dict(clip=slider, frames=len(timeline['frames']), fps=timeline['fps'],
                            hold=hold, title=placements(ui, hold['slider']['id'])['achievement_name']))
    notice_motion(ui, meta)
    draw, asset = ui_renderer(archive, ui, meta, 'achievement')
    # Keep text, each star, the progress value and the receipt independent of the frame.
    for name, root, parts, frame in [
        ('row', row, [16039], 0), ('phone', phone, [16049], 0),
        ('wells', row, [16042], 0),
        ('outer', slots['star_1']['id'], [16043], 0),
        ('center', slots['star_2']['id'], [16044], 0),
        ('reward', reward, [15833, 15834, 15834, 16045, 15833, 15834, 16046, 15834], 0),
        ('check', slots['achievement_completed']['id'], [9445], 0),
        ('claim', button, [15827], 0),
        ('track', bar, [16040], 0), ('fill', bar, [16041], 199),
        ('right', hold['star_3']['id'], [16055], 0),
        ('slider', hold['slider']['id'], [16038, 16038, 16052, 16053], 0),
    ]:
        layers = frame_layers(ui, name, root, parts, frame)
        if name == 'slider':
            # The original right cap sits beyond the edge of the screen.
            # Keep it visible next to the web tool rail. Shorten only the
            # plain center strips and close their subpixel gaps at the seams.
            for start in (0, 3):
                right, middle, left = [layer[1] for layer in layers[start:start+3]]
                require(right[:,0].min() > 340 and left[:,0].max() < 13, 'Review slider trim')
                right[:,0] -= 55
                middle[:,0] = np.where(middle[:,0] > 100, right[:,0].min(), left[:,0].max())
        image = draw(layers)
        yield asset(name, image, dict(clip=root, frame=frame, layers=parts))
    yield asset('shine', draw(list(ui.draw_list(16054, 0))), dict(clip=slider, layers=[16054]))
    yield ROOT/'reference/achievements/ui-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Achievement UI differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
