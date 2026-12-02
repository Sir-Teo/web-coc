"""Render a Goblin village foreground, including nested screen and additive layers."""
import numpy as np
from PIL import Image, ImageChops

from .sc6 import require
from .ui_artwork import Artwork

NPC_FIELD_CROP = [-1280, -900, 1280, 1148]


def npc_field(row, pins):
    crop = NPC_FIELD_CROP
    art = Artwork(row['SWF'], pins)
    root = art.scene.exports[row['Foreground']]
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
    return field.convert('RGB').resize((2048, 1638), Image.Resampling.LANCZOS)
