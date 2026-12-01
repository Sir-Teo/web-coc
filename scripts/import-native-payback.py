#!/usr/bin/env python3
"""Export the first Goblin battlefield, troop controls and the three-Wizard tap demonstration."""
import argparse
from io import BytesIO
import json
import numpy as np
from PIL import Image, ImageChops

from native_art.bundle import ROOT, source
from native_art.scene_graph import capture_graph, crop_textures, graph_draws
from native_art.sc6 import decode_sctx, rasterize, require
from native_art.source_csv import animation_blocks, decoded_rows, records
from native_art.ui_artwork import Artwork


def resident_sheet(pins):
    """Bake just the six ground clips with the same foot origin, including the painted shadows."""
    goblin = records(decoded_rows(source('logic/characters.csv', pins)))['Goblin'][0]
    events = animation_blocks(decoded_rows(source('csv/animations.csv', pins)))[goblin['Animation']]['rows']
    walk, idle = [next(event for event in events if event['Name'] == name) for name in ('walk', 'idle')]
    require(walk['SWF'] == idle['SWF'], 'Goblin locomotion scene changed')
    scene = Artwork(walk['SWF'], pins).scene
    bounds, scale = [-20, -32, 20, 8], 2
    cell = 40 * scale
    atlas = Image.new('RGBA', (16 * cell, 6 * cell))
    textures, clips = {}, {}
    for state, event in enumerate((walk, idle)):
        frames = 16 if state == 0 else 10
        clips[event['Name']] = dict(export=event['ExportName'], firstRow=3 * state, frames=frames)
        for direction in range(3):
            node = scene.exports[f"{event['ExportName']}_{direction + 1}"]
            clip = scene.clip(node)
            require(len(clip['frames']) == frames and clip['fps'] == 24, 'Goblin stride changed')
            for frame in range(frames):
                draws = list(scene.draw_list(node, frame))
                for page, vertices, matrix, _ in draws:
                    xy = vertices[:, :2] @ matrix[:2, :2].T + matrix[:2, 2]
                    require((xy.min(0) >= bounds[:2]).all() and (xy.max(0) <= bounds[2:]).all(),
                            'Clipped Goblin resident')
                    if page not in textures:
                        path = 'sc/' + scene.textures[page]['external']
                        textures[page] = np.asarray(decode_sctx(source(path, pins)), dtype=float) / 255
                scaled = [(t, v, np.diag([scale, scale, 1]) @ m, c) for t, v, m, c in draws]
                sprite = rasterize(scaled, textures, [value * scale for value in bounds])
                atlas.paste(sprite, (cell * frame, cell * (3 * state + direction)))
    return atlas, dict(scene=walk['SWF'], bounds=bounds, scale=scale, columns=16, fps=24,
                       speed=float(goblin['Speed']) / 100, clips=clips)


