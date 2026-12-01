"""Render the six Classic default skins through their Army and Info portrait cameras (client 18.400.21).

PYTHONPATH=scripts NATIVE_ART_CHROMIUM_PATH=/usr/bin/chromium python scripts/native3d/bake_army_portraits.py
Use --screen info for the Info portrait cameras. Add --check to compare the reproduced pixels. Hold the first frame of the repeating portrait pose, after any entrance animation.
"""
import argparse
import math
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image

from native3d import bake_hero_art as bake
from native_art.source_csv import decoded_rows, records

# Two CSS pixels of detail at the 903 x 498 comparison size, including the empty part of the card.
# Info's hero_model registration field is 264 × 321 scene units.
DIMENSIONS = {'army': (166, 644), 'info': (528, 642)}


def camera_record(skin, model_scale, screen):
    width, height = DIMENSIONS[screen]
    camera = 'PortraitCamera' + screen.capitalize() + 'Screen'
    def vector(key):
        return np.array([int(v) for v in skin[key].split(';')], dtype=float) / 100

    position = vector('PortraitCameraPosition')
    target = vector('PortraitCameraLookAt')
    delta = int(skin[camera + 'AltitudeChange']) / 100
    position[1] += delta
    target[1] += delta
    back = position - target
    back /= np.linalg.norm(back)
    right = np.cross([0., 1., 0.], back)
    right /= np.linalg.norm(right)
    view = np.eye(4)
    view[:3, :3] = [right, np.cross(back, right), back]
    view[:3, 3] = -view[:3, :3] @ position
    angle = int(skin['PortraitCameraDefaultModelRotation'])
    view = view @ bake.rot_y(math.radians(angle)) @ np.diag([model_scale] * 3 + [1.])
    fov = int(skin['PortraitCameraFov']) + int(skin[camera + 'FovAdd'])
    focus = 1 / math.tan(math.radians(fov / 2))
    near, far = .5, 500.
    projection = np.array([[focus * height / width, 0, 0, 0], [0, focus, 0, 0],
                           [0, 0, -(far+near)/(far-near), -2*near*far/(far-near)], [0, 0, -1, 0]])
    return dict(w=width, h=height, modelView=view.T.ravel().tolist(), projection=projection.T.ravel().tolist())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--screen', choices=DIMENSIONS, default='army')
    args = parser.parse_args()
    source = bake.Source(download_missing=True)
    skins = records(decoded_rows(source.read('logic/skins.csv')))
    cache = {}
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        jobs = []
        for entry in (entry for entry in bake.CHARACTERS if entry[1] == 'logic/heroes.csv'):
            key = entry[0]
            spec = bake.character_spec(source, *entry, cache, wanted=('idle', 'menu'), required=('idle', 'menu'))
            skin = skins[spec['skin']][0]
            pose = 'menu' if skin['UseMenuPoseInPortrait'] == 'TRUE' else 'idle'
            spec['states'] = {pose: spec['states'][pose]}
            record = camera_record(skin, spec['states'][pose]['scale'], args.screen)
            info = bake.prepare(source, spec, None, None, work, portrait=record)
            jobs.append(info['job'])
        bake.run_renderer(work, jobs, False)
        for job in jobs:
            key = job['key']
            raw = (work / job['output']).read_bytes()
            frame = Image.frombytes('RGBA', DIMENSIONS[args.screen], raw)
            bake.require(frame.getchannel('A').getbbox(), f'Empty {key} portrait')
            target = bake.ROOT / f'public/assets/hud-native/{args.screen}-hero-{key}.webp'
            if args.check:
                # Allow the existing native renderer's cross-GPU pixel tolerance.
                actual = np.asarray(frame).astype(float)
                stored = np.asarray(Image.open(target).convert('RGBA')).astype(float)
                # Lossless WebP can change the colour behind fully transparent pixels.
                actual[actual[:, :, 3] == 0] = 0
                stored[stored[:, :, 3] == 0] = 0
                error = np.abs(stored - actual)
                bake.require(error.mean() < bake.CHECK_MEAN_TOLERANCE and
                             (error.max(axis=2) > 24).mean() < bake.CHECK_OUTLIER_FRACTION, f'{key} differs')
            else:
                frame.save(target, 'WEBP', lossless=True, method=6)
            print(key, frame.getchannel('A').getbbox())


if __name__ == '__main__':
    main()
