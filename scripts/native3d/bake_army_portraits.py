"""Render the six Classic default skins through their Army and Info portrait cameras (client 18.400.21).

PYTHONPATH=scripts NATIVE_ART_CHROMIUM_PATH=/usr/bin/chromium python scripts/native3d/bake_army_portraits.py
Use --screen info for the Info cameras and --animate for the authored entrance and repeating frames.
Add --check to verify the exported timing and pixels. The static version holds the first repeating pose.
"""
import argparse
import json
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


def camera_record(skin, model_scale, screen, size=None):
    width, height = size or DIMENSIONS[screen]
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


def pixels_match(frame, stored):
    # Invisible RGB can change under lossless WebP. Compare visible pixels with the renderer's GPU tolerance.
    actual = np.array(frame.convert('RGBA'))
    expected = np.array(stored.convert('RGBA'))
    actual[actual[:, :, 3] == 0] = 0
    expected[expected[:, :, 3] == 0] = 0
    error = np.abs(expected.astype(np.int16) - actual.astype(np.int16))
    return error.mean() < bake.CHECK_MEAN_TOLERANCE and (error.max(axis=2) > 24).mean() < bake.CHECK_OUTLIER_FRACTION


def animation_part(path, frames, fps, repeats, check):
    # Round cumulative native timestamps so the WebP's integer milliseconds do not drift.
    times = [round(1000 * i / fps) for i in range(len(frames) + 1)]
    def matches(exact_alpha):
        with Image.open(path) as stored:
            bake.require(stored.info['loop'] == repeats and stored.size == frames[0].size, f'{path}: playback differs')
            # libwebp can merge adjacent identical frames while preserving their full duration.
            index = 0
            for j in range(stored.n_frames):
                stored.seek(j)
                stored.load()
                end = stored.info['timestamp'] + stored.info['duration']
                rgba = stored.convert('RGBA')
                while index < len(frames) and times[index] < end:
                    if not pixels_match(frames[index], rgba):
                        return False
                    if exact_alpha and frames[index].getchannel('A').tobytes() != rgba.getchannel('A').tobytes():
                        return False
                    index += 1
                bake.require(times[index] == end, f'{path}: frame boundary differs')
            bake.require(index == len(frames), f'{path}: cycle length differs')
            return True

    if check:
        bake.require(matches(False), f'{path}: rendered pixels differ')
    else:
        options = dict(save_all=True, append_images=frames[1:], loop=repeats, duration=np.diff(times).tolist(),
                       background=(0, 0, 0, 0))
        frames[0].save(path, 'WEBP', quality=96, alpha_quality=100, method=4, **options)
        # Keep hard outlines and the transparent silhouette on every rendered frame.
        if not matches(True):
            frames[0].save(path, 'WEBP', lossless=True, method=2, **options)
            bake.require(matches(True), f'{path}: lossless verification failed')
    return times[-1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--animate', action='store_true')
    parser.add_argument('--screen', choices=DIMENSIONS, default='army')
    args = parser.parse_args()
    source = bake.Source(download_missing=True)
    skins = records(decoded_rows(source.read('logic/skins.csv')))
    cache = {}
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        jobs = []
        cycles = {}
        for entry in (entry for entry in bake.CHARACTERS if entry[1] == 'logic/heroes.csv'):
            key = entry[0]
            spec = bake.character_spec(source, *entry, cache, wanted=('idle', 'menu'), required=('idle', 'menu'))
            skin = skins[spec['skin']][0]
            pose = 'menu' if skin['UseMenuPoseInPortrait'] == 'TRUE' else 'idle'
            spec['states'] = {pose: spec['states'][pose]}
            record = camera_record(skin, spec['states'][pose]['scale'], args.screen)
            sequence = ('loop' if args.screen == 'army' else 'full') if args.animate else None
            info = bake.prepare(source, spec, None, None, work, portrait=record, portrait_sequence=sequence)
            jobs.append(info['job'])
            if args.animate:
                state = info['states'][pose]
                cycles[key] = dict(skin=spec['skin'], pose=pose, clip=spec['states'][pose]['file'],
                                   fps=round(state['fps'], 4), frames=state['info']['nativeRange'][1] + 1, loopStart=state['loopStart'])
        bake.run_renderer(work, jobs, False)
        for job in jobs:
            key = job['key']
            raw = (work / job['output']).read_bytes()
            size = DIMENSIONS[args.screen]
            stride = size[0] * size[1] * 4
            prefix = bake.ROOT / f'public/assets/hud-native/{args.screen}-hero-{key}'
            if args.animate:
                cycle = cycles[key]
                start = cycle['loopStart']
                first = start if args.screen == 'army' else 0
                bake.require(len(raw) == stride * (cycle['frames'] - first), f'{key}: missing portrait frames')
                frames = [Image.frombytes('RGBA', size, raw[i:i + stride]) for i in range(0, len(raw), stride)]
                if start:
                    cycle['introMs'] = round(start * 1000 / cycle['fps'])
                    if args.screen == 'info':
                        animation_part(str(prefix) + '-intro.webp', frames[:start], cycle['fps'], 1, args.check)
                cycle['loopMs'] = animation_part(str(prefix) + '-loop.webp', frames[start - first:],
                                                 cycle['fps'], 0, args.check)
                print(key, cycle, flush=True)
            else:
                bake.require(len(raw) == stride, f'{key}: expected one pose')
                frame = Image.frombytes('RGBA', size, raw)
                bake.require(frame.getchannel('A').getbbox(), f'Empty {key} portrait')
                target = prefix.with_suffix('.webp')
                if args.check:
                    with Image.open(target) as stored:
                        bake.require(pixels_match(frame, stored), f'{key} pixels differ')
                else:
                    frame.save(target, 'WEBP', lossless=True, method=6)
                print(key, frame.getchannel('A').getbbox())
        if args.animate:
            target = bake.ROOT / 'reference/hud/hero-portrait-motion.json'
            content = json.dumps(cycles, indent=2) + '\n'
            if args.check:
                bake.require(target.read_text() == content, 'Hero portrait timing differs')
            else:
                target.write_text(content)


if __name__ == '__main__':
    main()
