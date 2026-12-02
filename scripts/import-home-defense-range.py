"""Project the client's white range strip around a circular Home defense footprint."""
import argparse
from io import BytesIO

import numpy as np
from PIL import Image

from native_art.bundle import ROOT, source

path = 'image/range.png'
pins = {path: 'aeb071fb21bf01fe0ef0aaffdd40cd10ad93752a4ddf4e3818330638432ce616'}
strip = np.asarray(Image.open(BytesIO(source(path, pins))).convert('RGBA'))
assert strip.shape == (32, 2, 4) and np.all(strip[:, :, :3] == 255)
# The native strip is brightest at row two, fading toward the center of the footprint.
# Band width and opacity were fitted to the clear grass arc in Supercell's level 11 still.
profile = strip[:, :, 3].mean(axis=1)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true')
check = parser.parse_args().check
# The older Mortar reference has a wider rim. Its two colors use the same alpha profile.
# The northeastern Air Defense in Clash Ninja's June 2024 Tactical Overview frame
# has a 433-pixel diameter. Its clear eastern grass arc gives a narrower, brighter strip.
for name, size, width, opacity in [('defense-range', 1024, .102, .73),
                                   ('mortar-range', 1024, .18, 1),
                                   ('tactical-range', 512, .096, .79)]:
    y, x = np.ogrid[:size, :size]
    inside = 1 - np.hypot((x + .5) * 2 / size - 1, (y + .5) * 2 / size - 1)
    alpha = np.interp(inside / width * 32 - .5, np.arange(32), profile, left=0, right=0)
    pixels = np.full((size, size, 4), 255, dtype=np.uint8)
    pixels[:, :, 3] = np.rint(opacity * alpha).astype(np.uint8)
    result = BytesIO()
    Image.fromarray(pixels).save(result, 'WEBP', lossless=True, method=6)
    output = ROOT / 'public/assets/hud-native' / (name + '.webp')
    if check:
        assert result.getvalue() == output.read_bytes(), f'{name} texture differs'
    else:
        output.write_bytes(result.getvalue())
