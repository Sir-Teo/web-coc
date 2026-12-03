"""Export the field confirmation window, its separate controls and both English retreat messages."""
import argparse
import json
from io import BytesIO

import numpy as np
from PIL import Image

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows
from native_art.ui_frame import FrameRenderer


def build():
    pins = {r['path']: r['sha256'] for r in json.loads((ROOT / 'reference/full-client/manifest.json').read_text())['files']
            if r['path'] in ('sc/ui.sc', 'localization/texts.csv')}
    render = FrameRenderer('sc/ui.sc', pins)
    scene = render.scene
    export = 'pop_up_window_small'
    clip = scene.exports[export]
    parts = {p['name']: p for p in scene.instances(clip, 0) if p['name']}
    origin, size = (-226, -142), (450, 280)
    output, buttons = {}, {}

    def store_image(key, image):
        data = BytesIO()
        image.save(data, 'WEBP', lossless=True, method=6)
        output['public/assets/hud-native/battle-exit-' + key + '.webp'] = data.getvalue()

    plate = render.frame(clip, size, origin, omit={parts[k]['id'] for k in ('no_button', 'yes_button')})
    store_image('window', plate)
    combined = plate.copy()
    for key, name in [('cancel', 'no_button'), ('okay', 'yes_button')]:
        part = parts[name]
        layer = Image.new('RGBA', size)
        render.paint(layer, part['id'], np.array(origin), part['matrix'], (np.ones(4), np.zeros(4)), ())
        x, y, r, b = layer.getbbox()
        store_image(key, layer.crop((x, y, r, b)))
        combined.alpha_composite(layer)
        buttons[key] = dict(x=x, y=y, width=r-x, height=b-y)
    # Splitting controls for press feedback must preserve the authored resting face.
    shared = Image.open(ROOT / 'public/assets/hud-native/job-stop.webp').convert('RGBA')
    require(np.max(np.abs(np.array(combined, dtype=int) - np.array(shared, dtype=int))
                   [np.array(shared)[:, :, 3] == 255]) <= 2, 'The assembled dialog differs from the shared window')
    fields = {}
    for key in ('title', 'text'):
        part = parts[key]
        field = scene.text_field(part['id'])
        require(np.allclose(part['matrix'][:2, :2], np.eye(2)), 'Unexpected transformed text')
        x, y, r, b = np.array(field['bounds']) + np.tile(part['matrix'][:2, 2] - origin, 2)
        fields[key] = dict(x=int(x), y=int(y), width=int(r-x), height=int(b-y),
                           size=field['fontSize'], font=field['font'])
    strings = {r[0]: r[1] for r in decoded_rows(source('localization/texts.csv', pins)) if len(r) > 1}
    tids = dict(surrender='TID_SURRENDER_BUTTON', end='TID_END_BATTLE_BUTTON',
                surrenderTitle='TID_SURRENDER_POPUP_TITLE', surrenderBody='TID_SURRENDER_POPUP_TEXT',
                endTitle='TID_END_BATTLE_POPUP_TITLE', endBody='TID_END_BATTLE_POPUP_TEXT',
                cancel='TID_BUTTON_CANCEL', okay='TID_BUTTON_OKAY')
    record = dict(export=export, width=size[0], height=size[1], buttons=buttons, fields=fields,
                  labels={key: strings[tid] for key, tid in tids.items()})
    output['reference/hud/battle-exit.json'] = (json.dumps(record, indent=2) + '\n').encode()
    return output


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    for path, content in build().items():
        if check:
            require((ROOT / path).read_bytes() == content, 'Stale battle exit export ' + path)
        else:
            (ROOT / path).write_bytes(content)
