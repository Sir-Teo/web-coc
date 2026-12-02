"""Reproduce Town Hall field commands and the Home scenery window from the pinned UI."""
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
    labels = dict(items='TID_BUTTON_TREASURY2', scenery='TID_BUTTON_SCENERY', journey='TID_CHIEFS_JOURNEY',
                  weapon='TID_BUTTON_UPGRADE_WEAPON', title='TID_SHOP_CATEGORY_VILLAGE_BACKGROUNDS',
                  home='TID_LAYOUTS_VILLAGE', active='TID_ACTIVE', select='TID_SELECT', done='TID_BUTTON_DONE')
    data = dict(bundle=BUNDLE, sources=pins, labels={k: strings[v] for k, v in labels.items()}, exports={})
    renderer = FrameRenderer('sc/ui.sc', pins)
    renderer.art = renderer.art.with_straight_alpha({0, 2, 3, 5})
    s = renderer.scene
    outputs = {}

    def save(name, image, source_name, omit=()):
        image = image.crop(image.getbbox())
        buf = BytesIO()
        image.save(buf, 'WEBP', lossless=True, method=6)
        outputs[ROOT / f'public/assets/hud-native/hall-{name}.webp'] = buf.getvalue()
        data['exports'][name] = dict(name=source_name, size=list(image.size), omitted=list(omit))

    for name, export in [('items', 'treasury2'), ('scenery', 'scenery'), ('journey', 'chiefs_journey'),
                         ('weapon', 'upgrade_weapon')]:
        export = 'buildingbutton_' + export
        node = s.exports[export]
        clip = s.clip(node)
        omit = ['gold', 'elixir', 'dark_elixir'] if name == 'weapon' else []
        hidden = {child for child, key in zip(clip['children'], clip['names']) if key in omit}
        save(name, renderer.frame(node, (160, 160), (-80, -80), omit=hidden), export, omit)
    export = 'swap_scenery_element'
    root = s.exports[export]
    clip = s.clip(root)
    children = dict(zip(clip['names'], clip['children']))
    # Tabs share an object ID. Draw the Home tab on its own and lay the cards inside sceneries_bounds.
    omit = ['tab1', 'tab2', 'tab3', 'done_button', 'select_button', 'buy_button', 'button_random',
            'button_preview', 'bought_animation']
    save('window', renderer.frame(root, (800, 610), (-400, -305), omit={children[k] for k in omit}), export, omit)
    for name, key in [('home-tab', 'tab1'), ('select', 'select_button'), ('eye', 'button_preview')]:
        save(name, renderer.frame(children[key], (600, 240), (-300, -120)), export + '.' + key)
    outputs[ROOT / 'reference/hud/town-hall-commands.json'] = (json.dumps(data, indent=2) + '\n').encode()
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
