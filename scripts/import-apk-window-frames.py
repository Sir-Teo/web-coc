#!/usr/bin/env python3
"""Read the common popup, profile and help frames from the supplied ui.sc."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.ui_atlas import frame_layers, ui_renderer


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textures={}, assets={}, windows={})
    draw, asset = ui_renderer(archive, ui, meta, 'popup')
    template = 'popup_template_buildingblocks'
    for name, layer, title in [
        (template, 'template', 'text_header'),
        ('window_achievements', 'profile', 'TID_POPUP_ACHIEVEMENTS_TITLE'),
        ('window_faq', 'guide', 'TID_FAQ_WINDOW_TITLE'),
    ]:
        root = ui.exports[name]
        slots = placements(ui, root)
        meta['windows'][layer] = dict(export=name, clip=root, title=slots[title],
                                      close=slots['close_button'])
    popup = meta['windows']['template']
    slots = placements(ui, popup['clip'])
    popup['back'] = slots['back_button']
    popup['scroll'] = slots['scroll_area']
    popup['confirm'] = slots['button_confirm']
    popup['cancel'] = slots['button_cancel']
    # Do not bake text, hit areas, or action slots into the scalable frames.
    for name, root, layers in [
        ('template', popup['clip'], [22791, 20414]),
        ('close', popup['close']['id'], [20415, 20414, 6716]),
        ('back', popup['back']['id'], [11607]),
        ('profile', meta['windows']['profile']['clip'], [15852, 16031]),
        ('guide', meta['windows']['guide']['clip'],
         [178, 179, 179, 180, 181, 181, 182, 178, 183, 18910, 18910, 10418, 10418,
          18910, 18910, 10418, 10418, 209, 210]),
    ]:
        image = draw(frame_layers(ui, name, root, layers))
        yield asset(name, image, dict(clip=root, frame=0, layers=layers))
    yield ROOT/'reference/hud/window-frames-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as source:
        for path, data in generate(source):
            if args.check:
                require(path.read_bytes() == data, f'Window asset differs: {path}')
            else:
                path.write_bytes(data)
            print(path.name, len(data))
