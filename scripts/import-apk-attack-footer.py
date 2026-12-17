#!/usr/bin/env python3
"""Register the 2026 Attack footer, button art and bonus states from the supplied map.sc."""
import json

import numpy as np

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.catalog_entry import run
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, placed_layer, ui_renderer


def generate(archive):
    _, data = attachment_source(archive, 'sc/map.sc')
    scene = SC6(data)
    texts = archive.read('assets/localization/texts.csv')
    strings = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    names = ['ARMY_SCREEN_ARMY_BUTTON', 'MULTIPLAYER_STAR_BONUS', 'STARBONUS_LOCKED_TEXT',
             'STARBONUS_STACK_ACTIVE', 'BUTTON_USE', 'MULTIPLAYER_STAR_BONUS_BOOST_ACTIVE']
    entry = placements(scene, scene.exports['attack_menu_2025'])['bottom_info_02']
    require(entry['id'] == scene.exports['attack_menu_2026_footer'], 'Review Attack footer')
    controls = placements(scene, entry['id'])
    army, bonus = controls['button_edit_army']['id'], controls['starbonus']['id']
    movie = scene.clip(bonus)
    require(movie['labels'] == ['available', 'pending', 'multiply', 'multiply_pending', 'locked'],
            'Review Star Bonus states')
    stars = json.loads((ROOT / 'reference/leagues/star-bonus-19.json').read_bytes())
    slots = placements(scene, bonus)
    require([name for name in slots if name.startswith('reward') and name[6:].isdigit()] ==
            ['reward'+str(n-1) for n in [stars['smallChestStars'], stars['stars']]],
            'Review highlighted snack thresholds')
    positions = [slots['star'+str(i)] for i in range(stars['stars'])]
    require(all(p['id'] == 1422 for p in positions) and
            scene.clip(1422)['labels'] == ['no_star', 'star'], 'Review star symbol')
    states = {}
    for frame, label in enumerate(movie['labels']):
        children = placements(scene, bonus, frame)
        require(children['info'] == slots['info'], 'Review information button')
        if label != 'locked':
            require(all(value == children[name] for name, value in slots.items()
                        if name.startswith(('star', 'reward', 'button_')) and 'tooltip' not in name), 'Review strip positions')
        states[label] = {k: v for k, v in children.items() if 'bounds' in v}
    # The same star symbol is positioned five times, with a common scale.
    for slot, transform, _ in movie['frames'][0]:
        name = movie['names'][slot]
        if name in ('star0', 'star1', 'star2', 'star3', 'star4', 'button_consumable'):
            matrix = scene.matrix(movie['bank'], transform)
            require(matrix[0, 0] == matrix[1, 1] and matrix[0, 1] == matrix[1, 0] == 0,
                    'Review star or snack transform')
            slots[name]['scale'] = float(matrix[0, 0])
    require(scene.clip(1422)['children'] == [54, 1421], 'Review star states')
    shift = scene.matrix(scene.clip(1422)['bank'], scene.clip(1422)['frames'][1][0][1])
    require(shift[0, 2] == 0 and shift[1, 2] == -1, 'Review filled star lift')
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(data), textsSha256=digest(texts),
                labels={k: strings['TID_'+k] for k in names}, entry=entry, controls=controls,
                armyText=placements(scene, army)['text'], states=states, stars=positions,
                info=slots['info'], stacked=slots['stacked'], snack=slots['button_consumable'],
                starLift=float(shift[1, 2]),
                snackText=placements(scene, slots['button_consumable']['id'])['text_use'],
                textures={}, assets={})
    draw, asset = ui_renderer(archive, scene, meta, 'attack-footer')

    def save(name, clip, ids, frame=0, layers=None):
        if layers is None:
            layers = frame_layers(scene, name, clip, ids, frame)
        box = list(map(int, pixel_bounds(np.array([extent(d) for d in layers]))))
        path, blob = asset(name, draw(layers), dict(clip=clip, layers=ids, frame=frame, bounds=box))
        return str(path.relative_to(ROOT)), blob

    yield save('army', army, [1395, 473])
    yield save('panel', bonus, [1686])
    yield save('locked', bonus, [1686, 2167, *([1418] * stars['stars'])], 4)
    yield save('info', slots['info']['id'], [215])
    yield save('snack', slots['button_consumable']['id'], [2164, 484])
    yield save('empty', 1422, [54])
    filled = scene.clip(1422)['children'][1]
    last = len(scene.clip(filled)['frames']) - 1
    yield save('earned', filled, [54, 55], last)
    yield save('highlights', bonus, [2153, 2153])
    # The stack badge has a quarter turn. Stretch its nine-slice before rotation.
    badge = scene.clip(slots['stacked']['id'])
    slot, transform, tint = badge['frames'][0][0]
    matrix = scene.matrix(badge['bank'], transform)
    require(badge['children'][slot] == 2154 and matrix[0, 0] == matrix[1, 1] == 0,
            'Review stacked bonus plate')
    rotate = np.array([[0., -1., 0.], [1., 0., 0.], [0., 0., 1.]])
    layers = [(idx, vertices, rotate @ m, color) for idx, vertices, m, color in
              placed_layer(scene, 2154, rotate.T @ matrix, scene.color(badge['bank'], tint))]
    yield save('stack', slots['stacked']['id'], [2154], layers=layers)
    yield 'reference/hud/attack-footer-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
