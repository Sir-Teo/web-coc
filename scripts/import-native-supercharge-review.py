"""Export the Home producer Supercharge review controls and English copy."""
import argparse
import hashlib
from urllib.request import urlopen
from PIL import Image
from io import BytesIO
import json

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.ui_frame import FrameRenderer
from native_art.source_csv import decoded_rows


def build():
    pins = {r['path']: r['sha256'] for r in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files']
        if r['path'] in ('sc/ui.sc', 'localization/texts.csv')}
    renderer = FrameRenderer('sc/ui.sc', pins)
    scene = renderer.scene

    def child(clip, name):
        data = scene.clip(clip)
        return data['children'][data['names'].index(name)]

    screen = scene.exports['info_screen_new']
    area = child(screen, 'info_area_small')
    banner = child(area, 'mini_level_info')
    confirm = child(screen, 'upgrade_mini_level_button')
    timer = child(screen, 'upgrade_timer')
    controls = [('banner', banner, [child(banner, 'timer')]), ('time', timer, []),
                ('confirm', confirm, [child(confirm, 'currencies'), child(confirm, 'mini_level_icon')])]
    for kind in ['gold', 'elixir', 'dark_elixir']:
        for stat in ['rate', 'capacity']:
            controls.append((stat + '-' + kind, scene.exports['info_icon_' + stat + '_' + kind], []))
    stat = child(scene.exports['info_stat_bar_half'], 'bar_background')
    controls.append(('changed-stat', stat, []))
    files, bounds = {}, {}
    for key, clip, hidden in controls:
        index = scene.clip(clip)['labels'].index('changed_mini_level') if key == 'changed-stat' else 0
        frame = renderer.frame(clip, (720, 320), (-125, -120), omit=hidden, frame=index)
        box = frame.getbbox()
        require(box and box[0] and box[1] and box[2] < frame.width and box[3] < frame.height,
                'Clipped review art ' + key)
        image = frame.crop(box)
        out = BytesIO()
        image.save(out, 'WEBP', lossless=True, method=6)
        files[ROOT / f'public/assets/hud-native/charge-review-{key}.webp'] = out.getvalue()
        bounds[key] = dict(clip=clip, size=list(image.size))
    capture = json.loads((ROOT / 'reference/hud/selected-producer.json').read_text())['superchargeReview']
    cached = ROOT / 'output/native-campaign-source/support/supercharge-review.png'
    blob = cached.read_bytes() if cached.exists() else None
    if blob is None:
        with urlopen(capture['source'], timeout=30) as response:
            blob = response.read()
    require(hashlib.sha256(blob).hexdigest() == capture['sha256'], 'Supercell reference changed')
    if not cached.exists():
        cached.parent.mkdir(parents=True, exist_ok=True)
        cached.write_bytes(blob)
    # Two full repeats measured in the unobstructed grass above the Drill.
    tile = Image.open(BytesIO(blob)).convert('RGB').crop((120, 177, 253, 277))
    terrain = BytesIO()
    tile.save(terrain, 'WEBP', lossless=True, method=6)
    files[ROOT / 'public/assets/hud-native/charge-review-grass.webp'] = terrain.getvalue()
    strings = {r[0]: r[1] for r in decoded_rows(source('localization/texts.csv', pins))[2:]}
    labels = {key: strings[tid] for key, tid in {
        'title': 'TID_INFO_SCREEN_TITLE_UPGRADE_MINI_LEVEL', 'confirm': 'TID_INFO_SCREEN_INFO_MINI_LEVEL_CONFIRM',
        'time': 'TID_UPGRADE_TIME', 'hint': 'TID_INFO_SCREEN_MINI_LEVEL_DEFAULT_INFO',
        'helpTitle': 'TID_MINI_LEVEL_INFO_TITLE', 'help1': 'TID_MINI_LEVEL_INFO_ITEM1',
        'help2': 'TID_MINI_LEVEL_INFO_ITEM2', 'help3': 'TID_MINI_LEVEL_INFO_ITEM3'}.items()}
    record = dict(screen='info_screen_new', sources=pins, art=bounds, labels=labels)
    files[ROOT / 'reference/hud/producer-supercharge.json'] = (json.dumps(record, indent=2) + '\n').encode()
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    for path, content in build().items():
        if check:
            require(path.read_bytes() == content, f'Outdated {path}')
        else:
            path.write_bytes(content)
