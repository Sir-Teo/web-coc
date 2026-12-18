#!/usr/bin/env python3
"""Export Town Hall Star Bonus payouts and the horizontal rewards overview from the supplied APK."""
import argparse
import json
from zipfile import ZipFile

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, stretch, ui_renderer


def current_art(sc, draw, asset, item):
    """Bake the additive highlights below the current Town Hall rim and marker."""
    panel = frame_layers(sc, 'panel', item, [18390], 1)
    rim = frame_layers(sc, 'rim', item, [12193, 3817], 1)
    clip = sc.clip(item)
    lights = []
    for slot, transform, tint in clip['frames'][1]:
        if clip['children'][slot] != 13038:
            continue
        require(clip['blending'][slot] == 8, 'Review tier lighting')
        fields, table = sc.clips[13038]
        shape, = fields.values(table, 5, 'H')
        commands = list(sc.commands(shape))
        matrix = sc.matrix(clip['bank'], transform).copy()
        # Stretch across the panel before rotation/reflection. The vertical
        # caps exceed the target height, so compress that axis uniformly.
        width = np.linalg.norm(matrix[:2, 0])
        stretch(commands, np.diag([width, 1., 1.]))
        matrix[:2, 0] /= width
        color = sc.color(clip['bank'], tint)
        lights.append([(idx, vertices, matrix, color) for idx, vertices in commands])
    require(len(lights) == 2, 'Review tier highlights')

    def bounds(layers):
        return pixel_bounds(np.array([extent(layer) for layer in layers]))

    x, y, right, bottom = bounds(rim)
    def aligned(layers):
        left, top, _, _ = bounds(layers)
        image = Image.new('RGBA', (right-x, bottom-y))
        image.paste(draw(layers), (left-x, top-y))
        return image

    rgba = np.array(aligned(panel), dtype=np.float32)
    for layers in lights:
        light = np.asarray(aligned(layers), dtype=np.float32)
        rgba[:, :, :3] += light[:, :, :3] * (light[:, :, 3:] / 255)
    image = Image.fromarray(np.minimum(rgba.round(), 255).astype(np.uint8))
    image.alpha_composite(draw(rim))
    return asset('current', image, [item, 18390, 13038, 13038, 12193, 3817])


def award_art(sc, draw, asset, meta):
    """Use the five settled stars and their original shadows, excluding transient sparks."""
    award = sc.exports['starbonus_window_05']
    slots = placements(sc, award, 1)
    meta['slots']['award'] = slots
    claim = slots['ok_button']['id']
    yield asset('claim', draw(frame_layers(sc, 'claim', claim, [4073, 15482])), [claim, 4073, 15482])
    row = slots['star_anim']['id']
    timeline = sc.clip(row)
    background = frame_layers(sc, 'star sockets', row, [12629]*5 + [15484]*5, -1)
    stars = []
    for slot, transform, tint in timeline['frames'][-1]:
        name = timeline['names'][slot]
        if not name:
            continue
        child = timeline['children'][slot]
        anim = sc.clip(child)
        require(name == f'star{len(stars)+1}' and anim['labels'][-1] == 'anim_end'
                and tint == 65535 and not timeline['blending'][slot], 'Review award star')
        matrix = sc.matrix(timeline['bank'], transform)
        stars.extend(sc.draw_list(child, len(anim['frames'])-1, matrix))
    require(len(stars) == 5, 'Review settled stars')
    # Register sockets and foreground against one crop. Only two images are
    # needed for all six states, using the gaps between stars as clip edges.
    bounds = np.array([extent(layer) for layer in background + stars])
    x, y, right, bottom = pixel_bounds(bounds)
    sheet = Image.new('RGBA', (right-x, 2*(bottom-y)))
    for i, layers in enumerate([background, background+stars]):
        l, t, _, _ = pixel_bounds(np.array([extent(layer) for layer in layers]))
        sheet.paste(draw(layers), (l-x, t-y+i*(bottom-y)))
    boxes = bounds[-5:]
    gaps = (boxes[:-1,1,0]+boxes[1:,0,0])/2
    require(np.all(boxes[:-1,1,0] < boxes[1:,0,0]), 'Overlapping award stars')
    meta['starEdges'] = [0, *[round(float((v-x)*100/(right-x)), 4) for v in gaps], 100]
    yield asset('progress', sheet, [row, 12629, 15484, child])


