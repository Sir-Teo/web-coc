#!/usr/bin/env python3
"""Extract the Classic Shop's authored faces, header illustrations and tutorial pointer."""
import argparse
from io import BytesIO

from PIL import Image, ImageDraw

from native_art.bundle import ROOT
from native_art.sc6 import require
from native_art.ui_artwork import Artwork


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    shop = Artwork('sc/shop.sc', {'sc/shop.sc': 'd058f8404a65539b578c7470e3fc17bbbe8837de5792e3f8e7f251639e724de2'})
    ui = Artwork('sc/ui.sc', {'sc/ui.sc': '200abb4f7e79b0cc78b829e891b644d21653168ec4892dc864cb6d81c30109b0'})

    def save(name, image):
        data = BytesIO()
        image.save(data, format='WEBP', lossless=True, method=6)
        target = ROOT / f'public/assets/hud-native/shop-{name}.webp'
        if check:
            require(target.read_bytes() == data.getvalue(), f'Shop export differs: {name}')
        else:
            target.write_bytes(data.getvalue())

    # The three header pictures are independent frames of shop2_bg_img. The remaining
    # faces and icons are the individual layers inside iphone5_shop2 and shop2_item.
    for name, shape in [('buildings-header', 21), ('deco-header', 22), ('treasure-header', 23),
                        ('buildings', 75), ('deco', 73), ('treasure', 68), ('close', 66),
                        ('card', 76), ('price', 77), ('rays', 78), ('info', 9), ('clock', 0),
                        ('tab', 29), ('category-on', 44), ('category-off', 46),
                        ('gold', 56), ('elixir', 54), ('dark', 53), ('gems', 55),
                        ('balance', 51), ('balance-bar', 50)]:
        save(name, shop.sprite(shop.scene.draw_list(shape, 0)))

    # The guide's arrow is a separate layer from its two optional markers.
    clip = ui.scene.clip(ui.scene.exports['tutorial_arrow45'])
    index, transform, tint = clip['frames'][0][0]
    save('pointer', ui.sprite(ui.scene.draw_list(clip['children'][index], 0,
                              ui.scene.matrix(clip['bank'], transform), ui.scene.color(clip['bank'], tint))))

    # Preview platforms use a diamond of Classic turf under the live catalogue portrait.
    turf = Image.open(ROOT / 'public/assets/environment/classic-home.webp').crop((870, 660, 994, 753))
    mask = Image.new('L', turf.size)
    ImageDraw.Draw(mask).polygon([(62, 0), (123, 46), (62, 92), (0, 46)], fill=255)
    turf.putalpha(mask)
    save('turf', turf)


if __name__ == '__main__':
    main()
