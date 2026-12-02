"""Bake the Town Hall Magic Items inventory and confirmation frames from the pinned client."""
import argparse
import json
from io import BytesIO

from native_art.bundle import BUNDLE, ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows
from native_art.ui_frame import FrameRenderer


def build():
    files = ['sc/ui.sc', 'localization/texts.csv']
    pins = {f['path']: f['sha256'] for f in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files'] if f['path'] in files}
    renderer = FrameRenderer(files[0], pins)
    scene = renderer.scene
    frames, outputs = {}, {}

    def children(node):
        clip = scene.clip(node)
        return dict(zip(clip['names'], clip['children']))

    def bake(name, node, omit=()):
        hidden = {children(node)[child] for child in omit}
        image = renderer.frame(node, (1280, 960), (-480, -370), omit=hidden)
        image = image.crop(image.getbbox())
        path = f'assets/hud-native/magic-inventory/{name}.webp'
        buf = BytesIO()
        image.save(buf, 'WEBP', lossless=True, method=6)
        outputs[ROOT / 'public' / path] = buf.getvalue()
        frames[name] = dict(path=path, size=list(image.size))

    bake('inventory', scene.exports['treasury_window'], ('tab0', 'tab1'))
    bake('tray', scene.exports['treasury_boosters_content'])
    bake('pouch', scene.exports['booster_item'], ('Icon', 'amount', 'bounds'))
    detail = scene.exports['treasure_info_window']
    bake('detail', detail, ('expiration', 'magic_item_buttons'))
    actions = children(children(detail)['magic_item_buttons'])
    bake('use', actions['use_button'])
    bake('sell', actions['sell_button'])
    bake('sale-review', scene.exports['pop_up_sell_to_gems'])
    bake('use-review', scene.exports['pop_up_use_magic_item'])
    bake('job-choice', scene.exports['pop_up_use_magic_item'], ('button',))
    strings = {k: v for k, v, *_ in decoded_rows(source(files[1], pins))[2:]}
    keys = dict(title='TAB_TREASURY_BOOSTERS', description='TREASURY_BOOSTERS_DESCRIPTION',
                empty='TREASURY_BOOSTERS_EMPTY', sell='BOOSTER_SELL_BUTTON', use='BOOSTER_USE_BUTTON',
                sale='POPUP_SELL_BOOSTER_TITLE', cancel='BUTTON_CANCEL', okay='BUTTON_OKAY',
                fillTitle='POPUP_BOOSTER_FILL_STORAGE_TITLE', fill='POPUP_BOOSTER_FILL_STORAGE',
                heroTitle='BOOSTER_USE_HERO_POTION_QUESTION_TITLE', hero='BOOSTER_USE_HERO_POTION_QUESTION',
                buildersTitle='POPUP_BOOST_BUILDERS_TITLE', builders='POPUP_BOOST_BUILDERS_TEXT',
                armyTitle='POPUP_MAX_OUT_ARMY_TITLE', army='POPUP_MAX_OUT_ARMY',
                researchTitle='POPUP_BOOST_RESEARCH_TITLE', research='POPUP_BOOST_RESEARCH_TEXT',
                petsTitle='POPUP_BOOST_PET_SHOP_TITLE', pets='POPUP_BOOST_PET_SHOP_TEXT',
                resources='POPUP_BOOST_ALL_COLLECTORS_BOOSTER')
    data = dict(bundle=BUNDLE, sources=pins, frames=frames, text={k: strings['TID_' + v] for k, v in keys.items()})
    outputs[ROOT / 'reference/hud/magic-inventory.json'] = (json.dumps(data, indent=2) + '\n').encode()
    return outputs


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    for path, data in build().items():
        if check:
            require(path.read_bytes() == data, f'Output differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
