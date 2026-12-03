#!/usr/bin/env python3
"""Bake the pinned campaign terrain, named NPC anchors and Home Village control art."""
import argparse
import base64
from io import BytesIO
import json
import struct
import runpy
from pathlib import PurePosixPath

import numpy as np
from PIL import Image

from native_art.bundle import ROOT, source
from native_art.source_csv import decoded_rows, records
from native_art.sc6 import decode_sctx, require
from native_art.ui_artwork import Artwork
from native_art.deployment_dialog import deployment_dialog_art

PINS = {
    'csv/preview_scenarios.csv': '020e38b78843a9a118e56dff3c4383fa3b61928bcb18e382e5f46513911d0dbd',
    'sc/buildings.sc': 'f73ec949fc070bc03175d6bb3af8b62d8f607094bf2b343c9846a499a35be0ed',
    'sc/buildings_25.sctx': 'c290a82b3940513f16b55dba2305e875d923d4120c5997b6b6908c680ec8ca3d',
    'sc/tutorial_characters.sc': 'e10ee9b2855b7c941376e48b42f0f5994546dc3ee41514fab77e2e86d945d0a9',
    'sc/tutorial_character_neutral.sc': 'dcc1e6f9a4dbeb6aad0eaa45bca1d755c8a5a730affe3523f61fc2647362cfcd',
    'logic/missions.csv': '52fccdac485ce0dcaa65b224260a777dea96e99ccd5ae5233be18da069c05fe5',
    'localization/texts.csv': 'affdf43926df044cb3c09d833b07365aa01ea99985771afa5fa0dd926f36c569',
    'sc/map.sc': 'af632dd7b21fec37763ce3d9700c4df65babcdbd8f67804311ff79694daaec02',
    'sc/ui.sc': '200abb4f7e79b0cc78b829e891b644d21653168ec4892dc864cb6d81c30109b0',
    'sc/hud.sc': '05c4a1f5892e7d97e6e4a4c46eb24bbd14db5b9e9ca0fc8a30f5ec1cf2a373da',
}




def result_star_strip(ui):
    """Retain the 14 source frames, including the additive glints; CSS advances a fresh result."""
    star = 5975
    clip = ui.scene.clip(star)
    require(len(clip['frames']) == 14 and clip['fps'] == 24, 'Result star timeline changed')
    size = 400
    defs = []
    for shape in sorted(set(clip['children'])):
        draws = list(ui.scene.draw_list(shape, 0))
        xy = np.concatenate([v[:, :2] @ m[:2, :2].T + m[:2, 2] for _, v, m, _ in draws])
        x, y = np.floor(xy.min(0)).astype(int)
        bitmap = ui.sprite(draws)
        stream = BytesIO()
        bitmap.save(stream, 'WEBP', lossless=True)
        encoded = base64.b64encode(stream.getvalue()).decode()
        defs.append(f'<image id="s{shape}" x="{x}" y="{y}" width="{bitmap.width}" height="{bitmap.height}" href="data:image/webp;base64,{encoded}"/>')
    frames = []
    for frame in range(14):
        pieces = []
        for part in ui.scene.instances(star, frame):
            mul, add = part['color']
            require(np.allclose(mul[:3], 1) and np.allclose(add, 0) and part['blend'] in (0, 8),
                    'Unexpected star tint or blend')
            a, c, tx, b, d, ty = part['matrix'][:2].ravel()
            transform = ' '.join(f'{v:.5f}' for v in (a, b, c, d, tx, ty))
            blend = ' style="mix-blend-mode:plus-lighter"' if part['blend'] else ''
            pieces.append(f'<use href="#s{part["id"]}" transform="matrix({transform})" opacity="{mul[3]:.5f}"{blend}/>')
        frames.append(f'<svg x="{frame * size}" width="{size}" height="{size}" viewBox="-200 -200 400 400">{"".join(pieces)}</svg>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{14 * size}" height="{size}"><defs>'
            + ''.join(defs) + '</defs>' + ''.join(frames) + '</svg>').encode()

