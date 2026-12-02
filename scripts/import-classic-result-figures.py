#!/usr/bin/env python3
"""Reconstruct the two classic result silhouettes from published gameplay stills.

Pass the original JPEGs extracted with pdfimages -j from the two sources in
reference/hud/ordinary-raid-result.json. Requires Pillow, NumPy and SciPy.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
# Loose regions separate the two figures from unrelated dark objects in the villages.
ARCHER = [(15,463),(49,438),(71,411),(98,403),(111,419),(111,435),(93,441),
          (84,430),(73,438),(54,460),(53,484),(65,501),(130,456),(114,447),
          (107,404),(107,335),(124,317),(156,301),(206,301),(242,313),(252,341),
          (251,422),(273,414),(300,394),(320,395),(327,427),(298,451),(268,477),
          (283,554),(294,623),(305,636),(296,652),(112,652),(111,579),(98,561),
          (69,553),(48,527),(37,525),(18,522),(14,507),(32,502),(25,488)]
WIZARD = [(697,469),(708,442),(732,419),(755,400),(777,382),(776,341),
          (790,310),(819,282),(851,270),(880,294),(897,333),(910,390),(896,398),
          (921,420),(939,442),(953,435),(958,421),(946,408),(950,375),(969,350),
          (978,325),(991,319),(1005,338),(1016,360),(1019,408),(1024,414),
          (1024,432),(994,463),(962,477),(946,492),(910,493),(906,533),(917,589),
          (913,610),(902,614),(910,644),(781,654),(770,619),(781,550),(778,532),
          (744,515),(715,500)]


def dark_pixels(path, checksum):
    if sha256(path.read_bytes()).hexdigest() != checksum:
        raise ValueError(f'Unexpected source image {path}')
    return np.asarray(Image.open(path).convert('RGB'))[:, :, :2].max(axis=2) < 33


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('victory', type=Path)
    parser.add_argument('defeat', type=Path)
    args = parser.parse_args()
    frames = json.loads((ROOT / 'reference/hud/ordinary-raid-result.json').read_text())['captures']
    victory = dark_pixels(args.victory, frames['victory']['sha256'])
    defeat = dark_pixels(args.defeat, frames['defeat']['sha256'])
    region = Image.new('1', (1024, 768))
    for points in [ARCHER, WIZARD]:
        ImageDraw.Draw(region).polygon(points, fill=1)
    # Centers coincide after a (32,64) translation. Reject individual village
    # details along the outline. Army cards occupy different places in the two stills.
    shared = victory.copy()
    shared[64:704, 32:992] &= defeat
    shared[526:590] = victory[526:590]
    inside = ndimage.binary_closing(shared & np.asarray(region), structure=np.ones((5, 3)))
    components, _ = ndimage.label(inside)
    area = np.bincount(components.ravel())
    figures = ndimage.binary_fill_holes((components > 0) & (area[components] > 11000))
    # Retain the opening between the bow and the Archer's arm after filling the
    # breaks left by overlaid reward rules and troop cards.
    figures[446:504, 49:112] = inside[446:504, 49:112]
    alpha = Image.fromarray((figures * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.65))
    result = Image.new('RGBA', region.size)
    result.putalpha(alpha)
    result.crop((0, 274, 1024, 653)).save(
        ROOT / 'public/assets/hud-native/result-figures.webp', lossless=True)


if __name__ == '__main__':
    main()
