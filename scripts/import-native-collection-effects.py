#!/usr/bin/env python3
"""Export the three Home collection emitters, their SC timelines and source texture regions."""
import argparse
import json
from io import BytesIO

from native_art.bundle import ROOT, source
from native_art.sc6 import SC6, decode_sctx, require
from native_art.scene_graph import capture_graph, crop_textures
from native_art.source_csv import decoded_rows, records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    pins = {r['path']: r['sha256'] for r in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files']}

    def table(path):
        return records(decoded_rows(source(path, pins)))

    resources = table('logic/resources.csv')
    effects = table('logic/effects.csv')
    emitters = table('csv/particle_emitters.csv')
    presentation, used_effects, used_emitters = {}, {}, {}
    roots = set()
    sc = SC6(source('sc/buildings.sc', pins))
    for key, name in [('gold', 'Gold'), ('elixir', 'Elixir'), ('dark', 'DarkElixir')]:
        row, = resources[name]
        effect = row['CollectEffect']
        color = '#' + ''.join(f'{int(row["Text" + c]):02x}' for c in ['Red', 'Green', 'Blue'])
        presentation[key] = dict(effect=effect, color=color)
        used_effects[effect] = effects[effect]
        effect_row, = effects[effect]
        emitter = effect_row['ParticleEmitter']
        used_emitters[emitter] = emitters[emitter]
        require(emitters[emitter][0]['ParticleSwf'] == 'sc/buildings.sc', 'Unexpected particle scene')
        roots.update(r['ParticleExportName'] for r in emitters[emitter])
    graph = capture_graph(sc, {name: sc.exports[name] for name in sorted(roots)})
    used = {t for commands in graph['shapes'].values() for t, _ in commands}
    textures = {t: decode_sctx(source('sc/' + sc.textures[t]['external'], pins))
                if sc.textures[t]['external'] else sc.embedded_texture(t) for t in used}
    images, _, runtime = crop_textures(graph, textures, 'assets/collection-native/texture')
    outputs = {}
    for path, image in images.items():
        data = BytesIO()
        image.save(data, 'WEBP', lossless=True, method=6)
        name = path.removesuffix('.png') + '.webp'
        outputs['public/' + name] = data.getvalue()
        for page in runtime['textures'].values():
            if page['path'] == path:
                page['path'] = name
    pack = dict(resources=presentation, effects=used_effects, emitters=used_emitters, scenes=dict(buildings=runtime))
    outputs['reference/hud/collection-effects.json'] = (json.dumps(pack, separators=(',', ':')) + '\n').encode()
    for path, data in outputs.items():
        target = ROOT / path
        if check:
            require(target.read_bytes() == data, f'Collection output differs: {path}')
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)


if __name__ == '__main__':
    main()
