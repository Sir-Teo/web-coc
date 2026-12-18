"""Measure default hero idle silhouettes in the supplied 3D character viewport."""
import json
import math

import numpy as np

from native_art.bundle import digest
from native_art.catalog_entry import run
from native_art.sc6 import require
from native_art.source_csv import animation_blocks, decoded_rows, records
from native3d.bake_hero_art import (CHARACTERS, block_states, client_camera, facing_yaw,
                                    fla2, mesh_arrays, rot_y, sample_plan, view_basis)


class Source:
    def __init__(self, archive):
        self.archive = archive
        self.hashes = {}

    def read(self, path):
        data = self.archive.read('assets/' + path)
        self.hashes[path] = digest(data)
        return data


def measure(source, spec, camera):
    state = spec['states']['idle']
    require(not state['lookAtCamera'], 'Review hero facing')
    width, height, distance = spec['viewport']
    require(width == height, 'Review character viewport')
    ppu = width / (2 * distance / 100 * math.tan(math.radians(camera['fov'] / 2)))
    _, up, back = view_basis(camera)
    axes = np.stack([up @ rot_y(facing_yaw(k, back[1]))[:3, :3] for k in range(8)])
    geometry = fla2.Document(source.read(spec['geometry']), spec['geometry'])
    motion = fla2.Document(source.read(state['file']), state['file'])
    # New clips omit redundant range fields. The decoder independently
    # checks the run lengths and consumes every track to its declared end.
    anim = motion.odin['animation']
    anim.setdefault('firstFrame', 0)
    anim.setdefault('lastFrame', anim['keyframeCount'] - 1)
    for node in anim['packed']['nodes']:
        node.setdefault('frameCount', anim['keyframeCount'])
    animation = fla2.Retarget(geometry, motion)
    joints, inverse = geometry.skin(0)
    mesh = mesh_arrays(geometry)
    used = np.unique(mesh['indices'])
    positions = np.column_stack((mesh['position'][used], np.ones(len(used))))
    samples = sample_plan('idle', state, animation.an)[0]
    heights = []
    for i in samples:
        pose = animation.geometry_globals(float(i))
        bones = np.stack([pose[j] @ bind for j, bind in zip(joints, inverse)])
        world = np.einsum('vi,vijk,vk->vj', mesh['weights'][used], bones[mesh['joints'][used]], positions)
        projected = np.einsum('vi,ki->vk', world[:, :3], axes)
        heights.append(np.ptp(projected, axis=0) * state['scale'] * ppu)
    return dict(skin=spec['skin'], geometry=spec['geometry'], idle=state['file'], viewport=spec['viewport'],
                scale=state['scale'], frames=samples, height=round(float(np.median(heights)), 4),
                byHeading=np.median(heights, axis=0).round(4).tolist())


def generate(archive):
    source = Source(archive)
    camera = client_camera(source)
    roster = [entry for entry in CHARACTERS if entry[1] == 'logic/heroes.csv']
    heroes = records(decoded_rows(source.read('logic/heroes.csv')))
    skins = records(decoded_rows(source.read('logic/skins.csv')))
    wanted = set()
    for key, _, name in roster:
        skin = skins[heroes[name][0]['DefaultSkin']][0]
        wanted.add(skin['Animation'])
        require(skin['IsDefaultSkin'] == 'TRUE', 'Review default skin')
    # Unrelated blocks can have no events in this version.
    selected = []
    active = False
    for row in decoded_rows(source.read('csv/animations.csv')):
        if row and row[0]:
            active = row[0] in wanted
        if active:
            selected.append(row)
    blocks = animation_blocks(selected)
    sizes = {}
    for key, _, name in roster:
        skin_name = heroes[name][0]['DefaultSkin']
        skin = skins[skin_name][0]
        row = block_states(blocks[skin['Animation']], ['idle'])['idle'][0]
        state = dict(file=row['SCW'], loop=row['Looping'] == 'TRUE', actionFrame=None,
                     loopStartFrame=int(row['LoopStartFrame'] or 0), scale=int(row['Scale'] or 100)/100,
                     lookAtCamera=row['LookAtCamera'] == 'TRUE')
        spec = dict(skin=skin_name, geometry=skin['Geometry'], states=dict(idle=state),
                    viewport=[int(skin[c]) for c in ('ViewportWidth', 'ViewportHeight', 'CameraDistance')])
        print(key, state['file'], flush=True)
        sizes[key] = measure(source, spec, camera)
    report = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                  camera=camera, heroes=sizes, hashes=source.hashes)
    yield 'reference/heroes/field-size-19.json', (json.dumps(report, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
