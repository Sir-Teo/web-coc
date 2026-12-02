"""Extract the Home producer command artwork, purchase window, pricing and English strings."""
import argparse
import json
from io import BytesIO

from native_art.bundle import BUNDLE, ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.ui_frame import FrameRenderer, pixel_bounds


def build():
    files = {'sc/ui.sc', 'logic/buildings.csv', 'logic/globals.csv', 'localization/texts.csv'}
    pins = {r['path']: r['sha256'] for r in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files'] if r['path'] in files}
    buildings = records(decoded_rows(source('logic/buildings.csv', pins)))
    settings = records(decoded_rows(source('logic/globals.csv', pins)))
    strings = dict((r[0], r[1]) for r in decoded_rows(source('localization/texts.csv', pins))[2:])
    costs = {kind: [int(r.get('BoostCost', 0)) for r in inherited_levels(buildings[name])]
             for kind, name in [('goldmine', 'Gold Mine'), ('collector', 'Elixir Collector'),
                                ('darkdrill', 'Dark Elixir Drill')]}
    tids = dict(single='TID_BUTTON_BOOST', all='TID_BUTTON_BOOST_ALL', left='TID_BOOST_LEFT',
                collect='TID_BUTTON_COLLECT', title='TID_BOOST_POPUP_TITLE',
                goldmine='TID_POPUP_BOOST_GOLD_MINE', collector='TID_POPUP_BOOST_ELIXIR_COLLECTOR',
                darkdrill='TID_POPUP_BOOST_DARK_ELIXIR_COLLECTOR', bulk='TID_POPUP_BOOST_ALL_COLLECTORS',
                endTitle='TID_CANCEL_BOOST_CONFIRMATION_TITLE', endText='TID_CANCEL_BOOST_CONFIRMATION')
    data = dict(bundle=BUNDLE, sources=pins, costs=costs,
                minutes=int(settings['RESOURCE_PRODUCTION_BOOST_MINS'][0]['NumberValue']),
                multiplier=int(settings['RESOURCE_PRODUCTION_BOOST_MULTIPLIER'][0]['NumberValue']),
                labels={k: strings[v] for k, v in tids.items()}, exports={})
    renderer = FrameRenderer('sc/ui.sc', pins)
    outputs = {}

    def save_image(filename, image):
        out = BytesIO()
        image.save(out, 'WEBP', lossless=True, method=6)
        outputs[ROOT / f'public/assets/hud-native/producer-{filename}.webp'] = out.getvalue()

    scene = renderer.scene
    menu = scene.exports['building_menu_mini_level']
    row, = [p for p in scene.instances(menu, 0) if p['name'] == 'mini_levels']
    three, = [p for p in scene.instances(row['id'], 0) if p['name'] == 'mini_levels_3']
    bolt = next(scene.instances(three['id'], 0))['id']
    require(scene.clip(bolt)['labels'] == ['mini_level', 'no_mini_level'], 'Unexpected charge states')
    for frame, state in enumerate(['on', 'off']):
        image = renderer.frame(bolt, (64, 64), (-32, -32), frame=frame)
        save_image('charge-' + state, image.crop(image.getbbox()))
    data['chargeMarks'] = dict(menu='building_menu_mini_level', clip=bolt, states=scene.clip(bolt)['labels'])

    for filename, export in [('gold', 'iphone_buildingbutton_collect_gold'),
                             ('elixir', 'iphone_buildingbutton_collect_elixir'),
                             ('dark', 'iphone_buildingbutton_collect_dark_elixir'),
                             ('boost', 'iphone_button_boost'), ('boost-all', 'iphone_button_boost_all'),
                             ('boost-left', 'iphone_button_inactive_boost'),
                             ('supercharge', 'iphone_buildingbutton_upgrade_mini_level'),
                             ('purchase', 'pop_up_boost')]:
        root = scene.exports[export]
        clip = scene.clip(root)
        omit = {child for name, child in zip(clip['names'], clip['children'])
                if name in ('boost_free', 'resume_button')}
        if filename == 'supercharge':
            omit.update(child for name, child in zip(clip['names'], clip['children'])
                        if name in ('elixir', 'gold', 'dark_elixir'))
        # gold and gold2 are identical resource slots at the same transform.
        if filename == 'gold':
            plate, coin, duplicate, _ = scene.instances(root, 0)
            require(coin['id'] == duplicate['id'] and (coin['matrix'] == duplicate['matrix']).all(),
                    'Gold icon variants differ')
            image = renderer.art.sprite(renderer.art.layers(root, {plate['id']}))
            draws = list(scene.draw_list(coin['id'], 0, coin['matrix'], coin['color']))
            origin, _ = pixel_bounds(list(renderer.art.layers(root, {plate['id']})))
            renderer.art.paint(image, draws, origin)
        else:
            size, origin = ((500, 390), (-250, -195)) if filename == 'purchase' else ((160, 160), (-80, -80))
            frame = renderer.frame(root, size, origin, omit=omit)
            box = frame.getbbox()
            image = frame.crop(box)
        save_image(filename, image)
        data['exports'][filename] = dict(name=export, size=list(image.size))
    outputs[ROOT / 'reference/hud/producer-commands.json'] = (json.dumps(data, indent=2) + '\n').encode()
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
