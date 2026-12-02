#!/usr/bin/env python3
"""Export the original texture regions and registered frames of the original first-target crosshair."""
import argparse
from io import BytesIO
import json
import numpy as np
from PIL import Image

from native_art.bundle import ROOT
from native_art.sc6 import require
from native_art.scene_graph import capture_graph, crop_textures
from native_art.ui_artwork import Artwork


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    pins = {row['path']: row['sha256'] for row in manifest['files']}
    path, name = 'sc/ui.sc', 'targeting_reticle'
    art = Artwork(path, pins)
    node = art.scene.exports[name]
    clip = art.scene.clip(node)
    labels = {label: frame for frame, label in enumerate(clip['labels']) if label}
    require(labels == {'AppearStart': 0, 'AppearEnd': 19, 'DisappearStart': 29, 'DisappearEnd': 49}
            and clip['fps'] == 60, 'Crosshair timeline changed')
    graph = capture_graph(art.scene, {name: node})
    pages = {page for draws in graph['shapes'].values() for page, _ in draws}
    straight = art.with_straight_alpha(pages)
    decoded = {p: Image.fromarray(np.rint(straight.textures[p] * 255).astype('uint8')) for p in pages}
    atlas, _, runtime = crop_textures(graph, decoded, 'assets/hud-native/deployment-target')
    outputs = {}
    for page in runtime['textures'].values():
        source_path = page['path']
        page['path'] = source_path.replace('.png', '.webp')
        out = BytesIO()
        atlas[source_path].save(out, format='WEBP', lossless=True, method=6, exact=True)
        outputs['public/' + page['path']] = out.getvalue()
    metadata = dict(source=path, sha256=pins[path], export=name,
                    frames=len(clip['frames']), fps=clip['fps'], labels=labels)
    outputs['reference/hud/deployment-target.json'] = (json.dumps(metadata, indent=2) + '\n').encode()
    outputs['reference/hud/deployment-target-graph.json'] = (json.dumps(runtime, separators=(',', ':')) + '\n').encode()
    for destination, data in outputs.items():
        if check:
            require((ROOT / destination).read_bytes() == data, f'Deployment target differs: {destination}')
        else:
            file = ROOT / destination
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(data)


if __name__ == '__main__':
    main()
