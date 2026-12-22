"""Bake the large building portraits of the menus.

The catalog renders each portrait at one pixel per source unit, because the map registers against
those sizes. The packed textures hold 1.53 texels per unit, and a Shop card stretches a small
building up to eight times. This bakes a second set at the size of a Shop card, from the scene
graphs in this repository. A graph is used only if it reproduces the catalog's portrait; pictures
without one are enlarged with a Lanczos kernel, which is smoother than the browser's scaling.

    python3 scripts/menu-portraits.py [--check] [family ...]
"""
import argparse
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from io import BytesIO
import json
from pathlib import Path

import numpy as np
from PIL import Image

from native_art.multiply_scene import compose, nodes
from native_art.sc6 import require

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT/'public/assets/menu-portraits'
INDEX = ROOT/'reference/full-client/menu-portraits.json'
# The height of a Shop card's picture on a three-times phone; a Retina desktop draws 396. The
# rasterizer takes pieces of at most 512 pixels, and few portraits are wide enough to reach that.
WIDTH, HEIGHT = 500, 360
# Every other building already has a portrait of about this size.
KINDS = ['cannon', 'crafting-station', 'helper-hut', 'inferno-tower', 'multi-gear-tower']
# Pictures the menus draw large whose source is not in the repository. They are enlarged.
FLAT = {'treasure-native': '*.png', 'hud-native/v19': 'fancy-[bc]*.png',
        'catalog-native/roster': 'hero-*.png'}
# The largest smoothed difference, of 255, between a graph's render and the catalog's portrait.
TOLERANCE = 12
GRAPH = {'exports', 'shapes', 'clips', 'matrices', 'colors', 'textures'}


class Page:
    """A page kept as bytes: float textures of every page would take gigabytes."""

    def __init__(self, path):
        self.pixels = np.array(Image.open(path).convert('RGBA'))
        self.shape = self.pixels.shape

    def __getitem__(self, index):
        return self.pixels[index] / 255


def read_json(path):
    return json.loads((ROOT/path).read_text())


def scenes():
    """Each scene graph kept in the repository, as (file, scene name or None, exports)."""
    for folder in ['public/assets/village-native', 'public/assets/defenses-native',
                   'public/assets/decorations-native', 'reference']:
        for path in sorted((ROOT/folder).rglob('*.json')):
            data = json.loads(path.read_text())
            if not isinstance(data, dict):
                continue
            parts = data['scenes'].items() if isinstance(data.get('scenes'), dict) else [(None, data)]
            for name, graph in parts:
                if isinstance(graph, dict) and GRAPH <= graph.keys():
                    yield str(path.relative_to(ROOT)), name, set(graph['exports'])


def load(file, name):
    data = read_json(file)
    graph = data['scenes'][name] if name else data
    for shape in graph['shapes'].values():
        for command in shape:
            vertices = np.array(command[1], dtype=float).reshape(-1, 4)
            vertices[:, 2:] *= 65535  # The rasterizer reads the client's 16-bit units.
            command[1] = vertices.reshape(-1).tolist()
    graph['pages'] = {int(id_): Page(ROOT/'public'/texture['path'])
                      for id_, texture in graph['textures'].items()}
    return graph


def render(parts, bounds, scale):
    """Premultiplied pixels of (graph, export) layers inside `bounds`, in source units."""
    left, top, right, bottom = bounds
    matrix = np.array([[scale, 0, -left * scale], [0, scale, -top * scale], [0, 0, 1]])
    textures, poses = {}, []

    def qualify(layers, graph):
        for layer in layers:
            if 'group' in layer:
                qualify(layer['group'], graph)
            else:
                layer['texture'] = (id(graph), layer['texture'])
        return layers

    for graph, export in parts:
        textures.update({(id(graph), id_): page for id_, page in graph['pages'].items()})
        poses += qualify(nodes(graph, graph['exports'][export], 0, matrix), graph)
    width, height = round((right - left) * scale), round((bottom - top) * scale)
    pixels = compose(poses, textures, max(width, height) + 4)[:height, :width]
    pixels[:, :, :3] = np.minimum(pixels[:, :, :3], pixels[:, :, 3:])  # A PNG holds no light beyond alpha.
    return pixels


def premultiplied(path):
    pixels = np.array(Image.open(path).convert('RGBA')).astype(float) / 255
    pixels[:, :, :3] *= pixels[:, :, 3:]
    return pixels