def damage_panel(ui, image):
    """Use the translucent plate and eight star poses from the Overall Damage control."""
    scene = ui.scene
    parts = {part['name']: part for part in scene.instances(scene.exports['overall_damage'], 0)}
    plate, first = parts[''], parts['star1']
    node = first['id']
    poses = scene.clip(node)
    require(len(poses['frames']) == 8 and poses['fps'] == 24, 'Overall Damage star reveal changed')
    plate_draws = list(scene.draw_list(plate['id'], 0, plate['matrix'], plate['color']))
    pages = {draw[0] for draw in plate_draws}
    for frame in range(8):
        pages.update(draw[0] for draw in scene.draw_list(node, frame))
    artwork = ui.with_straight_alpha(pages)
    image('damage', artwork.sprite(scene.draw_list(plate['id'], 0)))
    bounds = [-20, -20, 20, 20]
    scale = 3
    cell = 40 * scale
    sheet = Image.new('RGBA', (8 * cell, cell))
    for frame in range(8):
        draws = scene.draw_list(node, frame, np.diag([scale, scale, 1]))
        sheet.paste(rasterize(draws, artwork.textures, [v * scale for v in bounds]), (frame * cell, 0))
    image('damage-stars', sheet)
    xy = np.concatenate([v[:, :2] @ m[:2, :2].T + m[:2, 2] for _, v, m, _ in plate_draws])
    low, high = xy.min(0), xy.max(0)
    anchors = []
    for name in ('star1', 'star2', 'star3'):
        part = parts[name]
        require(part['id'] == node, 'Different damage stars in one control')
        anchors.append([round(float(v), 3) for v in 100 * (part['matrix'][:2, 2] - low) / (high - low)])
    return dict(frames=len(poses['frames']), fps=poses['fps'], anchors=anchors,
                width=round(float(4000 / (high - low)[0]), 3), height=round(float(4000 / (high - low)[1]), 3))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    pins = {row['path']: row['sha256'] for row in manifest['files']}

    def save(name, data):
        path = ROOT / name
        if check:
            require(path.read_bytes() == data, f'Payback export changed: {name}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)

    def image(name, art, lossless=True):
        buf = BytesIO()
        art.save(buf, format='WEBP', lossless=lossless, quality=91, method=6)
        save('public/assets/payback/' + name + '.webp', buf.getvalue())

    def record(path, data):
        save(path, (json.dumps(data, separators=(',', ':')) + '\n').encode())

    row = records(decoded_rows(source('logic/village_backgrounds.csv', pins)))['NPCDefault'][0]
    art = Artwork(row['SWF'], pins)
    root = art.scene.exports[row['Foreground']]
    crop = [-1280, -900, 1280, 1148]
    field = Image.new('RGBA', (2560, 2048))
    def paint(canvas, node, matrix, tint):
        if node in art.scene.shapes:
            art.paint(canvas, art.scene.draw_list(node, 0, matrix, tint), crop[:2])
            return
        for part in art.scene.instances(node, 0):
            color = part['color']
            child_tint = (tint[0] * color[0], tint[1] + tint[0] * color[1])
            transform = matrix @ part['matrix']
            if part['blend'] == 0:
                paint(canvas, part['id'], transform, child_tint)
                continue
            require(part['blend'] in (4, 8), 'Unexpected NPC scenery blend')
            layer = Image.new('RGBA', field.size)
            paint(layer, part['id'], transform, child_tint)
            bounds = layer.getbbox()
            if bounds:
                patch = layer.crop(bounds)
                blend = ImageChops.screen if part['blend'] == 4 else ImageChops.add
                lit = blend(canvas.crop(bounds).convert('RGB'), patch.convert('RGB'))
                canvas.paste(lit, bounds[:2], patch.getchannel('A'))

    paint(field, root, np.eye(3), (np.ones(4), np.zeros(4)))
    image('field', field.convert('RGB').resize((2048, 1638), Image.Resampling.LANCZOS), False)

    bases = Artwork(row['BuildingBasesSWF'], pins)
    for name in ['base_3x3', 'base_4x4', 'obstacle_base_2x2', 'obstacle_base_3x3']:
        image(name, bases.sprite(bases.scene.draw_list(bases.scene.exports[name], 0)))

    # The overlay atlas stores gradients at low resolution. Preserve the authored transforms
    # and keep transparent parts of the multiply pass neutral when sampled by CSS.
    overlay = Artwork('sc/overlay.sc', pins)
    screen = overlay.scene.exports['screen_overlay']
    layers = {part['name']: part for part in overlay.scene.instances(screen, 0)}
    require(set(layers) == {'additive', 'multiply'}, 'Unexpected screen overlay passes')
    for name, part in layers.items():
        draws = overlay.scene.draw_list(part['id'], 0, part['matrix'], part['color'])
        plane = Image.new('RGBA', (1024, 768), 'white' if name == 'multiply' else 'black')
        overlay.paint(plane, draws)
        image('screen-' + name, plane.convert('RGB').resize((256, 192), Image.Resampling.LANCZOS))

    ui = Artwork('sc/ui.sc', pins)
    for name, shape in [('card', 5279), ('badge', 572), ('wizard', 8214)]:
        image(name, ui.sprite(ui.scene.draw_list(shape, 0)))

    score = damage_panel(ui, image)

    tutorial = Artwork('sc/tutorial2.sc', pins)
    graph = capture_graph(tutorial.scene, {'tap_guide': tutorial.scene.exports['tap_guide']})
    atlas, _, runtime = crop_textures(graph, {0: tutorial.scene.embedded_texture(0)}, 'assets/payback')
    require(len(atlas) == 1 and len(runtime['clips'][str(graph['exports']['tap_guide'])]['timeline']) == 111,
            'Tutorial tap sequence changed')
    image('guide', next(iter(atlas.values())))
    runtime['textures']['0']['path'] = 'assets/payback/guide.webp'
    record('public/assets/payback/tap-guide.json', runtime)
    npc = records(decoded_rows(source('logic/buildings.csv', pins)))['Tutorial Cannon'][0]
    buildings = Artwork(npc['SWF'], pins).scene
    frame_reference = json.loads((ROOT / 'reference/hud/payback-frame.json').read_text())
    art_fit = frame_reference['tutorialCannonArt']

    layout = json.loads((ROOT / 'reference/campaign/layouts.jsonl').read_text().splitlines()[0])
    scenery = json.loads((ROOT / 'reference/campaign/runtime.json').read_text())['scenery']
    props = sorted({obj['data'] for obj in layout['obstacles'] + layout['decos']})
    sources = records(decoded_rows(source('logic/obstacles.csv', pins)))
    sources.update(records(decoded_rows(source('logic/decos.csv', pins))))
    source_tile = [56, 42]
    cell_w, cell_h = [3 * value for value in source_tile]
    shadows = Image.new('RGBA', (cell_w * len(props), cell_h))
    textures = {}
    shadow_frames = {}
    for frame, data in enumerate(props):
        prop = scenery[str(data)]
        row_prop = sources[prop['name']][0]
        export = 'npc_' + row_prop['ExportNameBase']
        draws = list(buildings.draw_list(buildings.exports[export], 0))
        y_center = prop['size'] * source_tile[1] / 2
        box = [-cell_w // 2, int(y_center - cell_h / 2), cell_w // 2, int(y_center + cell_h / 2)]
        for t, v, m, _ in draws:
            xy = v[:, :2] @ m[:2, :2].T + m[:2, 2]
            require((xy.min(0) >= box[:2]).all() and (xy.max(0) <= box[2:]).all(), 'Clipped NPC shadow')
            if t not in textures:
                textures[t] = np.asarray(decode_sctx(source(f'sc/buildings_{t}.sctx', pins)), dtype=float) / 255
        shadows.paste(rasterize(draws, textures, box), (cell_w * frame, 0))
        shadow_frames[data] = frame
    image('scenery-shadows', shadows)
    torch_row = sources['Torch'][0]
    torch_name = torch_row['ExportName']
    torch = capture_graph(buildings, {torch_name: buildings.exports[torch_name]})
    pages = {t for commands in torch['shapes'].values() for t, _ in commands}
    decoded = {t: decode_sctx(source(f'sc/buildings_{t}.sctx', pins)) for t in pages}
    atlases, _, torch_graph = crop_textures(torch, decoded, 'assets/payback/torch')
    for path, atlas in atlases.items():
        image(path.removeprefix('assets/payback/').removesuffix('.png'), atlas)
    for page in torch_graph['textures'].values():
        page['path'] = page['path'].removesuffix('.png') + '.webp'
    torch_fps = torch_graph['clips'][str(torch_graph['exports'][torch_name])]['fps']
    require(sorted(len(c['timeline']) for c in torch_graph['clips'].values()) == [1, 37, 100]
            and torch_fps == 24, 'Payback torch timelines changed')
    record('reference/hud/payback-torch.json', torch_graph)
    body = capture_graph(buildings, {k: buildings.exports[k] for k in (npc['ExportNameBase'], npc['ExportName'])})
    controls = {'gearup': False, 'turret': art_fit['idleTurretFrame']}
    pose = [draw for node in body['exports'].values() for draw in graph_draws(body, node, 0, controls)]
    require(all(blend == 0 for *_, blend in pose), 'Unsupported tutorial Cannon blend')
    textures = {t: np.asarray(decode_sctx(source(f'sc/buildings_{t}.sctx', pins)), dtype=float) / 255
                for t in {draw[0] for draw in pose}}
    bounds = [-101, -25, 104, 148]  # Same two-times source canvas as the regular Cannon portrait.
    image('cannon-idle', rasterize([(t, v, np.diag([2, 2, 1]) @ m, c) for t, v, m, c, _ in pose],
                                   textures, [b * 2 for b in bounds]))
    damaged = buildings.exports[npc['ExportNameDamaged']]
    frames = buildings.clip(damaged)['frames']
    draws = [list(buildings.draw_list(damaged, i)) for i in range(len(frames))]
    vertices = np.concatenate([v[:, :2] @ m[:2, :2].T + m[:2, 2] for frame in draws for _, v, m, _ in frame])
    low, high = np.floor(vertices.min(0)).astype(int), np.ceil(vertices.max(0)).astype(int)
    bounds = [*map(int, low), *map(int, high)]
    scale = 2
    width, height = map(int, (high - low) * scale)
    sheet = Image.new('RGBA', (width * len(frames), height))
    textures = {t: np.asarray(decode_sctx(source(f'sc/buildings_{t}.sctx', pins)), dtype=float) / 255
                for t in {t for frame in draws for t, _, _, _ in frame}}
    for i, frame in enumerate(draws):
        transformed = [(t, v, np.diag([scale, scale, 1]) @ m, c) for t, v, m, c in frame]
        sheet.paste(rasterize(transformed, textures, [b * scale for b in bounds]), (i * width, 0))
    image('cannon-rubble', sheet)
    cannon = {k: npc[k] for k in ('Name', 'ExportName', 'AnimateTurret', 'ExportNameBase', 'Projectile',
                                   'AttackEffect', 'HitEffect', 'DestroyEffect', 'ExportNameDamaged')}
    cannon['rubble'] = dict(frames=len(frames), bounds=bounds, scale=scale)
    residents, resident_art = resident_sheet(pins)
    image('residents', residents)
    fit = frame_reference['residents']
    center = frame_reference['groundCenters']['goblinHall']
    resident_art['bodyScale'] = fit['characterScaleRelativeToField']
    resident_art['opening'] = [
        dict(x=round((x - center[0]) / fit['fieldPixelsPerSourceUnit'], 2),
             y=round((y - center[1]) / fit['fieldPixelsPerSourceUnit'], 2),
             direction=int(export.rsplit('_', 1)[1]) - 1, frame=frame)
        for (x, y), export, frame in zip(fit['openingFeet'], fit['walkExports'], fit['walkFrames'], strict=True)
    ]
    english = dict(decoded_rows(source('localization/texts.csv', pins))[2:])
    record('reference/hud/payback.json', dict(scenery=row['Name'], foreground=row['Foreground'],
           crop=crop, sourceTile=source_tile, fieldCenter=frame_reference['terrain']['fieldCenter'],
           score=score, residents=resident_art, shadows=dict(width=cell_w, height=cell_h, frames=shadow_frames),
           torch=dict(data=int(torch_row['GlobalID']), export=torch_name, fps=torch_fps), hint=english['TID_PLACEMENT_HINT_TUTORIAL1'],
           damageLabel=english['TID_OVERALL_DAMAGE'], guide='tap_guide', frames=111, fps=30, cannon=cannon))


if __name__ == '__main__':
    main()
