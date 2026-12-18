#!/usr/bin/env python3
"""Verify playable Treasury rules and extract the shared tabs and Resources view."""
import argparse
import json
from zipfile import ZipFile

import numpy as np

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, ui_renderer


def motion(sc, draw, asset, meta):
    """Keep the two source clocks independent. Register all layers to the cropped chest."""
    content = sc.clip(sc.exports['treasury_resources_content'])
    slots = {content['children'][i]: (sc.matrix(content['bank'], x), sc.color(content['bank'], c))
             for i, x, c in content['frames'][0]}
    chest = slots[17941][0]
    require(np.allclose(chest[:2,:2], np.eye(2)), 'Review chest scale')
    bounds = pixel_bounds(np.array([extent(layer) for layer in sc.draw_list(15658, 0)]))
    origin = chest[:2,2] + bounds[:2]
    size = np.array(meta['assets']['loot']['size'])
    css = ['/* Generated from treasury_resources_content by import-apk-treasury.py. */']
    meta['motion'] = {}
    for name, clip_id, shape, indexes, blend in [
            ('halo', 17574, 532, range(2), 0), ('glint', 17941, 15659, range(1,5), 8)]:
        clip = sc.clip(clip_id)
        parent, (mul, add) = slots[clip_id]
        layers = list(sc.draw_list(shape, 0))
        x, y, right, bottom = pixel_bounds(np.array([extent(d) for d in layers]))
        require(x == -right and y == -bottom and not add.any() and np.allclose(mul[:3],1),
                'Review Treasury light registration')
        image = draw(layers)
        yield asset(name, image, [clip_id, shape])
        width, height = image.size
        count = len(clip['frames'])
        duration = count/clip['fps']
        meta['motion'][name] = dict(clip=clip_id, frames=count, fps=clip['fps'], blend=blend)
        family = '.treasury-' + name
        css += [family + ' {',
                f'  width: {100*width/size[0]:.5f}%; height: {100*height/size[1]:.5f}%;',
                f'  left: {100*x/size[0]:.5f}%; top: {100*y/size[1]:.5f}%;',
                # The white light sprites carry premultiplied RGB. Use the original
                # coverage once rather than darkening their translucent edges.
                '  background: white;',
                f'  mask: url("/assets/hud-native/v19/treasury-{name}.png") center / 100% 100%;',
                '}']
        for number, slot in enumerate(indexes, 1):
            require(clip['children'][slot] == shape and clip['blending'][slot] == blend,
                    'Review Treasury animation layers')
            samples = []
            for frame in clip['frames']:
                for index, transform, color in frame:
                    if index != slot:
                        continue
                    matrix = parent @ sc.matrix(clip['bank'], transform)
                    tint, bias = sc.color(clip['bank'], color)
                    require(not bias.any() and np.allclose(tint[:3], 1), 'Review light tint')
                    samples.append(np.r_[matrix[:2,2]-origin, matrix[:2,:2].T.flatten(), tint[3]*mul[3]])
                    break
                else:
                    samples.append(None)
            # Keep the original pose at each fade boundary. An absent layer has zero opacity.
            for t, sample in enumerate(samples):
                if sample is None:
                    pose = samples[t-1] if t and samples[t-1] is not None else next(v for v in samples if v is not None)
                    samples[t] = np.r_[pose[:-1], 0]
            samples = np.array([*samples, samples[0]])
            # Elide interpolable poses with subpixel position and 1% alpha tolerances.
            error = np.array([.25, .25, *([.4/max(width,height)]*4), .01])
            def keys(start, end):
                if end-start <= 1:
                    return [start]
                delta = (samples[start:end+1] - np.linspace(samples[start], samples[end], end-start+1))/error
                worst = np.max(np.abs(delta), axis=1)
                if worst.max() <= 1:
                    return [start]
                middle = start + int(worst.argmax())
                return keys(start,middle) + keys(middle,end)
            track = f'treasury-{name}-{number}'
            css += [f'{family}:nth-of-type({number}) {{ animation: {track} {duration:.6f}s linear infinite; }}',
                    '@keyframes '+track+' {']
            for t in [*keys(0,count), count]:
                a, b, *values, opacity = samples[t]
                matrix = ','.join(f'{v:.5g}' for v in values)
                css.append(f'  {100*t/count:.5f}% {{ opacity: {opacity:.4f}; transform: translate({100*a/width:.4f}%, {100*b/height:.4f}%) matrix({matrix},0,0); }}')
            css.append('}')
    yield ROOT/'src/ui/treasury-motion.css', ('\n'.join(css)+'\n').encode()


