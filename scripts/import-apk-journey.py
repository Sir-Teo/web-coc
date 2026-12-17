#!/usr/bin/env python3
"""Extract the Hero Journey reward track from the supplied Hero Hall display list."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import extent, frame_layers, ui_renderer


def generate(archive):
    _, source = attachment_source(archive, 'sc/hero_tavern.sc')
    sc = SC6(source)
    texts = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    # Hero Honey is the internal consumable name for the Mighty Morsel reward.
    raw = archive.read('assets/logic/consumables.csv')
    snack, = records(decoded_rows(raw))['Hero Honey']
    require(all(snack['Boost'+key+'Level'] == 'TRUE' for key in ('Hero','Pet','Equipment')),
            'Review Mighty Morsel combat effects')
    _, ui_source = attachment_source(archive, snack['IconSWF'])
    ui = SC6(ui_source)
    symbol = ui.exports[snack['IconExportName']]
    morsel = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                  tableSha256=digest(raw), displaySha256=digest(ui_source), textures={}, assets={},
                  name=labels[snack['TID']], description=labels[snack['InfoTID']],
                  confirmation=labels['TID_CONSUMABLE_CONFIRM_TITLE'],
                  warning=labels['TID_CONSUMABLE_CLAIM_WARNING'].strip().split('>',1)[1].split('<')[0],
                  overlap=labels[snack['WarnBoosterTID']], source=snack['Name'],
                  icon=snack['IconExportName'], battles=int(snack['BattleUsages']),
                  activationSeconds=int(snack['ActivationExpirySeconds']))
    draw, asset = ui_renderer(archive, ui, morsel, 'journey')
    layers = [7706]
    yield asset('morsel', draw(frame_layers(ui, 'morsel', symbol, layers)), [symbol, *layers])
    yield ROOT / 'reference/hud/morsel-19.json', (json.dumps(morsel, indent=2)+'\n').encode()
    del draw, asset, ui, ui_source
    keys = ['HERO_PROGRESSION_BLACKSMITH_REQUIRED', 'HERO_PROGRESSION_ORE_OVERFLOW_TITLE',
            'HERO_PROGRESSION_ORE_OVERFLOW_BODY', 'HERO_PROGRESSION_EQUIPMENT_OWNED_TITLE',
            'HERO_PROGRESSION_EQUIPMENT_OWNED_OVER_CAP', 'HERO_REWARDS_INFO']
    boxes = archive.read('assets/logic/random_reward_boxes.csv')
    rewards = archive.read('assets/logic/random_rewards.csv')
    box_rows = records(decoded_rows(boxes))
    reward_rows = records(decoded_rows(rewards))
    chests = {}
    for rarity, ore in [('Common', 'shiny'), ('Rare', 'glowy'), ('Epic', 'starry')]:
        box, = box_rows['HeroOreChest'+rarity]
        reward, = reward_rows[box['Reward']]
        require(reward['RewardName'] == rarity + 'Ore', 'Review quest ore type')
        chests[ore] = dict(title=labels[box['TID']], description=labels[box['InfoTID']],
                           open=box['ChestOpenExportName'], instant=box['InstantOpen'] == 'TRUE')
    exports = ['content_rewards', 'reward_platforms', 'hh_top_left', 'hh_bar_checkpoint',
               'hh_current_points', 'hh_track_lock', 'hh_ore_wallet']
    root = sc.exports['reward_platforms']
    frames = sc.clip(root)['labels']
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(source), textsSha256=digest(texts), boxesSha256=digest(boxes),
                rewardsSha256=digest(rewards), chests=chests, labels={k: labels['TID_'+k] for k in keys},
                slots={k: placements(sc, sc.exports[k]) for k in exports}, frames=frames,
                textures={}, assets={})
    # Normalize the frame coordinates to a platform, irrespective of the web scale.
    def bounds(label, layer):
        draws = frame_layers(sc, label, root, [layer], frames.index(label))
        mesh, = draws
        return extent(mesh)

    origin, end = bounds('resource', 76)

    def marker(label, layer):
        low, high = bounds(label, layer)
        x, y = ((low + high) / 2 - origin) / (end - origin)
        return dict(x=round(100*x, 2), y=round(100*y, 2),
                    width=round(100*(high[0]-low[0])/(end[0]-origin[0]), 2))

    clip = sc.clip(root)

    def claimed_alpha(child):
        tint, = [color for slot, _, color in clip['frames'][frames.index('resource_claimed')]
                 if clip['children'][slot] == child]
        return round(sc.color(clip['bank'], tint)[0][3], 4)

    meta['platform'] = dict(lock=marker('resource_locked', 82), check=marker('resource_claimed', 351),
                            claimedAlpha=claimed_alpha(76), prizeAlpha=claimed_alpha(340))
    require((bounds('skin', 79) == bounds('equipment', 79)).all(), 'Review Epic frame')
    draw, asset = ui_renderer(archive, sc, meta, 'journey')
    for name, clip, layers in [
        ('gallery', sc.exports['hh_bg_loop'], [17, 18, 19, 18, 19, 20]),
        ('ore', sc.exports['reward_track_chest_ore'], [75]),
        ('epic', sc.exports['reward_track_epic_equipment'], [68, 69]),
        ('points', sc.exports['hh_top_left'], [274, 39, 40]),
        ('reached', 292, [40]),
        ('previous', sc.exports['hh_track_button_left'], [91, 373]),
        ('next', sc.exports['hh_track_button_right'], [93, 373]),
    ]:
        img = draw(frame_layers(sc, name, clip, layers))
        if name == 'gallery':
            # The same pair of statues and floor spans occurs twice in the looping scene.
            require(img.size == (2548, 491), 'Check gallery repeat distance')
            img = img.crop((0, 0, 1274, 491))
        yield asset(name, img, [clip, *layers])
    for name, frame, layer in [('lock', 'resource_locked', 82), ('check', 'resource_claimed', 351)]:
        yield asset(name, draw(frame_layers(sc, name, root, [layer], frames.index(frame))), [root, layer])
    for label, shape in [('resource', 76), ('skin', 79), ('quest', 80)]:
        index = frames.index(label)
        yield asset(label, draw(frame_layers(sc, label, root, [shape], index)), [root, shape])
    for name, clip in [('fill', 357), ('bar', 358), ('empty', 359)]:
        table, pos = sc.clips[clip]
        shape, = table.values(pos, 5, 'H')
        yield asset(name, draw(list(sc.draw_list(shape, 0))), [clip, shape])
    yield ROOT / 'reference/hud/journey-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Journey export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
