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
    for path in args.captures:
        error = np.abs(load(path, pin['size']) - reference)
        print(path.name)
        for name, boxes in REGIONS.items():
            pixels = np.concatenate([error[y0:y1, x0:x1].reshape(-1, 3) for x0, y0, x1, y1 in boxes])
            print(f'  {name:<18} {len(pixels):6d} pixels   {pixels.mean():5.2f} mean RGB error')


if __name__ == '__main__':
    main()
