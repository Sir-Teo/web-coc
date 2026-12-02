"""Pack the ordinary resource building Info and Upgrade faces and localized text."""
import argparse
import json
from io import BytesIO

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_frame import FrameRenderer


def build():
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    pins = {f['path']: f['sha256'] for f in manifest['files']
            if f['path'] in ('sc/ui.sc', 'logic/buildings.csv', 'localization/texts.csv')}
    renderer = FrameRenderer('sc/ui.sc', pins)
    scene = renderer.scene

    def child(clip, name):
        data = scene.clip(clip)
        return data['children'][data['names'].index(name)]

    window = scene.exports['info_screen_new']
    stat = child(scene.exports['info_stat_bar_half'], 'bar_background')
    files, faces = {}, {}
    for name, clip, label in [('gain', stat, 'changed'), ('max', child(window, 'max_level'), 'maxed_out'),
                              ('locked', child(window, 'no_upgrade_sign'), '')]:
        frame = scene.clip(clip)['labels'].index(label)
        image = renderer.frame(clip, (1000, 500), (-300, -210), frame=frame)
        box = image.getbbox()
        require(box and min(box[:2]) > 0 and box[2] < image.width and box[3] < image.height, name)
        face = image.crop(box)
        out = BytesIO()
        face.save(out, 'WEBP', lossless=True, method=6)
        files[ROOT / f'public/assets/hud-native/producer-info-{name}.webp'] = out.getvalue()
        faces[name] = dict(clip=clip, frame=label, size=list(face.size))
    strings = dict(decoded_rows(source('localization/texts.csv', pins))[2:])
    buildings = records(decoded_rows(source('logic/buildings.csv', pins)))
    descriptions = {kind: strings[buildings[name][0]['InfoTID']] for kind, name in
                    [('goldmine', 'Gold Mine'), ('collector', 'Elixir Collector'), ('darkdrill', 'Dark Elixir Drill'),
                     ('goldstorage', 'Gold Storage'), ('elixirstorage', 'Elixir Storage'), ('darkstorage', 'Dark Elixir Storage')]}
    keys = dict(info='TID_INFO_SCREEN_TITLE', upgrade='TID_INFO_SCREEN_TITLE_UPGRADE',
                upgrading='TID_INFO_SCREEN_TITLE_UPGRADING', confirm='TID_CONFIRM', finish='TID_BUTTON_SPEEDUP',
                hp='TID_HITPOINTS', rate='TID_PRODUCTION_RATE', capacity='TID_PRODUCTION_CAPACITY', storage='TID_RESOURCE_STORAGE_CAPACITY')
    record = dict(screen='info_screen_new', sources=pins, faces=faces,
                  labels={k: strings[v] for k, v in keys.items()}, descriptions=descriptions)
    files[ROOT / 'reference/hud/producer-info.json'] = (json.dumps(record, indent=2) + '\n').encode()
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
