#!/usr/bin/env python3
"""Read the profile, roster slots, league badges and level plates from the supplied APK."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.static_icon import IconTextures, static_pose
from native_art.static_scene import FrameZeroScene
from native_art.ui_atlas import frame_layers, ui_renderer


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textures={}, assets={}, tables={}, leagues={})

    def table(name):
        data = archive.read('assets/' + name + '.csv')
        meta['tables'][name] = digest(data)
        return decoded_rows(data)

    labels = {r[0]: r[1] for r in table('localization/texts')[2:] if len(r) > 1}
    header = ui.exports['player_profile']
    roster = ui.exports['iphone_player_profile_troop_item_2021']
    tile = ui.exports['troop_bgr_profile']
    slots = placements(ui, header)
    card = placements(ui, tile)
    level = card['lvlbadge']['id']
    meta.update(header={key: slots[key] for key in ['player_name', 'level', 'player_league_badge',
                'score', 'league_name', 'all_time_best', 'attack']}, army=placements(ui, roster),
                tile=card, badgeStates=ui.clip(level)['labels'],
                labels={key.lower(): labels['TID_PLAYER_PROFILE_' + key] for key in
                        ['HEROES', 'TROOPS', 'PETS', 'SPELLS', 'GUARDIANS', 'SIEGE']},
                title=labels['TID_MY_PROFILE_TAB'], armyTitle=labels['TID_ARMY_TAB_ARMY'],
                best=labels['TID_PROFILE_BEST_TROHPIES'], hall=labels['TID_TOWNHALL_LEVEL'])
    require(meta['badgeStates'][:4] == ['troop', 'maxed', 'hero', 'hero_max'], 'Review level plates')
    draw, asset = ui_renderer(archive, ui, meta, 'chief')
    for name, root, layers, frame in [
        ('panel', header, [4508, 4509, 4510], 0),
        ('army', roster, [4508, 4510, 191], 0),
        ('hall', 4216, [230], 0),
        ('league', header, [198, 197], 0),
        ('xp', slots['level']['id'], [451], 0),
        ('stat', slots['attack']['id'], [446, 447], 0),
        ('trophy', slots['legacy_best']['id'], [654], 0),
        ('unit', tile, [6330, 5433], 0),
        ('level', level, [562], 0), ('max', level, [562, 5294], 1),
        ('hero', level, [5173], 2), ('hero-max', level, [5173, 5294], 3),
    ]:
        commands = frame_layers(ui, name, root, layers, frame)
        # Sample the shared trophy from the sheet at 2x for the larger menu emblem.
        scale = 2 if name == 'trophy' else 1
        if scale > 1:
            for _, _, matrix, _ in commands:
                matrix[:2] *= scale
        yield asset(name, draw(commands), dict(clip=root, frame=frame, layers=layers, scale=scale))
    # All six category insets use the same nine-slice symbol.
    insets = frame_layers(ui, 'profile groups', roster, [3834]*6)
    require(len(insets) == 54, 'Review roster frame grids')
    yield asset('inset', draw(insets[:9]), dict(clip=roster, layer=3834, instance=0))

    scene = FrameZeroScene(ui)
    textures = IconTextures(archive, scene, meta)
    league_rows = records(table('logic/leagues'))
    bands = json.loads((ROOT/'reference/leagues/catalog.json').read_text())['leagues']
    by_pixels = {}
    for band in bands:
        name = band['name']
        row, = [r for r in league_rows[name] if r.get('Name')]
        require(int(row['PlacementLimitLow']) == band['trophies'] and
                int(row['PlacementLimitHigh']) == band['until'], 'Review trophy bands for ' + name)
        export = row['LeagueBannerIconNum']
        image, matrix = static_pose(scene, export, textures)
        key = digest(image.tobytes())
        if key not in by_pixels:
            by_pixels[key] = 'league-' + str(len(by_pixels))
            yield asset(by_pixels[key], image, dict(clip=ui.exports[export], export=export))
        entry = dict(label=labels[row['TID']], asset=by_pixels[key], export=export)
        number = placements(ui, ui.exports[export]).get('level')
        if number:
            fields = placements(ui, number['id'])
            badge = fields['lvlbadge']
            x, y, _ = matrix @ [number['x']+badge['x'], number['y']+badge['y'], 1]
            tid, = [k for k in fields if k.startswith('TID_LEAGUE_')]
            entry.update(number=labels[tid], x=round(100*x/image.width, 2),
                         y=round(100*y/image.height, 2))
        meta['leagues'][name] = entry
    for group, names in [
        ('heroes', {'king': 'Barbarian King', 'queen': 'Archer Queen', 'prince': 'Minion Prince',
                    'warden': 'Grand Warden', 'champion': 'Royal Champion', 'duke': 'Dragon Duke'}),
        ('guardians', {'longshot': 'InfernoArtillery', 'smasher': 'MeleeAreaaaa', 'logger': 'Logger'}),
        ('characters', {'trooplauncher': 'Troop Launcher'}),
    ]:
        rows = records(table('logic/' + group))
        for key, name in names.items():
            row = rows[name][0]
            require(row['IconSWF'] == 'sc/ui.sc', 'Review profile icon source')
            export = row['IconExportName'] + ('' if group == 'guardians' else '_profile')
            image, _ = static_pose(scene, export, textures)
            yield asset(key, image, dict(clip=ui.exports[export], export=export))
    yield ROOT/'reference/hud/player-profile-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Player profile differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
