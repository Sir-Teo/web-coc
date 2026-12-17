"""Read the Attack header and Practice card states from sc/map.sc."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.deployment_layout import crop
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import frame_layers, ui_renderer


def tab_layout(sc, tabs, labels):
    layout = {}
    for index, (name, icons, label) in enumerate(zip(
            ('battle', 'trail', 'practice'), ((495, 496), (493, 494), (491, 491)), labels), 1):
        clip = tabs[f'tab_{index}']['id']
        require(sc.clip(clip)['labels'][:2] == ['active', 'inactive'], 'Review Attack tab poses')
        states = layout[name] = {}
        for frame, state in enumerate(('active', 'inactive')):
            fields = placements(sc, clip, frame)
            title = fields['TID_'+label]
            face = [2176 if frame == 0 else 2178, 190, 190]
            data = states[state] = dict(
                face=crop(frame_layers(sc, name, clip, face, frame)),
                icon=crop(frame_layers(sc, name, clip, [icons[frame]], frame)),
                title=title['bounds'], font=sc.text_field(title['id'])['fontSize'])
            require(('cleared_amount' in fields) == (frame == 1 and index > 1),
                    'Review Attack tab progress')
            if 'cleared_amount' in fields:
                count = fields['cleared_amount']
                font = sc.text_field(count['id'])
                data.update(count=count['bounds'], countFont=font['fontSize'],
                            countColor='#%06x' % (font['fontColor'] & 0xffffff))
    return layout


def generate(archive):
    _, data = attachment_source(archive, 'sc/map.sc')
    sc = SC6(data)
    source = archive.read('assets/localization/texts.csv')
    strings = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}
    menu = placements(sc, sc.exports['attack_menu_2025'])
    header = menu['tabs']['id']
    require(header == sc.exports['attack_menu_2025_header'], 'Review Attack header')
    tabs = placements(sc, header)
    card = sc.exports['am_training_level_asset_02']
    fields = placements(sc, card)
    content = sc.exports['content_practice_2025']
    practice = placements(sc, content)
    require(practice['content_area']['id'] == menu['content_area']['id'],
            'Review 2025 Practice content bounds')
    heading = placements(sc, practice['singleplayer_header']['id'])
    progress = heading['cleared_asset']['id']
    divider = sc.exports['am_training_level_divider_02']
    stars = placements(sc, fields['stars']['id'])
    star = stars['star1']['id']
    require(all(slot['id'] == star for slot in stars.values()) and
            len(sc.clip(star)['frames']) == 33, 'Review Practice star poses')
    resources = fields['resources1']['id']
    dark = fields['resources2']['id']
    keys = ['MULTIPLAYER', 'SINGLEPLAYER', 'TRAINING_LEVELS', 'CLEARED_LEVELS',
            'TOWNHALL_LEVEL', 'ATTACK_BUTTON', 'TRAINING_LEVELS_DESCRIPTION',
            'PRACTICE_MODE_UNLOCKS_LATER']
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(data), textsSha256=digest(source), textures={}, assets={},
                header=tabs, card=fields, practice=practice, heading=heading,
                progress=placements(sc, progress), divider=placements(sc, divider), stars=stars,
                resources=placements(sc, resources), dark=placements(sc, dark),
                labels={key: strings['TID_'+key] for key in keys})
    draw, asset = ui_renderer(archive, sc, meta, 'attack-menu')
    battle, single, training = [tabs[f'tab_{n}']['id'] for n in range(1, 4)]
    meta['tabLayout'] = tab_layout(sc, tabs, keys[:3])
    for filename in ('Supercell-Magic_5.ttf', 'CCBackBeat-Light_5.ttf'):
        require(archive.read('assets/font/'+filename) == (ROOT/'art/source/native-fonts'/filename).read_bytes(),
                'Review Attack menu font '+filename)
    # Keep the tabs interactive. The six textured pieces, highlights and
    # lower lip are one shared plate underneath all three tab states.
    for key, clip, layers in [
            ('header', header, [486]*6 + [2173, 2174, 2173, 2174, 2175]),
            ('wood', sc.exports['attack_menu_2025'], [menu['background']['id']])]:
        parts = frame_layers(sc, key, clip, layers)
        yield asset(key, draw(parts), dict(clip=clip, layers=layers, bounds=crop(parts)))
    for key, clip, frame, layers in [
            ('active', battle, 0, [2176, 190, 190]),
            ('inactive', battle, 1, [2178, 190, 190]),
            ('battle', battle, 0, [495]),
            ('battle-small', battle, 1, [496]),
            ('single-small', single, 1, [494]),
            ('practice', training, 0, [491]),
            ('practice-small', training, 1, [491]),
            ('card', card, 0, [1352, 1683, 1663, 188, 192, 192, 192, 192]),
            ('troops', fields['troops']['id'], 0, [1686]),
            ('play', fields['button0']['id'], 0, [1528, 1529, 181]),
            ('locked', fields['locked']['id'], 0, [1673, 186]),
            ('list', content, 0, [1686]),
            ('counter', progress, 0, [1553]),
            ('check', progress, 0, [1746]),
            ('divider', divider, 0, [190]),
            ('empty', star, 0, [63]),
            ('star', star, 32, [63, 55]),
            ('gold', resources, 0, [183]),
            ('elixir', resources, 0, [182]),
            ('dark', dark, 0, [45])]:
        image = draw(frame_layers(sc, key, clip, layers, frame))
        yield asset(key, image, dict(clip=clip, frame=frame, layers=layers))
    yield ROOT/'reference/hud/attack-menu-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Attack menu differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
