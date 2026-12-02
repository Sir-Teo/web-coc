#!/usr/bin/env python3
"""Export the ground ring for troops whose complete deploy visual is the Deploy emitter."""
import argparse
from io import BytesIO
import json

import numpy as np
from PIL import Image

from native_art.bundle import ROOT, source
from native_art.sc6 import SC6, decode_sctx, require
from native_art.scene_graph import capture_graph, crop_textures
from native_art.source_csv import decoded_rows, records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    pins = {r['path']: r['sha256'] for r in json.loads((ROOT / 'reference/full-client/manifest.json').read_text())['files']}
    def table(path):
        return records(decoded_rows(source(path, pins)))

    characters, effects = table('logic/characters.csv'), table('logic/effects.csv')
    emitter, = table('csv/particle_emitters.csv')['Deploy']
    # The roster index supplies web keys. Read the visual from every character level and effect row.
    troops = json.loads((ROOT / 'reference/troop-sounds/sounds.json').read_text())['troops']
    kinds = []
    sound_only = []
    other_art = ('SWF', 'ExportName', 'AltParticleEmitter', 'SiriusAsset', 'SpawnEffect')
    for kind, troop in troops.items():
        levels = characters.get(troop['name'], [])
        names = {r['DeployEffect'] for r in levels if r.get('DeployEffect')}
        if not names:
            continue
        def ring_only(name):
            rows = effects[name]
            if [r['ParticleEmitter'] for r in rows if r.get('ParticleEmitter')] != ['Deploy']:
                return False
            return all(not any(r.get(k) for k in other_art)
                       and r.get('Scale', '100') == '100' and r.get('LifeTimeScale', '100') == '100'
                       and all(r.get(k, '0') == '0' for k in ('EmitterDelayMs', 'OffsetX', 'OffsetY', 'OffsetZ', 'CameraShake', 'CameraShakeTimeMS'))
                       for r in rows)
        if all(ring_only(name) for name in names):
            kinds.append(kind)
        elif all(r.get('Sound') and not r.get('ParticleEmitter') and not any(r.get(k) for k in other_art)
                 and not int(r.get('CameraShake') or 0) and not int(r.get('CameraShakeTimeMS') or 0)
                 for name in names for r in effects[name]):
            sound_only.append(kind)
    require({'balloon', 'healer', 'babydragon'}.issubset(sound_only) and 'dragon' not in sound_only,
            'Sound-only deployment bindings changed')
    require({'wizard', 'archer', 'swordsman', 'goblin'}.issubset(kinds) and 'giant' not in kinds,
            'Standard deployment bindings changed')
    path, name = emitter['ParticleSwf'], emitter['ParticleExportName']
    scene = SC6(source(path, pins))
    graph = capture_graph(scene, {name: scene.exports[name]})
    pages = {p for draws in graph['shapes'].values() for p, _ in draws}
    decoded = {p: decode_sctx(source('sc/' + scene.textures[p]['external'], pins)) for p in pages}
    images, _, runtime = crop_textures(graph, decoded, 'assets/hud-native')
    require(len(images) == 1, 'Deployment ring page count changed')
    output = 'assets/hud-native/deployment-ring.webp'
    next(iter(runtime['textures'].values()))['path'] = output
    data = BytesIO()
    # The source stores the white rim multiplied by opacity. WebGL multiplies a decoded
    # straight-alpha browser image on upload, so keeping the source RGB makes it gray.
    rgba = np.asarray(next(iter(images.values())), dtype=np.float32)
    rgb, alpha = rgba[:, :, :3], rgba[:, :, 3:]
    np.divide(rgb * 255, alpha, out=rgb, where=alpha > 0)
    image = Image.fromarray(np.clip(np.rint(rgba), 0, 255).astype('uint8'))
    image.save(data, format='WEBP', lossless=True, method=6, exact=True)
    metadata = dict(kinds=sorted(kinds), soundOnlyKinds=sorted(sound_only), emitter=emitter)
    for rel, content in [('public/' + output, data.getvalue()),
                         ('reference/hud/deployment-ring.json', (json.dumps(metadata, indent=2) + '\n').encode()),
                         ('reference/hud/deployment-ring-graph.json', (json.dumps(runtime, separators=(',', ':')) + '\n').encode())]:
        if check:
            require((ROOT / rel).read_bytes() == content, f'Deployment ring differs: {rel}')
        else:
            (ROOT / rel).write_bytes(content)


if __name__ == '__main__':
    main()
