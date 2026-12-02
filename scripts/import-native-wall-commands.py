"""Rebuild the Home wall selection commands from the pinned English client."""
import argparse
import json
from io import BytesIO

from native_art.bundle import BUNDLE, ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows
from native_art.ui_frame import FrameRenderer


def build():
    paths = {'sc/ui.sc', 'localization/texts.csv'}
    pins = {f['path']: f['sha256'] for f in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files'] if f['path'] in paths}
    strings = {k: v for k, v, *_ in decoded_rows(source('localization/texts.csv', pins))[2:]}
    ids = dict(row='TID_BUTTON_SELECT_MORE', rotate='TID_BUTTON_ROTATE_MORE',
               more='TID_WALL_WIZARD_BUTTON', add='TID_WALL_WIZARD_BUTTON_ADD_WALL',
               remove='TID_WALL_WIZARD_BUTTON_REMOVE_WALL', title='TID_WALL_WIZARD_TITLE')
    data = dict(bundle=BUNDLE, sources=pins, labels={k: strings[v] for k, v in ids.items()}, exports={})
    renderer = FrameRenderer('sc/ui.sc', pins)
    renderer.art = renderer.art.with_straight_alpha({0, 2, 3, 5})
    outputs = {}
    # Text fields and the selected level's inventory icon are resolved at run time.
    for name, export, omit in [
            ('select', 'buildingbutton_select_more', []), ('rotate', 'buildingbutton_rotaterow', []),
            ('more', 'buildingbutton_wallwizard', []), ('quantity', 'buildingbutton_wallwizard', ['plus_icon']),
            ('upgrade', 'buildingbutton_upgrade_multi', ['elixir', 'dark_elixir', 'gold'])]:
        root = renderer.scene.exports[export]
        clip = renderer.scene.clip(root)
        require(set(omit) <= set(clip['names']), f'Missing children in {export}')
        hidden = {node for node, key in zip(clip['children'], clip['names']) if key in omit}
        frame = renderer.frame(root, (160, 160), (-80, -80), omit=hidden)
        image = frame.crop(frame.getbbox())
        out = BytesIO()
        image.save(out, 'WEBP', lossless=True, method=6)
        outputs[ROOT / f'public/assets/hud-native/wall-{name}.webp'] = out.getvalue()
        data['exports'][name] = dict(name=export, size=list(image.size), omitted=omit)
    outputs[ROOT / 'reference/hud/wall-commands.json'] = (json.dumps(data, indent=2) + '\n').encode()
    return outputs


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    for path, content in build().items():
        if check:
            require(path.read_bytes() == content, f'Output differs: {path}')
        else:
            path.write_bytes(content)
