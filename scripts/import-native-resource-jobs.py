"""Export Home producer construction commands, job dialogs and the field timer timeline."""
import argparse
import json
from io import BytesIO
from PIL import Image
from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows
from native_art.ui_frame import FrameRenderer


def build():
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    pins = {r['path']: r['sha256'] for r in manifest['files'] if r['path'] in ('sc/ui.sc', 'localization/texts.csv')}
    render = FrameRenderer('sc/ui.sc', pins)
    sc = render.scene
    original = render.art
    straight = original.with_straight_alpha({0, 2, 3, 5})
    files, faces = {}, {}

    def save(key, face):
        buf = BytesIO()
        face.save(buf, 'WEBP', lossless=True, method=6)
        files[ROOT / f'public/assets/hud-native/job-{key}.webp'] = buf.getvalue()

    for key, name in [('cancel', 'buildingbutton_cancel'), ('finish', 'buildingbutton_speed_up'),
                      ('book', 'booster_button_speed_up'), ('stop', 'pop_up_window_small'),
                      ('book-dialog', 'pop_up_booster_purchase')]:
        dialog = key in ('stop', 'book-dialog')
        render.art = original if dialog else straight
        size, origin = ((560, 430), (-280, -210)) if dialog else ((160, 160), (-80, -80))
        clip = sc.exports[name]
        hidden = set()
        if key == 'book-dialog':
            root = sc.clip(clip)
            button = sc.clip(root['children'][root['names'].index('button')])
            hidden.add(button['children'][button['names'].index('booster_count_icon')])
        image = render.frame(clip, size, origin, omit=hidden)
        box = image.getbbox()
        require(box and min(box[:2]) > 0 and box[2] < size[0] and box[3] < size[1], name)
        face = image.crop(box)
        save(key, face)
        faces[key] = dict(export=name, clip=clip, origin=[origin[0]+box[0], origin[1]+box[1]], size=list(face.size))

    render.art = original
    name = 'building_progress_bar'
    clip = sc.exports[name]
    count = len(sc.clip(clip)['frames'])
    frames = [render.frame(clip, (150, 64), (-75, -38), frame=i) for i in range(count)]
    boxes = [i.getbbox() for i in frames]
    bounds = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    width, height = bounds[2] - bounds[0], bounds[3] - bounds[1]
    sheet = Image.new('RGBA', (16 * width, ((count + 15) // 16) * height))
    for i, frame in enumerate(frames):
        sheet.paste(frame.crop(bounds), (i % 16 * width, i // 16 * height))
    save('progress', sheet)
    faces['progress'] = dict(export=name, clip=clip, frames=count, width=width, height=height)
    strings = dict(decoded_rows(source('localization/texts.csv', pins))[2:])
    tids = dict(cancel='TID_BUTTON_CANCEL', finish='TID_BUTTON_SPEEDUP', okay='TID_BUTTON_OK',
                title='TID_POPUP_CANCEL_UPGRADE_TITLE', upgrade='TID_POPUP_CANCEL_UPGRADE',
                charge='TID_POPUP_CANCEL_UPGRADE_MINI_LEVEL', bookUpgrade='TID_POPUP_SPEED_UP_BOOSTER_UPGRADE',
                bookConstruct='TID_POPUP_SPEED_UP_BOOSTER_CONSTRUCTION')
    record = dict(sources=pins, faces=faces, labels={k: strings[v] for k, v in tids.items()})
    files[ROOT / 'reference/hud/resource-jobs.json'] = (json.dumps(record, indent=2) + '\n').encode()
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    for path, content in build().items():
        if check:
            require(path.read_bytes() == content, f'Stale output {path}')
        else:
            path.write_bytes(content)
