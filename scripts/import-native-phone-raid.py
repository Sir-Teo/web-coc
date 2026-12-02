#!/usr/bin/env python3
"""Export the phone deployment rail and unit-slot faces from the pinned UI scene."""
import argparse
from io import BytesIO

from native_art.bundle import ROOT
from native_art.sc6 import require
from native_art.ui_artwork import Artwork


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    art = Artwork('sc/ui.sc', {'sc/ui.sc': '200abb4f7e79b0cc78b829e891b644d21653168ec4892dc864cb6d81c30109b0'})
    scene = art.scene

    def child(clip, name):
        return next(node['id'] for node in scene.instances(clip, 0) if node['name'] == name)

    menu = scene.exports['iphone5_attack_menu']
    slot = scene.exports['unit_slot']
    # The magnifier and coin are part of the Next face. The translated label
    # and the dynamic search price are separate text nodes in the original.
    next_face = next(node['id'] for node in scene.instances(child(menu, 'next_match'), 0)
                     if node['id'] in scene.shapes)
    faces = {'rail': child(menu, 'item_area_bg'), 'next': next_face,
             'siege': child(slot, 'attack_button_4'), 'selected': child(child(slot, 'highlight'), 'white')}
    fast_forward = child(scene.exports['fast_forward_item'], 'fast_forward_button')
    faces['fast-forward'] = next(node['id'] for node in scene.instances(fast_forward, 0) if node['id'] in scene.shapes)
    for name, clip in faces.items():
        image = art.sprite(scene.draw_list(clip, 0))
        encoded = BytesIO()
        image.save(encoded, format='WEBP', lossless=True, method=6)
        target = ROOT / 'public/assets/hud-native' / f'raid-{name}.webp'
        if check:
            require(target.read_bytes() == encoded.getvalue(), f'Phone raid face differs: {name}')
        else:
            target.write_bytes(encoded.getvalue())


if __name__ == '__main__':
    main()