def generate(archive):
    _, source = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(source)
    table = archive.read('assets/logic/star_bonus.csv')
    globals_csv = archive.read('assets/logic/globals.csv')
    flags = {r[0]: r[1] or r[2] for r in decoded_rows(globals_csv)[2:] if len(r) >= 3}
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    keys = ['TITLE_STARBONUS_TOWNHALL_INFO', 'BUTTON_STARBONUS_TOWNHALL_INFO',
            'MULTIPLAYER_STAR_BONUS', 'TITLE_CATEGORY_RESOURCES', 'TITLE_CATEGORY_ORES']
    groups = records(decoded_rows(table))
    columns = dict(gold='Gold', elixir='Elixir', dark='DarkElixir', shiny='CommonOre',
                   glowy='RareOre', starry='EpicOre')
    small, large = groups['StarBonusSmall'], groups['StarBonusLarge']
    playable = len(json.loads((ROOT/'reference/shop/construction-19.json').read_bytes())
                   ['buildings']['townhall']['gates'])
    require(len(small) == len(large) >= playable, 'Review Town Hall coverage')
    tiers = []
    for level, (early, full) in enumerate(zip(small, large), 1):
        require(early['TH'] == full['TH'] == str(level), 'Review Star Bonus order')
        require(early['ChestReward'] == 'StarBonusChestSmall' and
                full['ChestReward'] == 'StarBonusChestLarge', 'Review snack boxes')
        require(all(int(early[col+'Reward']) == 0 for col in columns.values()),
                'Review early resource deposits')
        reward = {key: int(full[col+'Reward']) for key, col in columns.items()}
        require(reward['gold'] == reward['elixir'] and min(reward.values()) >= 0,
                'Review combined resource slot')
        tiers.append(reward)
    labels = {k: labels['TID_'+k] for k in keys}
    data = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                tableSha256=digest(table), globalsSha256=digest(globals_csv),
                stars=int(flags['STAR_BONUS_STAR_COUNT']),
                cooldownMinutes=int(flags['STAR_BONUS_COOLDOWN_MINUTES']),
                multiplier=int(flags['TH_UPGRADE_STAR_BONUS_BOOST_MULTIPLIER']),
                smallChestStars=int(flags['STAR_BONUS_SMALL_REWARD_COUNT']),
                playable=playable, tiers=tiers)
    yield ROOT/'reference/leagues/star-bonus-19.json', (json.dumps(data, indent=2)+'\n').encode()
    window = sc.exports['starbonus_townhall_info_popup']
    item = sc.exports['item_townhall_starbonus']
    require(sc.clip(item)['labels'] == ['default', 'current_league'], 'Review highlighted tier')
    slots = {name: placements(sc, i) for name, i in [('window', window), ('item', item),
                                                     ('resources', 18539), ('ores', 18546)]}
    meta = dict(version=data['version'], displaySha256=digest(source), textsSha256=digest(texts),
                labels=labels, slots=slots, textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'star-bonus')
    yield current_art(sc, draw, asset, item)
    for name, clip, layers, frame in [
            ('window', window, [5965, 4070], 0),
            ('tier', item, [18390], 0),
            ('amount', 18539, [3872, 3872], 0),
            ('ores', 18546, [3872, 3872, 3872], 0),
            ('pair', 18539, [13030], 0),
            ('dark', 18539, [5010], 0),
            ('locked', 18539, [16065], 1),
            ('shiny', 18545, [8058], 0),
            ('glowy', 18541, [8059], 0),
            ('starry', 18543, [7906], 0)]:
        img = draw(frame_layers(sc, name, clip, layers, frame))
        yield asset(name, img, [clip, *layers])
    yield from award_art(sc, draw, asset, meta)
    yield ROOT/'reference/hud/star-bonus-19.json', (json.dumps(meta, indent=2)+'\n').encode()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Star Bonus export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
