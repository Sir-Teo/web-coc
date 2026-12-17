#!/usr/bin/env python3
"""Measure info_screen_new's gear panel in the supplied SC6 archive."""
import json
import numpy as np

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.catalog_entry import run, verified_tables
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, ui_renderer


def bounds(draws):
    return list(map(int, pixel_bounds(np.array([extent(d) for d in draws]))))


def descriptions(archive, labels):
    table, meta = verified_tables(archive)
    items, abilities = table('character_items'), table('special_abilities')
    previews = json.loads((ROOT/'reference/hud/equipment-previews-19.json').read_bytes())

    def constant(name, key):
        values = {int(row[key]) for row in abilities[name] if key in row}
        require(len(values) == 1, f'Review level-dependent description for {name}')
        return values.pop()

    meta['sources']['localization/texts.csv'] = digest(archive.read('assets/localization/texts.csv'))
    meta['items'] = {}
    for name in previews['levels']:
        row = items['Giant Arrow' if name == 'Piercing Arrow' else name][0]
        text = labels[row['InfoTID']]
        if name == 'Monolith Arrow':
            # "More than N" ends at N. The deactivation check starts at N + 1.
            for token, ability in zip(('<num>', '<num2>'),
                                      (row['MainAbilities'], row['ExtraAbilities'].split(';')[0])):
                text = text.replace(token, str(constant(ability, 'DeactivateAfterHousingSpaceDeployed') - 1))
        if name == 'ElectroAttack':
            drop = constant(row['MainAbilities'], 'ChainAttackDamageReductionPercent')
            text = text.replace('<num>', str(drop))
        require(text and '<' not in text, 'Review description fields for ' + name)
        meta['items'][name] = dict(title=labels[row['TID']], info=text)
    return 'reference/equipment/texts-19.json', (json.dumps(meta, indent=2, ensure_ascii=False)+'\n').encode()


def generate(archive):
    _, blob = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(blob)
    shared = json.loads((ROOT/'reference/hud/building-info-19.json').read_bytes())
    texts = archive.read('assets/localization/texts.csv')
    require(digest(blob) == shared['displaySha256'] and digest(texts) == shared['textsSha256'],
            'Refresh the shared information screen first')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    yield descriptions(archive, labels)
    root = ui.exports['info_screen_new']
    slots = placements(ui, root)
    area = slots['info_area_small']
    parts = placements(ui, area['id'])
    frame = bounds(frame_layers(ui, 'frame', root, [8677, 3831]))
    origin = np.array([area['x'] - frame[0], area['y'] - frame[1]])

    def matrix(name):
        clip = ui.clip(area['id'])
        transform, = (t for i, t, _ in clip['frames'][0] if clip['names'][i] == name)
        return ui.matrix(clip['bank'], transform)

    # The video placeholder is a text field. Its parent scales Y independently of X.
    field = placements(ui, parts['info_video']['id'])['video_field']['bounds']
    video = matrix('info_video')
    corners = [origin + (video @ [x, y, 1])[:2] for x, y in (field[:2], field[2:])]
    meta = dict(version=shared['version'], displaySha256=digest(blob), export=shared['export'],
                frame=frame, area=area, field=field, videoTransform=video[:2].round(6).tolist(),
                window=np.array(corners).flatten().round(2).tolist(),
                rarity={}, resources=[], textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'gear-info')

    def art(name, clip, layers, index=0):
        draws = frame_layers(ui, name, clip, layers, index)
        path, png = asset(name, draw(draws), dict(clip=clip, layers=layers, frame=index,
                                                 bounds=bounds(draws)))
        return str(path.relative_to(ROOT)), png

    yield art('border', area['id'], [parts['video_border']['id']])
    badge = slots['gear_rarity']
    for index, (tier, layer) in enumerate([('COMMON', 12276), ('EPIC', 12277), ('LEGENDARY', 12278)]):
        key, = placements(ui, badge['id'], index)
        require(key == 'TID_GEAR_RARITY_' + tier, 'Review gear rarity order')
        name = tier.lower()
        yield art(name, badge['id'], [layer], index)
        meta['rarity'][tier] = dict(label=labels[key], asset=name)

    resources = placements(ui, parts['herogear_resources']['id'])
    counter, = {p['id'] for p in resources.values()}
    yield art('ore', counter, [12025])
    transform = matrix('herogear_resources')
    for key, slot in resources.items():
        point = origin + (transform @ [slot['x'], slot['y'], 1])[:2]
        meta['resources'].append(dict(slot=key, center=point.round(2).tolist()))
    meta['counter'] = dict(scale=transform[0, 0], slots=placements(ui, counter))
    yield 'reference/hud/equipment-info-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
