#!/usr/bin/env python3
"""Recover the Practice result's two foreground masks from the archived game recordings.

Pass the Balloon Parade, Hog Rush and regular attack MP4s identified in raid-result-motion.json.
Requires FFmpeg, Pillow, NumPy and OpenCV. Only black silhouettes with alpha are exported.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import subprocess

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
CAPTURES = [('balloonParade', 130.9), ('hogRush', 202), ('regularAttack', 152.1)]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('recordings', type=Path, nargs=3)
    args = parser.parse_args()
    reference = json.loads((ROOT / 'reference/hud/raid-result-motion.json').read_text())
    fields = []
    for path, (key, seconds) in zip(args.recordings, CAPTURES):
        if sha256(path.read_bytes()).hexdigest() != reference[key]['sha256']:
            raise ValueError(f'Unexpected recording for {key}')
        frame = subprocess.check_output([
            'ffmpeg', '-v', 'error', '-ss', str(seconds), '-i', str(path), '-frames:v', '1',
            '-vf', 'crop=1142:644:53:31:exact=1', '-pix_fmt', 'rgb24', '-threads', '1', '-f', 'rawvideo', '-',
        ])
        fields.append(np.frombuffer(frame, np.uint8).reshape(644, 1142, 3))

    # The foreground stays fixed over three different villages. Select the connected figure
    # in each margin above the grass. Preserve the holes around the Archer's bow and arrow.
    dark = np.median(fields, axis=0)[:, :, :2].max(axis=2) < 37
    for name, left, right, inside in [('archer', 0, 245, 150), ('wizard', 885, 1142, 160)]:
        mask = dark[185:568, left:right].copy()
        if name == 'wizard':
            # The emulator's circular B key sits entirely inside the Wizard's robe.
            mask[203:242, 201:245] = True
        _, pieces = cv2.connectedComponents(np.uint8(mask), connectivity=8)
        if not pieces[255, inside]:
            raise ValueError(f'Could not isolate the {name} silhouette')
        figure = pieces == pieces[255, inside]
        # The grass hides the last part of each robe and the emulator's space key.
        figure = np.pad(figure, ((0, 34), (0, 0)), mode='edge')
        alpha = Image.fromarray(np.uint8(figure) * 255).filter(ImageFilter.GaussianBlur(.7))
        sprite = Image.new('RGBA', alpha.size)
        sprite.putalpha(alpha)
        sprite.save(ROOT / f'public/assets/hud-native/training-result-{name}.webp', lossless=True)


if __name__ == '__main__':
    main()
