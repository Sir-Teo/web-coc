"""Bake the TH18 Guardian card portraits from each default skin's looping menu pose.

PYTHONPATH=scripts NATIVE_ART_CHROMIUM_PATH=/usr/bin/chromium python scripts/native3d/bake_guardian_menu.py [--check]
"""
import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

from native3d import bake_hero_art as bake
from native3d.bake_army_portraits import animation_part, camera_record, pixels_match


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    src = bake.Source(download_missing=True)
    out = bake.ROOT / 'public/assets/hud-native/guardians'
    out.mkdir(parents=True, exist_ok=True)
    size = (350, 340)
    cache, jobs, poses = {}, [], {}
    with TemporaryDirectory() as tmp:
        work = Path(tmp)
        for kind, name in bake.GUARDIANS:
            spec = bake.character_spec(src, kind, 'logic/guardians.csv', name, cache, 'DisplaySkin', ('menu',), ('menu',))
            pose = spec['states']['menu']
            # The field camera looks down on the roof. Match the April 2026 selector's eye-level
            # three-quarter view and leave room on the card for the held hammer or log.
            angle = 0 if kind == 'longshot' else -8
            skin = {**cache['logic/skins.csv'][spec['skin']][0], 'PortraitCameraPosition': '0;1900;6200',
                    'PortraitCameraLookAt': '0;1700;0', 'PortraitCameraDefaultModelRotation': str(angle)}
            camera = camera_record(skin, pose['scale'], 'info', size)
            info = bake.prepare(src, spec, None, None, work, portrait=camera, portrait_sequence='full')
            jobs.append(info['job'])
            poses[kind] = dict(clip=pose['file'], modelRotation=angle, loopStart=info['states']['menu']['loopStart'],
                               fps=round(info['states']['menu']['fps'], 3))
        bake.run_renderer(work, jobs, False)
        for kind, timing in poses.items():
            stride = size[0] * size[1] * 4
            raw = (work / f'{kind}-frames.bin').read_bytes()
            frames = [Image.frombytes('RGBA', size, raw[i:i + stride]) for i in range(0, len(raw), stride)]
            start = timing['loopStart']
            still = frames[start]
            path = out / f'{kind}.webp'
            if check:
                with Image.open(path) as im:
                    bake.require(pixels_match(still, im), f'{kind}: still pose differs')
            else:
                still.save(path, 'WEBP', lossless=True, method=5)
            timing['frames'] = len(frames)
            timing['introMs'] = animation_part(out / f'{kind}-intro.webp', frames[:start], timing['fps'], 1, check)
            timing['loopMs'] = animation_part(out / f'{kind}-loop.webp', frames[start:], timing['fps'], 0, check)
    content = json.dumps(dict(poses=poses, sources=src.pins), indent=2) + '\n'
    manifest = bake.ROOT / 'reference/hud/guardian-menu-poses.json'
    if check:
        bake.require(manifest.read_text() == content, 'Guardian pose sources or timing differ')
    else:
        manifest.write_text(content)


if __name__ == '__main__':
    main()
