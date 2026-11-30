#!/usr/bin/env python3
"""Export the first Goblin battlefield, troop controls and the three-Wizard tap demonstration."""
import argparse
from io import BytesIO
import json
import numpy as np
from PIL import Image, ImageChops

from native_art.bundle import ROOT, source
from native_art.scene_graph import capture_graph, crop_textures
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_artwork import Artwork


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

    ui = Artwork('sc/ui.sc', pins)
    for name, shape in [('card', 5279), ('badge', 572), ('wizard', 8214), ('damage', 5230)]:
        image(name, ui.sprite(ui.scene.draw_list(shape, 0)))

    tutorial = Artwork('sc/tutorial2.sc', pins)
    graph = capture_graph(tutorial.scene, {'tap_guide': tutorial.scene.exports['tap_guide']})
    atlas, _, runtime = crop_textures(graph, {0: tutorial.scene.embedded_texture(0)}, 'assets/payback')
    require(len(atlas) == 1 and len(runtime['clips'][str(graph['exports']['tap_guide'])]['timeline']) == 111,
            'Tutorial tap sequence changed')
    image('guide', next(iter(atlas.values())))
    runtime['textures']['0']['path'] = 'assets/payback/guide.webp'
    record('public/assets/payback/tap-guide.json', runtime)
    english = dict(decoded_rows(source('localization/texts.csv', pins))[2:])
    record('reference/hud/payback.json', dict(scenery=row['Name'], foreground=row['Foreground'],
           crop=crop, sourceTile=[56, 42], hint=english['TID_PLACEMENT_HINT_TUTORIAL1'],
           damageLabel=english['TID_OVERALL_DAMAGE'], guide='tap_guide', frames=111, fps=30))


if __name__ == '__main__':
    main()
