#!/usr/bin/env python3
"""Rebuild the two alternate Goblin battlefields from their pinned client foregrounds."""
import argparse
import json
from io import BytesIO

from native_art.bundle import ROOT, source
from native_art.npc_field import npc_field
from native_art.sc6 import require
from native_art.ui_artwork import Artwork
from native_art.source_csv import decoded_rows, records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    pins = {row['path']: row['sha256'] for row in manifest['files']}
    rows = records(decoded_rows(source('logic/village_backgrounds.csv', pins)))
    def write(path, image, lossless):
        output = BytesIO()
        image.save(output, format='WEBP', lossless=lossless, quality=91, method=6)
        if check:
            require(path.read_bytes() == output.getvalue(), f'Goblin scenery differs: {path.name}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(output.getvalue())

    campaign = ROOT / 'public/assets/environment/campaign'
    for index, name in [(50, 'NPCDefault2'), (51, 'NPCDefault3')]:
        row = rows[name][0]
        require(list(rows)[index] == name and row['HomeType'] == 'NPC', 'NPC background ID changed')
        write(campaign / (row['Foreground'] + '.webp'), npc_field(row, pins), False)
        bases = Artwork(row['BuildingBasesSWF'], pins)
        # NPCDefault2 shares the first field's base atlas. The Payback importer owns
        # its three- and four-tile building plates; reuse those exact files.
        shared = row['BuildingBasesSWF'] == rows['NPCDefault'][0]['BuildingBasesSWF']
        folder = ROOT / 'public/assets/payback' if shared else campaign / 'npc3'
        faces = [f'base_{size}x{size}' for size in ([2, 5] if shared else [2, 3, 4, 5])]
        if not shared:
            faces.extend(['obstacle_base_2x2', 'obstacle_base_3x3'])
        for face in faces:
            write(folder / (face + '.webp'), bases.sprite(bases.scene.draw_list(bases.scene.exports[face], 0)), True)
        print(f'{name}: {row["Foreground"]} and {row["BuildingBasesSWF"]}', flush=True)


if __name__ == '__main__':
    main()
