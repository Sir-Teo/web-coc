#!/usr/bin/env python3
"""Measure ground, landmarks, residents and resource meter color against the published English Payback opening frame."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


# Reference-screen pixels, in the x0, y0, x1, y1 convention. The terrain samples avoid characters and HUD.
# Each resident sample includes its foot shadow, and each resource sample includes its amount and icon.
REGIONS = {
    'Clear grass': [(32, 45, 135, 150), (260, 50, 355, 139), (306, 198, 398, 310),
                    (82, 296, 198, 368), (486, 50, 578, 110), (887, 26, 940, 88),
                    (974, 105, 1075, 172), (1033, 275, 1090, 343)],
    'Restricted grass': [(532, 143, 548, 154), (495, 175, 506, 184), (454, 208, 469, 217),
                         (539, 267, 550, 277), (718, 250, 727, 259), (861, 272, 873, 280)],
    'Restricted dirt': [(485, 207, 504, 219), (508, 224, 518, 235), (556, 215, 576, 227),
                        (559, 195, 572, 202), (811, 317, 824, 325)],
    'Trees and rocks': [(359, 100, 448, 189), (156, 193, 280, 287), (652, 109, 743, 174),
                        (853, 103, 943, 189), (926, 212, 1009, 277)],
    'Hall shadow': [(711, 276, 731, 289), (727, 283, 742, 304)],
    'Cannon resident': [(490, 241, 517, 269)],
    'West Hall resident': [(703, 211, 728, 240)],
    'Doorway resident': [(790, 299, 816, 330)],
    'Damage panel': [(937, 354, 1091, 409)],
    'Damage stars': [(944, 378, 1017, 401)],
    'Gold meter': [(946, 10, 1092, 44)],
    'Elixir meter': [(946, 44, 1092, 77)],
}


def perimeter_pixels(pin):
    # Sample three sides of each diamond. Omit the fourth side under the teaching hand
    # and mask the residents which cross the line in the published frame.
    width, height = pin['size']
    x, y = np.meshgrid(np.arange(width) + 0.5, np.arange(height) + 0.5)
    pixels = {}
    for name, center, tiles in [('Cannon perimeter', 'tutorialCannon', 5), ('Hall perimeter', 'goblinHall', 6)]:
        cx, cy = pin['groundCenters'][center]
        half_width, half_height = tiles * 250 / 11, tiles * 187.5 / 11
        corners = [(cx, cy - half_height), (cx + half_width, cy), (cx, cy + half_height), (cx - half_width, cy)]
        mask = np.zeros(x.shape, dtype=bool)
        for edge in (0, 1, 3):
            x0, y0 = corners[edge]
            dx, dy = np.subtract(corners[(edge + 1) % 4], corners[edge])
            length = np.hypot(dx, dy)
            along = ((x - x0) * dx + (y - y0) * dy) / length ** 2
            across = ((x - x0) * dy - (y - y0) * dx) / length
            mask |= (along >= 0.16) & (along <= 0.80) & (np.abs(across) <= 5)
        for boxes in (REGIONS['Cannon resident'], REGIONS['West Hall resident'], REGIONS['Doorway resident']):
            for x0, y0, x1, y1 in boxes:
                mask[y0 - 5:y1 + 5, x0 - 5:x1 + 5] = False
        pixels[name] = mask
    return pixels


def load(path, size):
    with Image.open(path) as frame:
        if frame.size != tuple(size):
            raise ValueError(f'{path} must be {size[0]} × {size[1]}')
        # Modest smoothing reduces JPEG block and chroma-subsampling noise in the reference.
        return np.asarray(frame.convert('RGB').filter(ImageFilter.GaussianBlur(1)), dtype=float)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference', type=Path, help='Original JPEG from reference/hud/payback-frame.json')
    parser.add_argument('captures', type=Path, nargs='+', help='1126 × 520 web screenshots before deployment')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    pin = json.loads((root / 'reference/hud/payback-frame.json').read_text())
    if sha256(args.reference.read_bytes()).hexdigest() != pin['sha256']:
        parser.error('The reference JPEG differs from the documented frame')
    reference = load(args.reference, pin['size'])
    perimeters = perimeter_pixels(pin)
    for path in args.captures:
        error = np.abs(load(path, pin['size']) - reference)
        print(path.name)
        for name, boxes in REGIONS.items():
            pixels = np.concatenate([error[y0:y1, x0:x1].reshape(-1, 3) for x0, y0, x1, y1 in boxes])
            print(f'  {name:<18} {len(pixels):6d} pixels   {pixels.mean():5.2f} mean RGB error')
        for name, mask in perimeters.items():
            print(f'  {name:<18} {mask.sum():6d} pixels   {error[mask].mean():5.2f} mean RGB error')


if __name__ == '__main__':
    main()
