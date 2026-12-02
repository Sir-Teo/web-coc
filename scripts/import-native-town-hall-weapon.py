"""Render the Inferno Artillery tiers shown in the Town Hall 17 weapon upgrade review."""
import argparse
import importlib.util
import json
from io import BytesIO

from native_art.bundle import ROOT, BUNDLE, source
from native_art.sc6 import require
from native_art.ui_frame import FrameRenderer
from native_art.source_csv import decoded_rows, inherited_levels, records


def build():
    pins = {row['path']: row['sha256'] for row in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files']}
    used = {}
    def read(path):
        used[path] = pins[path]
        return source(path, pins)

    spec = importlib.util.spec_from_file_location('catalog', ROOT / 'scripts/native-full-catalog.py')
    catalog = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(catalog)
    catalog.read = read
    hall = next(row for row in json.loads((ROOT / 'reference/full-client/catalog.json').read_text())['portraits']
                if row['name'] == 'Town Hall' and row['level'] == 17)
    base, body = hall['components']
    weapons = records(decoded_rows(read('logic/weapons.csv')))
    rows = list(inherited_levels(weapons['Townhall17']))
    strings = {k: v for k, v, *_ in decoded_rows(read('localization/texts.csv'))[2:]}
    require(rows[0]['ExportName'] == body['export'], 'Unexpected Town Hall weapon base tier')
    paths = [hall['path']]
    files = {}
    for tier in rows[1:]:
        image, _ = catalog.render([(base['source'], base['export']), (body['source'], tier['ExportName'])], frame_zero=True)
        path = f"assets/hud-native/town-hall-weapon/level-{tier['Level']}.webp"
        data = BytesIO()
        image.save(data, 'WEBP', lossless=True, method=6)
        files[ROOT / 'public' / path] = data.getvalue()
        paths.append(path)
    labels = {k: strings[rows[0][key]] for k, key in [('name', 'TID'), ('description', 'InfoTID')]}
    labels['upgradeDps'] = strings['TID_UPGRADE_INFO_DPS']
    labels['hammerTitle'] = strings['TID_POPUP_BOOSTER_INSTANT_UPGRADE_TITLE']
    labels['hammerText'] = strings['TID_POPUP_BOOSTER_INSTANT_UPGRADE']
    used['sc/ui.sc'] = pins['sc/ui.sc']
    ui = FrameRenderer('sc/ui.sc', pins)
    ui.art = ui.art.with_straight_alpha({0, 2, 3, 5})
    command = ui.frame(ui.scene.exports['buildingbutton_magic_item_upgrade'], (160, 160), (-80, -80))
    data = BytesIO()
    command.crop(command.getbbox()).save(data, 'WEBP', lossless=True, method=6)
    files[ROOT / 'public/assets/hud-native/town-hall-weapon/hammer.webp'] = data.getvalue()
    data = dict(bundle=BUNDLE, sources=used, labels=labels, portraits=paths)
    files[ROOT / 'reference/hud/town-hall-weapon.json'] = (json.dumps(data, indent=2) + '\n').encode()
    return files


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
