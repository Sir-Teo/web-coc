#!/usr/bin/env python3
"""Render the twelve regular Shop decorations from the supplied APK.

The game stores rules in decos_logic.scindex and art in two separate scenes.
The archived read() helper remains available for older unrelated importers.
"""
from zipfile import ZipFile
from native_art.village_source import VillageSource
from native_art.decoration import decoration
import argparse
import hashlib
import importlib.util
import io
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
BUNDLE = '7f04bdfdc4124b1f49308423bb8f4aa8b137aae3'
BASE = f'https://game-assets.clashofclans.com/{BUNDLE}/'
CACHE = ROOT / 'output/native-campaign-source'
TARGET = ROOT / 'reference/decorations/catalog.json'
ART = 'assets/decorations-native'
# The Shop's order: Elixir decorations by unlock level, then Gold, then Gems.
SHOP = ['Torch', 'White Flag', 'Flower box 1', 'Flower box 2', 'Windmeter', 'Down Arrow Flag',
        'Up Arrow Flag', 'Skull Altar', 'PEKKA Statue', 'Skull Flag', 'Barbarian Statue',
        'BK Statue']
EXPORTS = {
    'torch': ('deco_torch1_base', 'deco_torch1'),
    'white-flag': ('deco_flagpole_base', 'deco_white_flag'),
    'flower-box-1': ('deco_flowerbox1_base', 'deco_flowerbox1'),
    'flower-box-2': ('deco_flowerbox2_base', 'deco_flowerbox2'),
    'windmeter': ('deco_windmeter_base', 'deco_windmeter'),
    'down-arrow-flag': ('deco_flagpole_base', 'deco_downarrow_flag'),
    'up-arrow-flag': ('deco_flagpole_base', 'deco_uparrow_flag'),
    'skull-altar': ('statue_base', 'deco_skullaltar'),
    'pekka-statue': ('statue_base', 'deco_pekka_statue'),
    'skull-flag': ('deco_flagpole_base', 'deco_skull_flag'),
    'barbarian-statue': ('statue_base', 'deco_barbarian_statue'),
    'bk-statue': ('statue_base', 'deco_barbarian_king_statue'),
}
RESOURCES = {'Gold': 'gold', 'Elixir': 'elixir', 'Diamonds': 'gems'}
TEXTS = dict(shopTab='TID_SHOP_CATEGORY_DECOS', stash='TID_BUTTON_STORE_DECO',
             stashTitle='TID_POPUP_STORE_DECORATION', stashText='TID_POPUP_TEXT_STORE_DECORATION')


def require(condition, message):
    if not condition:
        raise SystemExit(f'Decoration import: {message}')


MANIFEST = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
PINS = {f['path']: f for f in MANIFEST['files']}
USED = {}


def read(path):
    """A pinned client file, downloaded once into the shared source cache."""
    require(path in PINS, f'{path} is not in the client manifest')
    target = CACHE / path
    if not target.exists():
        target.parent.mkdir(parents=True, exist_ok=True)
        temporary = target.with_suffix(target.suffix + '.part')
        subprocess.run(['curl', '--fail', '--silent', '--show-error', '--retry', '2',
                        BASE + path, '-o', str(temporary)], check=True)
        temporary.replace(target)
    data = target.read_bytes()
    require(hashlib.sha256(data).hexdigest() == PINS[path]['sha256'], f'Checksum differs: {path}')
    USED[path] = PINS[path]['sha256']
    return data


def compositor():
    """scripts/native-full-catalog.py's renderer, reading through this importer's pins."""
    spec = importlib.util.spec_from_file_location('full_catalog', ROOT / 'scripts/native-full-catalog.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.read = read
    return module


def text(texts, tid):
    """An English string, with the client's \\q quote escapes and \\n breaks resolved."""
    return texts[tid].replace('\\q', '"').replace('\\n', ' ').strip()


def build(source):
    from native_art.source_csv import decoded_rows
    rows = source.read('logic/decos_logic.scindex')
    texts = {r[0]: r[1] for r in decoded_rows(source.read('localization/texts.csv'))[2:] if len(r) > 1}
    renderer = compositor()
    decorations, files = [], {}
    for name in SHOP:
        row = decoration(rows, name)
        require(row['max'] > 0, f'{name} cannot be placed')
        slug = re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')
        # Explicit bindings carried forward from decos.csv. Check both exports
        # against the new scenes, including the flags' shared pole base.
        base, body = EXPORTS[slug]
        image, registration = renderer.render([('sc/buildings.sc', base), ('sc/decos.sc', body)],
                                               source=source)
        path = f'{ART}/{slug}.png'
        buffer = io.BytesIO()
        image.save(buffer, format='PNG', optimize=True)
        files[ROOT / 'public' / path] = buffer.getvalue()
        decorations.append(dict(
            id=slug, name=text(texts, row['title']),
            export=body, base=base, size=row['size'],
            resource=RESOURCES[row['currency']], cost=row['cost'],
            chiefLevel=max(1, row['chiefLevel']), max=row['max'],
            art=dict(path=path, **{k: registration[k] for k in
                                   ['width', 'height', 'originX', 'originY', 'rgbaSha256']}),
        ))
    catalog = dict(clientVersion=source.version, bundle=source.bundle,
                   sources=dict(sorted(source.pins.items())),
                   texts={key: text(texts, tid) for key, tid in TEXTS.items()},
                   decorations=decorations)
    files[TARGET] = (json.dumps(catalog, indent=2) + '\n').encode()
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        files = build(VillageSource(archive))
    for path, data in files.items():
        if args.check:
            require(path.exists() and path.read_bytes() == data, f'{path.relative_to(ROOT)} differs')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print('Decorations reproduce the client.' if args.check else f'Wrote {TARGET.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