def difference(a, b):
    """The largest difference between two pictures, of 255, after smoothing. Some pages went through
    a lossy encoder: its noise averages out, a missing or moved part does not."""
    return max(np.abs(np.array(Image.fromarray(((a - b)[:, :, i] * 255).astype('float32'))
                               .resize((max(1, a.shape[1] // 6), max(1, a.shape[0] // 6)), Image.BOX))).max()
               for i in range(4))


def encode(pixels):
    image = Image.fromarray(np.round(np.clip(pixels, 0, 1) * 255).astype('uint8'), 'RGBa')
    output = BytesIO()
    image.convert('RGBA').save(output, 'WEBP', quality=90, method=6)
    return output.getvalue()


def bake_family(job):
    """One family's portraits: (output path, file, whether a scene graph made it)."""
    rows, found = job
    graphs, baked = {}, []
    for row in rows:
        source = premultiplied(ROOT/'public'/row['path'])
        height, width = source.shape[:2]
        scale = max(1, min(WIDTH / width, HEIGHT / height))
        pixels = None
        for choice in found[row['path']]:
            parts = []
            for file, name, export in choice:
                if (file, name) not in graphs:
                    graphs[file, name] = load(file, name)
                parts.append((graphs[file, name], export))
            if difference(render(parts, row['bounds'], 1), source) < TOLERANCE:
                pixels = render(parts, row['bounds'], scale)
                break
        native = pixels is not None
        if not native:
            # Lanczos rings: keep color at or below alpha, as premultiplied pixels must be.
            size = round(width * scale), round(height * scale)
            layers = [np.array(Image.fromarray(source[:, :, i].astype('float32')).resize(size, Image.LANCZOS))
                      for i in range(4)]
            pixels = np.clip(np.stack(layers, axis=2), 0, 1)
            pixels[:, :, :3] = np.minimum(pixels[:, :, :3], pixels[:, :, 3:])
        baked.append((row['key'], encode(pixels), native))
    return baked


def portraits():
    """The menu pictures to bake: catalog path, output key, bounds and layered exports."""
    world = [family['slug'] for family in read_json('reference/full-client/world-portraits.json').values()]
    for row in read_json('reference/full-client/catalog.json')['portraits']:
        if row['kind'] in [*world, *KINDS] and row['kind'] != 'archer-tower':
            if row['kind'] == 'builders-hut' and row['level'] > 4:
                continue  # Armed huts have their own portraits.
            yield dict(family=row['kind'], key=f"{row['kind']}/level-{row['level']}", path=row['path'],
                       bounds=row['bounds'], exports=[c['export'] for c in row['components']])
    for row in read_json('reference/decorations/catalog.json')['decorations']:
        art = row['art']
        left, top = round(-art['originX'] * art['width']), round(-art['originY'] * art['height'])
        yield dict(family='decorations-native', key=f"decorations-native/{row['id']}", path=art['path'],
                   bounds=[left, top, left + art['width'], top + art['height']],
                   exports=[row['base'], row['export']])
    for folder, pattern in FLAT.items():
        for path in sorted((ROOT/'public/assets'/folder).glob(pattern)):
            if '-bb-' in path.name:
                continue  # Builder Base heroes are in no menu.
            yield dict(family=folder, key=f'{folder}/{path.stem}', path=f'assets/{folder}/{path.name}',
                       bounds=None, exports=[])


def generate(only):
    holders = defaultdict(list)
    for file, name, exports in scenes():
        for export in exports:
            holders[export].append((file, name))
    families, found = defaultdict(list), {}
    for row in portraits():
        families[row['family']].append(row)
        if not row['exports']:
            found[row['path']] = []
            continue
        first, *rest = [holders[export] for export in row['exports']]
        # Prefer one file for all layers; else the first that holds each.
        choices = [[(*holder, export) for export in row['exports']]
                   for holder in first if all(holder in other for other in rest)]
        if not choices and first and all(rest):
            choices = [[(*holders[export][0], export) for export in row['exports']]]
        found[row['path']] = choices
    jobs = [(rows, {row['path']: found[row['path']] for row in rows})
            for family, rows in families.items() if not only or family in only]
    files, resampled = {}, []
    with ProcessPoolExecutor(max_workers=4) as pool:
        for baked in pool.map(bake_family, jobs):
            for key, data, native in baked:
                files[FOLDER/f'{key}.webp'] = data
                if not native:
                    resampled.append(key)
    index = dict(levels={}, pictures={})
    for family, rows in families.items():
        if family == 'decorations-native' or family in FLAT:
            index['pictures'][family] = [row['key'].rsplit('/', 1)[1] for row in rows]
            continue
        levels = [int(row['key'].rsplit('-', 1)[1]) for row in rows]
        require(levels == list(range(1, len(rows) + 1)), f'Levels of {family}')
        index['levels'][family] = len(rows)
    return files, resampled, json.dumps(index, indent=2) + '\n'


def same(path, data):
    """Encoders differ between library versions, so compare what players see."""
    if not path.exists():
        return False
    a, b = (np.array(Image.open(BytesIO(d)).convert('RGBa')).astype(float) for d in (path.read_bytes(), data))
    return a.shape == b.shape and np.abs(a - b).mean() < 1


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('families', nargs='*', help='only these, such as "wall"')
    args = parser.parse_args()
    files, resampled, index = generate(args.families)
    if args.check:
        changed = [path.name for path, data in files.items() if not same(path, data)]
        require(not changed and INDEX.read_text() == index, 'Changed portraits: ' + ', '.join(changed))
    else:
        for path, data in files.items():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        INDEX.write_text(index)
    print(f"{len(files)} portraits {'checked' if args.check else 'baked'}, "
          f"{sum(map(len, files.values())) / 1e6:.1f} MB; resampled: {', '.join(resampled)}")