def replay_star_strip(ui):
    """Keep the inactive tint and all seven award poses of the replay's smaller star."""
    clip = ui.scene.clip(5765)
    require(clip['children'] == [5178] and len(clip['frames']) == 8 and clip['fps'] == 24,
            'Replay star timeline changed')
    tile = 80  # 40 source units at twice the resolution for tablets.
    strip = Image.new('RGBA', (8 * tile, tile))
    for i in range(8):
        frame = Image.new('RGBA', (tile, tile))
        draws = []
        for texture, vertices, matrix, color in ui.scene.draw_list(5765, i):
            transform = matrix.copy()
            transform[:2] *= 2
            draws.append((texture, vertices, transform, color))
        ui.paint(frame, draws, (-tile // 2, -tile // 2))
        strip.paste(frame, (i * tile, 0))
    return strip

def preview_mesh(graph):
    """Render the same packed mesh and texture coordinates the game loads."""
    sampler = runpy.run_path(str(ROOT / 'scripts/import-native-cannon.py'))['poses']
    compose = runpy.run_path(str(ROOT / 'scripts/native-tesla-gpu-fixtures.py'))['compose']
    # The web mesh stores normalized UVs. The source sampler uses unsigned 16-bit UVs.
    for parts in graph['shapes'].values():
        for _, vertices in parts:
            for i in range(0, len(vertices), 4):
                vertices[i + 2] *= 65535
                vertices[i + 3] *= 65535
    textures = {int(k): np.asarray(Image.open(ROOT / 'public' / t['path']).convert('RGBA')) / 255
                for k, t in graph['textures'].items()}

    def image(parts, size):
        rgba = compose(parts, textures, size)
        rgba[:, :, :3] /= np.where(rgba[:, :, 3:4] > 0, rgba[:, :, 3:4], 1)
        return Image.fromarray(np.round(rgba.clip(0, 1) * 255).astype('uint8'))
    return sampler, image


def barbarian_preview_strip():
    data = json.loads((ROOT / 'public/assets/troops-native/swordsman/graph.json').read_text())
    graph = data['scenes']['chr_barbarian']
    poses, image = preview_mesh(graph)
    root = np.array([[1.4, 0, 54], [0, 1.4, 68], [0, 0, 1]])
    frames = []
    for state, count in [('walk', 16), ('attack', 22)]:
        name = data['levels'][0]['states'][state]['exports'][0]
        clip = graph['clips'][str(graph['exports'][name])]
        require(clip['fps'] == 24 and len(clip['timeline']) == count, 'Changed preview troop timing')
        for phase in range(count):
            frames.append(image(poses(graph, name, phase, root=root), 110))
    bounds = [frame.getbbox() for frame in frames]
    crop = (min(b[0] for b in bounds), min(b[1] for b in bounds),
            max(b[2] for b in bounds), max(b[3] for b in bounds))
    w, h = crop[2] - crop[0], crop[3] - crop[1]
    strip = Image.new('RGBA', (w * len(frames), h))
    for i, frame in enumerate(frames):
        strip.paste(frame.crop(crop), (w * i, 0))
    return strip


def cannon_preview_sheet():
    """Aim each installed Cannon barrel at the demonstration troops."""
    graph = json.loads((ROOT / 'reference/cannon/runtime.json').read_text())
    levels = json.loads((ROOT / 'reference/cannon/native.json').read_text())['buildings']['Cannon']
    poses, image = preview_mesh(graph)
    cell_w, cell_h = 220, 188
    sheet = Image.new('RGBA', (cell_w * 7, cell_h * 6))
    root = np.array([[1, 0, 106], [0, 1, 30], [0, 0, 1]])
    row = {}
    for index, changes in enumerate(levels):
        row.update(changes)
        modes = [(index, row['ExportName'], 45)]
        if index >= 6:
            modes.append((index + 15, row['AlternateExportName'], 45))
        if index == 12:
            # Extra pose in a spare cell for the photographed level 13 upgrade preview.
            modes.append((36, row['AlternateExportName'], 60))
        for slot, name, facing in modes:
            art = poses(graph, row['ExportNameBase'], root=root)
            art += poses(graph, name, controls={'turret': facing, 'gearup': False}, root=root)
            frame = image(art, cell_w)
            x1, y1, x2, y2 = frame.getbbox()
            require(0 < x1 < x2 < cell_w and 0 < y1 < y2 < cell_h, 'Clipped Cannon preview')
            sheet.paste(frame.crop((0, 0, cell_w, cell_h)), (slot % 7 * cell_w, slot // 7 * cell_h))
    return sheet


def export_cannon_info(ui, asset, save):
    """Export nine-slice faces and the two page glyphs used by info_screen_new."""
    scene = ui.scene
    grids = scene.ds.vector(scene.ds.ref(0), 3, 16)
    rules = ['/* Authored border cuts for info_screen_new. */', '.native-info-window {']
    for name, clip in [('shell', 8008), ('header', 3841), ('field', 11433), ('well', 11149),
                       ('stat', 11238), ('price', 7301), ('item', 11422)]:
        f, t = scene.clips[clip]
        children = f.values(t, 5, 'H')
        require(f.field(t, 11) and len(children) == 1 and children[0] in scene.shapes,
                f'Unexpected Info scaling grid: {name}')
        draws = list(scene.draw_list(children[0], 0))
        xy = np.concatenate([v[:, :2] @ m[:2, :2].T + m[:2, 2] for _, v, m, _ in draws])
        x, y = np.floor(xy.min(0))
        r, b = np.ceil(xy.max(0))
        l1, t1, r1, b1 = struct.unpack('<4f', scene.ds.span(grids[f.scalar(t, 11)], 16))
        cuts = [int(t1 - y), int(r - r1), int(b - b1), int(l1 - x)]
        require(min(cuts) >= 0, f'Invalid Info border cuts: {name}')
        asset(f'info-{name}', ui.sprite(draws))
        rules.append(f"  --face-{name}: url('/assets/hud-native/info-{name}.webp') " +
                     ' '.join(map(str, cuts)) + ' fill;')
    save('src/ui/cannon-info-faces.css', ('\n'.join(rules + ['}', ''])).encode())
    for name, export in [('hp', 'info_icon_hp'), ('damage', 'info_icon_damage'), ('burst', 'info_icon_burst_amount')]:
        asset(f'info-{name}', ui.sprite(scene.draw_list(scene.exports[export], 0)))
    pages = scene.exports['page_icons']
    for name, label in [('sword', 'info_stats_02'), ('bars', 'info_text')]:
        frame = scene.clip(pages)['labels'].index(label)
        art = [p for p in scene.instances(pages, frame) if p['id'] not in scene.textfields]
        require(len(art) == 1, 'Unexpected Info page glyph')
        asset(f'info-{name}', ui.sprite(scene.draw_list(art[0]['id'], 0)))
    asset('info-cannons', cannon_preview_sheet())
    asset('info-barbarian', barbarian_preview_strip())
    buildings = Artwork('sc/buildings.sc', PINS)
    draws = list(buildings.scene.draw_list(buildings.scene.exports['tombstone'], 0))
    require({draw[0] for draw in draws} == {25}, 'Tombstone atlas changed')
    buildings.textures[25] = np.asarray(decode_sctx(source('sc/buildings_25.sctx', PINS)), dtype=np.float32) / 255
    asset('info-tombstone', buildings.sprite(draws))
    scenario_path = 'csv/preview_scenarios.csv'
    rows = records(decoded_rows(source(scenario_path, PINS)))
    scenarios = {}
    for name in ('CannonLowLevel', 'Defense'):
        first = rows[name][0]
        require(first['Buildings'] == '<selected>' and all(r['Character'] == 'Barbarian' for r in rows[name]),
                'Cannon demonstration changed')
        scenarios[name] = dict(building=[int(first['BuildingX']), int(first['BuildingY'])],
                               camera=[int(first[k]) for k in ('CameraScale', 'CameraOffsetX', 'CameraOffsetY')],
                               troops=[dict(tile=[int(r['CharacterX']), int(r['CharacterY'])],
                                           timeMs=int(r['CharacterTimeMS'])) for r in rows[name]])
    data = dict(source=scenario_path, sha256=PINS[scenario_path], scenarios=scenarios)
    save('reference/hud/cannon-demonstrations.json', (json.dumps(data, indent=2) + '\n').encode())
    # The preview field uses unobstructed turf from the pinned Classic Home scenery.
    asset('info-grass', Image.open(ROOT / 'public/assets/environment/classic-home.webp').crop((828, 622, 1020, 854)))



def export_wallet(ui, asset, save):
    """Pack the original 200 balance states, from full to empty, into a 10 by 20 sheet."""
    # Gold gloss and the Elixir gloss end caps use atlas 0. The middle of the
    # Elixir gloss uses atlas 1. Both store premultiplied white at partial alpha.
    pages = {next(ui.scene.draw_list(shape, 0))[0] for shape in (21574, 21576, 21577)}
    ui = ui.with_straight_alpha(pages)
    for name, clip, width, origin in [
        ('gold', 22740, 229, (-115, -16)),
        ('elixir', 22747, 229, (-115, -16)),
        ('dark', 22745, 169, (-56, -16)),
    ]:
        require(len(ui.scene.clip(clip)['frames']) == 200, 'Resource meter timeline changed')
        sheet = Image.new('RGBA', (10 * width, 20 * 32))
        for frame in range(200):
            tile = Image.new('RGBA', (width, 32))
            for p in ui.scene.instances(clip, frame):
                draw = ui.scene.draw_list(p['id'], p['frame'], p['matrix'], p['color'])
                if p['blend'] == 0:
                    ui.paint(tile, draw, origin)
                else:
                    require(p['blend'] == 8 and p['id'] == 21573, 'Unexpected meter blend')
                    glint = Image.new('RGBA', tile.size)
                    ui.paint(glint, draw, origin)
                    # Source Flash Add blends the moving glint in premultiplied color.
                    dest, src = (np.asarray(im, dtype=np.float32) / 255 for im in (tile, glint))
                    alpha = np.minimum(1, dest[:, :, 3:] + src[:, :, 3:])
                    rgb = dest[:, :, :3] * dest[:, :, 3:] + src[:, :, :3] * src[:, :, 3:]
                    color = np.minimum(1, rgb / np.maximum(alpha, 1 / 255))
                    tile = Image.fromarray(np.rint(np.concatenate((color, alpha), axis=2) * 255).astype(np.uint8))
            sheet.paste(tile, (frame % 10 * width, frame // 10 * 32))
        asset('wallet-' + name, sheet)
    asset('wallet-gems', ui.sprite(ui.scene.draw_list(22726, 0)))
    asset('wallet-plus', ui.sprite(ui.layers(22753, {21564})))
    # Animate only the credited icon. Its hit area and the text remain stationary.
    css = ['/* Generated from the four ui.sc resource gain clips. */']
    for name, clip in [('gold', 22741), ('elixir', 22748), ('dark', 22746), ('gems', 22752)]:
        timeline = ui.scene.clip(clip)
        require(timeline['fps'] == 60 and len(timeline['frames']) == 25, 'Resource gain timeline changed')
        css.append('@keyframes wallet-' + name + '-gain {')
        for f in range(25):
            icon = next(p for p in ui.scene.instances(clip, f) if p['name'] == 'icon')
            m = icon['matrix']
            if f == 0:
                base = m[:2, 2]
                xy = np.concatenate([v[:, :2] @ t[:2, :2].T + t[:2, 2]
                                     for _, v, t, _ in ui.scene.draw_list(icon['id'], 0)])
                low = np.floor(xy.min(0))
                size = np.ceil(xy.max(0)) - low
            scale = m[0, 0]
            require(abs(scale - m[1, 1]) < .001 and not m[0, 1] and not m[1, 0], 'Unexpected icon transform')
            dx, dy = 100 * (m[:2, 2] - base + (scale - 1) * low) / size
            css.append(f'  {4*f}% {{ transform: translate({dx:.3f}%, {dy:.3f}%) scale({scale:.5f}); }}')
        css.append('}')
    save('src/ui/wallet-motion.css', ('\n'.join(css) + '\n').encode())



def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check

    def save(path, data):
        target = ROOT / path
        if check:
            require(target.read_bytes() == data, f'UI export differs: {path}')
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)

    def asset(name, image):
        stream = BytesIO()
        image.save(stream, format='WEBP', quality=94, method=6, lossless=name[:4] != 'map-')
        save(f'public/assets/hud-native/{name}.webp', stream.getvalue())

    missions = decoded_rows(source('logic/missions.csv', PINS))
    ordered = records(missions)
    phases = {
        'step1 cannon': ['greeting', 'village', 'goblin', 'shop', 'place', 'finish'],
        'step2 defend': ['defend', 'thanks', 'repair'],
        'step3 first attack': ['payback'],
        'step4 second builder': ['builderWelcome', 'builderShop'],
        'step5 elixir pump': ['collectorWelcome', 'collectorShop'],
        'step6 elixir storage': ['elixirWelcome', 'elixirShop'],
        'step7 gold storage': ['goldWelcome', 'goldShop', 'goldGoblin'],
        'step8 barrack': ['barracksShop'],
        'step9 train warriors': ['trainWarriors'],
        'step10 second attack': ['goblinForest'],
        'step11 change name': ['nameChief'],
        'step12 upgrade town hall': ['upgradeHall', 'hallComplete'],
        'step13 show builder menu': ['builderAdvice'],
    }
    for phase, names in phases.items():
        require(sum(bool(row.get('TutorialText')) for row in ordered[phase]) == len(names), f'Opening mission changed: {phase}')
    lines = [row for phase in phases for row in ordered[phase] if row.get('TutorialText')]
    keys = [name for names in phases.values() for name in names][3:]
    english = dict(decoded_rows(source('localization/texts.csv', PINS))[2:])
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    client_pins = {row['path']: row['sha256'] for row in manifest['files']}

    def audio(path):
        target = f'assets/audio/opening/{PurePosixPath(path).name}'
        save(f'public/{target}', source(path, client_pins))
        return target

    intro = []
    seen = set()
    music = None
    for line in lines:
        character = line['TutorialCharacter']
        if character not in seen:
            art = Artwork(line['CharacterSWF'], PINS)
            portrait = art.sprite(art.scene.draw_list(art.scene.exports[character], 0))
            portrait.thumbnail((420, 520), Image.Resampling.LANCZOS)
            asset(character, portrait)
            seen.add(character)
        if line.get('TutorialMusic'):
            track = line['TutorialMusic']
            music = 'assets/audio/music/home_music_part_1.ogg' if track == 'music/home_music_part_1.ogg' else audio(track)
        intro.append(dict(character=character, text=english[line['TutorialText']],
                          sound=audio(line['TutorialSound']), music=music,
                          right=line.get('RightAlignTextBox') == 'TRUE'))
    save('reference/hud/opening.json', (json.dumps(intro[:3], indent=2) + '\n').encode())
    prompts = dict(zip(keys, intro[3:]))
    for key, row in zip(keys, lines[3:]):
        if row.get('ButtonText'):
            prompts[key]['button'] = english[row['ButtonText']]
        if row.get('Delay'):
            prompts[key]['delayMs'] = int(row['Delay'])
    defend = ordered['step2 defend'][0]
    catalog = json.loads((ROOT / 'reference/campaign/catalog.json').read_text())['stages']
    npc = next(row['nativeRows'][0] for row in catalog if row['nativeRows'][0]['Name'] == defend['DefendNPC'])
    require(npc['UnitType'] == 'Tutorial Goblin' and defend['RewardTroop'] == 'Wizard',
            'Opening troop identities changed')
    troop_rows = records(decoded_rows(source('logic/characters.csv', client_pins)))
    goblin = troop_rows[npc['UnitType']][0]
    require(goblin['Animation'] == 'Goblin' and goblin['DisableProduction'] == 'TRUE',
            'Tutorial defender identity changed')
    storage_rewards = {row['RewardResource'].lower(): int(row['RewardResourceCount']) for row in
                       (ordered['step6 elixir storage'][0], ordered['step7 gold storage'][0])}
    finish_rewards = {row['RewardResource'].lower(): int(row['RewardResourceCount']) for row in
                      (ordered['step11 change name'][0], ordered['step12 upgrade town hall'][0])}
    gameplay = dict(prompts=prompts, storageRewards=storage_rewards, finishRewards=finish_rewards,
                    trainingGoal=int(ordered['step9 train warriors'][0]['TrainTroops']), goblins=int(npc['UnitCount']), wizards=int(defend['RewardTroopCount']),
                    tutorialGoblin=dict(hp=int(goblin['Hitpoints']), speed=int(goblin['Speed']) / 100),
                    finishLabel=english['TID_BUTTON_SPEEDUP'], cancelLabel=english['TID_BUTTON_CANCEL'])
    save('reference/hud/opening-gameplay.json', (json.dumps(gameplay, indent=2) + '\n').encode())

    art = Artwork('sc/map.sc', PINS)
    sc = art.scene
    world = Image.new('RGBA', (512, 7680))
    anchors = {}
    landmarks = []
    for p in sc.instances(sc.exports['map'], 0):
        if p['id'] == 1938:  # Land, sea, coast and decorations behind the route.
            for layer in sc.instances(p['id'], 0):
                if layer['id'] in sc.shapes:
                    art.paint(world, sc.draw_list(layer['id'], 0, p['matrix'] @ layer['matrix'], layer['color']))
                elif layer['name'].startswith('TID_MAP_LOCATION_'):
                    field = sc.text_field(layer['id'])
                    matrix = p['matrix'] @ layer['matrix']
                    left, top, right, _ = field['bounds']
                    x, y, _ = matrix @ [(left + right) / 2, top, 1]
                    require(field['align'] == 2 and field['fontColor'] == 0xffa27c5b,
                            'Map landmark typography changed')
                    landmarks.append(dict(name=english[layer['name']], x=round(x, 2), y=round(y, 2),
                                          size=field['fontSize']))
        elif p['id'] == 382:  # One source-placed dot of the trail.
            art.paint(world, sc.draw_list(p['id'], 0, p['matrix'], p['color']))
        elif p['name'].startswith('npc'):
            anchors[p['name']] = p['matrix'][:2, 2].round(2).tolist()
    catalog = json.loads((ROOT / 'reference/campaign/catalog.json').read_text())['stages']
    points = {str(row['stage']): anchors[row['nativeRows'][0]['MapInstanceName']]
              for row in catalog if row['family'] == 'goblin'}
    require(len(points) == len(anchors) == 90, 'Native campaign anchors differ')
    require(len(landmarks) == 26, 'Native landmark placements differ')
    save('reference/campaign/map-landmarks.json', (json.dumps(landmarks, indent=2) + '\n').encode())
    save('reference/campaign/map-points.json', (json.dumps(points, indent=2) + '\n').encode())
    for y in range(0, world.height, 512):
        asset(f'map-{y // 512}', world.crop((0, y, 512, y + 512)))
    asset('village-open', art.sprite(art.layers(sc.exports['active_hotspot'], {383, 386})))
    asset('village-locked', art.sprite(art.layers(sc.exports['locked_hotspot'], {391, 392})))

    # Runtime marker states are separate exports. The selected village supplies its own
    # Attack face and the three source stars use frame 0 for empty and frame 1 for earned.
    asset('village-inactive', art.sprite(art.layers(sc.exports['inactive_hotspot'], {383})))
    asset('village-locked-selected', art.sprite(art.layers(sc.exports['locked_hotspot_selected'], {384, 185})))
    for name, shape in [('map-attack', 313), ('map-tab-multiplayer', 469),
                        ('map-tab-single', 467), ('map-tab-practice', 465),
                        ('map-tab-active', 464), ('map-tab-idle', 466)]:
        asset(name, art.sprite(sc.draw_list(shape, 0)))
    for name, frame in [('map-star-empty', 0), ('map-star-earned', 1)]:
        asset(name, art.sprite(sc.draw_list(1941, frame)))

    # Keep every frame in the same coordinate system so the worker's feet stay planted.
    worker = Artwork('sc/chr_worker.sc', client_pins)
    worker.textures[0] = np.asarray(decode_sctx(source('sc/chr_worker_0.sctx', client_pins)), dtype=np.float32) / 255
    hammer = worker.scene.exports['worker_build1_1']
    clip = worker.scene.clip(hammer)
    require(len(clip['frames']) == 18 and clip['fps'] == 24, 'Worker hammer cycle changed')
    atlas = Image.new('RGBA', (64 * 6, 64 * 3))
    for frame in range(18):
        pose = Image.new('RGBA', (64, 64))
        worker.paint(pose, worker.scene.draw_list(hammer, frame), (-32, -52))
        box = pose.getbbox()
        require(box and box[0] > 0 and box[1] > 0 and box[2] < 64 and box[3] < 64, 'Worker frame clipped')
        atlas.paste(pose, ((frame % 6) * 64, (frame // 6) * 64))
    asset('build-worker', atlas)

    ui = Artwork('sc/ui.sc', PINS)
    export_cannon_info(ui, asset, save)
    # The source Info and Upgrade clips share their plate. The price, currency
    # and localized label are separate children populated by the live HUD.
    for name, emblem in [('info', 21670), ('upgrade', 21630), ('gearup', 21593)]:
        clip = ui.scene.exports[f'iphone_buildingbutton_{name}']
        asset(f'building-{name}', ui.sprite(ui.layers(clip, {8635, emblem})))
    export_wallet(ui, asset, save)
    for name, clip in [('chief-form', ui.scene.exports['name_popup']), ('hall-upgrade', 16563), ('hall-timer', 16567)]:
        artwork = {p['id'] for p in ui.scene.instances(clip, 0) if not p['name'] and
                   (p['id'] in ui.scene.shapes or p['id'] in ui.scene.clips)}
        asset(name, ui.sprite(ui.layers(clip, artwork)))
    # ui_top_left.player_profile_info.icon also has a dynamic level text field.
    profile = list(ui.layers(23177, {21763}))
    icon = next(p for p in ui.scene.instances(23177, 0) if p['name'] == 'icon')
    for texture, vertices, matrix, color in ui.layers(icon['id'], {14605}):
        profile.append((texture, vertices, icon['matrix'] @ matrix, color))
    asset('chief-level', ui.sprite(profile))
    for name, layers in [('chief-xp-base', {21736}), ('chief-xp-fill', {21570, 21571, 21572}),
                         ('chief-xp-shine', {21576, 21577})]:
        asset(name, ui.sprite(ui.layers(23152, layers)))
    asset('builder-counter', ui.sprite(ui.layers(23142, {21562, 21563, 23139})))
    asset('builder-counter-info', ui.sprite(ui.layers(22730, {19628})))
    asset('builder-bubble', ui.sprite(ui.scene.draw_list(ui.scene.exports['infobubble_builder'], 0)))
    asset('chief-done', ui.sprite(ui.layers(16770, {14330})))
    asset('hall-close', ui.sprite(ui.layers(12325, {11801})))
    form_labels = {key: english[tid] for key, tid in {
        'title': 'TID_GIVE_NAME_TITLE', 'done': 'TID_BUTTON_DONE', 'hint': 'TID_NAME_INSTRUCTIONS',
        'short': 'TID_NAME_TOO_SHORT', 'invalid': 'TID_INVALID_NAME',
        'upgrade': 'TID_POPUP_UPGRADE_TITLE', 'time': 'TID_UPGRADE_TIME', 'unlocks': 'TID_UNLOCK_BUILDING_MULTIPLE',
        'idle': 'TID_INFOBUBBLE_BUILDER_NOT_INPROGRESS',
    }.items()}
    save('reference/hud/opening-forms.json', (json.dumps(form_labels, indent=2) + '\n').encode())
    for name, id_ in [('gold', 22711), ('elixir', 22712), ('dark', 22710), ('gems', 22750),
                      ('shop-plate', 8738), ('victory-star', ui.scene.exports['victory_rating_star'])]:
        asset(name, ui.sprite(ui.scene.draw_list(id_, 0)))
    # Fixed layers of end_of_battle_screen, apart from the labels and dynamic totals.
    for name, id_ in [('result-ribbon', 5176), ('empty-star', 5177),
                      ('result-backdrop', 5196), ('result-grass', 5200)]:
        sprite = ui.sprite(ui.scene.draw_list(id_, 0))
        sprite.thumbnail((1024, 768), Image.Resampling.LANCZOS)
        asset(name, sprite)
    for name, shape in [('glow', 5174), ('rule', 5185), ('gold', 5186),
                        ('elixir', 5187), ('dark', 5188), ('trophy', 5189)]:
        draws = list(ui.scene.draw_list(shape, 0))
        # Dark Elixir and trophies share a shape with the horizontal separator.
        if name in ('dark', 'trophy'):
            require(len(draws) == 2, 'Unexpected result row artwork')
            draws = draws[1:]
        asset(f'result-{name}', ui.sprite(draws))
    save('public/assets/hud-native/result-star-frames.svg', result_star_strip(ui))
    # end_of_replay_screen uses small resource icons with different artwork from an ordinary result.
    for name, shape in [('gold', 517), ('elixir', 516), ('dark', 515)]:
        asset(f'replay-{name}', ui.sprite(ui.scene.draw_list(shape, 0)))
    asset('replay-star-frames', replay_star_strip(ui))
    pause_clip = ui.scene.exports['button_replay_pause']
    speed_clip = ui.scene.exports['button_replay_speed']
    play, pause = (next(p['id'] for p in ui.scene.instances(pause_clip, 0) if p['name'] == name)
                   for name in ('play_icon', 'pause_icon'))
    for name, clip, layers in [('play', pause_clip, {5326, play}), ('pause', pause_clip, {5326, pause}),
                               ('speed', speed_clip, {5326})]:
        asset(f'replay-{name}', ui.sprite(ui.layers(clip, layers)))
    asset('result-home', ui.sprite(ui.layers(5741, {98, 99})))
    asset('result-play-again', ui.sprite(ui.layers(5782, {5213, 5214})))
    deployment_dialog_art(ui, asset)
    setting_item = ui.scene.exports['adv_settings_item']
    setting_parts = {p['name']: p['id'] for p in ui.scene.instances(setting_item, 0)}
    asset('advanced-setting-row', ui.sprite(ui.scene.draw_list(setting_parts['GameCenterBg'], 0)))
    setting_button = setting_parts['button0']
    require(ui.scene.clip(setting_button)['labels'] == ['active', 'inactive'], 'Unexpected setting toggle frames')
    for frame, name in enumerate(['advanced-setting-button', 'advanced-setting-off']):
        face, = [p for p in ui.scene.instances(setting_button, frame) if not p['name']]
        asset(name, ui.sprite(ui.scene.draw_list(face['id'], 0, face['matrix'], face['color'])))
    asset('advanced-setting-info', ui.sprite(ui.layers(setting_parts['info_button'], {5195})))
    save('reference/hud/raid-placement.json', (json.dumps({
        'invalid': english['TID_INVALID_PLACEMENT'], 'hint': english['TID_PLACEMENT_HINT'],
    }, indent=2) + '\n').encode())
    save('reference/hud/deployment-settings.json', (json.dumps({name: english[key] for name, key in {
        'more': 'TID_ADVANCED_SETTINGS', 'size': 'TID_SETTING_DEPLOYMENT_BAR_SIZE',
        'on': 'TID_SETTINGS_ON', 'off': 'TID_SETTINGS_OFF', 'reset': 'TID_BUTTONS_SETTINGS_RESET',
        'adjust': 'TID_SETTING_DEPLOYMENT_BAR_SIZE_BUTTON', 'rows': 'TID_SETTINGS_2_ROW_DEPLOYMENT_BAR',
        'rowsInfo': 'TID_SETTINGS_2_ROW_DEPLOYMENT_BAR_INFO',
    }.items()}, indent=2) + '\n').encode())
    save('reference/hud/raid-result.json', (json.dumps({name: english[key] for name, key in {
        'home': 'TID_BUTTON_HOME', 'victory': 'TID_VICTORY', 'defeat': 'TID_DEFEAT',
        'total': 'TID_TOTAL_DAMAGE', 'loot': 'TID_WHAT_YOU_GOT', 'used': 'TID_TROOPS_USED',
        'attacker': 'TID_HUD_ATTACKER', 'defender': 'TID_HUD_DEFENDER',
        'gained': 'TID_LOOT_GAINED', 'available': 'TID_AVAILABLE_LOOT',
        'replayTime': 'TID_REPLAY_TIME', 'replay': 'TID_REPLAY_REPLAY', 'troopsAvailable': 'TID_AVAILABLE_TROOPS',
    }.items()}, indent=2) + '\n').encode())
    # The speech bubble grows in from zero scale. Bake the source face at its resting size.
    asset('speech-left', ui.sprite(ui.layers(21293, {21193, 14791})))
    asset('speech-right', ui.sprite(ui.layers(21289, {21191, 14791})))
    for name in ['button_accept', 'button_cancel', 'move_arrow_up_left', 'move_arrow_up_right',
                 'move_arrow_down_left', 'move_arrow_down_right']:
        asset('place-' + name, ui.sprite(ui.scene.draw_list(ui.scene.exports[name], 0)))
    asset('place-pointer', ui.sprite(ui.layers(ui.scene.exports['tutorial_arrow'], {21269})))
    for name, clip, children in [
            ('build-finish', 'buildingbutton_speed_up', {21659, 21660}),
            ('build-cancel', 'buildingbutton_cancel', {8635, 10746}),
            ('build-pointer', 'tutorial_arrow45', {21269})]:
        asset(name, ui.sprite(ui.layers(ui.scene.exports[clip], children)))
    asset('speech-action-right', ui.sprite(ui.layers(21279, {21186, 14791})))
    asset('speech-action-left', ui.sprite(ui.layers(21283, {21188, 14791})))
    asset('speech-action-button', ui.sprite(ui.layers(21276, {21185})))
    asset('edit', ui.sprite(ui.layers(23256, {21519, 21789})))
    asset('battle-log', ui.sprite(ui.layers(23166, {21682, 23154})))
    hud = Artwork('sc/hud.sc', PINS)
    asset('train', hud.sprite(hud.scene.draw_list(184, 0)))


if __name__ == '__main__':
    main()