def generate(archive):
    _, source = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    halls = archive.read('assets/logic/townhall_levels.csv')
    globals_csv = archive.read('assets/logic/globals.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    keys = ['TAB_TREASURY_RESOURCES', 'TAB_TREASURY_BOOSTERS', 'TREASURY_DESCRIPTION',
            'BUTTON_COLLECT', 'NO_TREASURY_LOOT_TO_COLLECT']
    flags = {r[0]: r[1] or r[2] for r in decoded_rows(globals_csv)[2:] if len(r) >= 3}
    catalog = json.loads((ROOT/'reference/leagues/catalog.json').read_bytes())
    for key, value in [('TREASURY_SIZE_BASED_ON_TH', 'TRUE'), ('USE_TREASURY_WINDOW', 'TRUE'),
                       ('STAR_BONUS_STAR_COUNT', catalog['starBonus']['stars']),
                       ('STAR_BONUS_COOLDOWN_MINUTES', catalog['starBonus']['cooldownMinutes']),
                       ('TH_UPGRADE_STAR_BONUS_BOOST_MULTIPLIER', catalog['townHallBoostMultiplier'])]:
        require(flags[key] == str(value), 'Review ' + key)
    rows = records(decoded_rows(halls))
    profile = json.loads((ROOT/'reference/shop/construction-19.json').read_bytes())
    playable = len(profile['buildings']['townhall']['gates'])
    expansion = json.loads((ROOT/'reference/full-client/home-19.json').read_bytes())
    boosts = json.loads((ROOT/'reference/leagues/townhall-boosts-19.json').read_bytes())
    # Match treasuryCapacity and townHallBoostHours, including the separate expansion tier.
    require(expansion['levels']['townhall']['level'] == playable == len(catalog['treasury']) + 1
            and len(boosts['tiers']) == playable, 'Review playable Treasury tiers')
    final = dict(townhall=playable, boostHours=boosts['tiers'][-1]['stars'], **expansion['treasury'])
    for level, tier in enumerate([*catalog['treasury'], final], 1):
        row, = rows[str(level)]
        hours = int(row['StarBonusBoostHours'])
        require(tier == dict(townhall=level, gold=int(row['TreasuryWarGold']),
                             elixir=int(row['TreasuryWarElixir']), dark=int(row['TreasuryWarDarkElixir']),
                             boostHours=hours), f'Review Treasury tier {level}')
        require(boosts['tiers'][level-1]['stars'] == hours, f'Review Star Bonus duration {level}')
    slots = {k: placements(sc, sc.exports[k]) for k in ['treasury_window', 'treasury_resources_content']}
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts), globalsSha256=digest(globals_csv),
                townHallsSha256=digest(halls), verifiedThrough=playable,
                labels={k: labels['TID_'+k] for k in keys}, slots=slots, textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'treasury')
    tab = slots['treasury_window']['tab0']['id']
    require(tab == slots['treasury_window']['tab1']['id'] and
            sc.clip(tab)['labels'] == ['unselected', 'selected'], 'Review Treasury tabs')
    collect = slots['treasury_resources_content']['collect_button']['id']
    # The opaque chest stays fixed while two small sprites animate independently.
    for name, clip, layers, index in [
            ('tab', tab, [15436], 0), ('selected', tab, [15438], 1),
            ('collect', collect, [15264], 0), ('loot', 17941, [15658], 0)]:
        img = draw(frame_layers(sc, name, clip, layers, index))
        path, data = asset(name, img, [clip, *layers])
        if name == 'collect':
            # Both controls instantiate the same green button mesh at the same size.
            shared = path.with_name('inventory-confirm.png')
            require(shared.read_bytes() == data, 'Review shared Collect / Confirm face')
            meta['assets'][name]['path'] = str(shared.relative_to(ROOT/'public'))
        else:
            yield path, data
    yield from motion(sc, draw, asset, meta)
    yield ROOT / 'reference/hud/treasury-19.json', (json.dumps(meta, indent=2)+'\n').encode()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Treasury export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
