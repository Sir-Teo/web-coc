"""Export the small gem purchase confirmation and its finish-now strings."""
import argparse
import json
from io import BytesIO

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows
from native_art.ui_frame import FrameRenderer


def build():
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    pins = {f['path']: f['sha256'] for f in manifest['files'] if f['path'] in ('sc/ui.sc', 'localization/texts.csv')}
    render = FrameRenderer('sc/ui.sc', pins)
    scene = render.scene
    name = 'pop_up_gem_purchase_new'
    clip = scene.exports[name]
    origin = (-255, -180)
    frame = render.frame(clip, (520, 400), origin)
    bbox = frame.getbbox()
    require(bbox and bbox[0] > 0 and bbox[1] > 0 and bbox[2] < 520 and bbox[3] < 400, 'Clipped gem purchase')
    face = frame.crop(bbox)
    out = BytesIO()
    face.save(out, 'WEBP', lossless=True, method=6)
    strings = dict(decoded_rows(source('localization/texts.csv', pins))[2:])
    copy = {k: strings[v] for k, v in dict(title='TID_POPUP_HEADER_ABOUT_TO_SPEED_UP',
            upgrade='TID_POPUP_SPEED_UP_UPGRADE', construct='TID_POPUP_SPEED_UP_CONSTRUCTION').items()}
    meta = dict(export=name, clip=clip, origin=[bbox[0]+origin[0], bbox[1]+origin[1]],
                size=list(face.size), sources=pins, finish=copy)
    return {ROOT / 'reference/hud/gem-dialog.json': (json.dumps(meta, indent=2) + '\n').encode(),
            ROOT / 'public/assets/hud-native/gem-purchase-dialog.webp': out.getvalue()}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    for path, content in build().items():
        if check:
            require(path.read_bytes() == content, f'Output differs: {path}')
        else:
            path.write_bytes(content)
