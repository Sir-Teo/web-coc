#!/usr/bin/env python3
"""Export Town Hall Star Bonus payouts and the horizontal rewards overview from the supplied APK."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import frame_layers, ui_renderer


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
    # The current tier has two rotated shine overlays. Keep its tinted panel,
    # border and marker static. Numeric slots and Town Hall icons are dynamic.
    for name, clip, layers, frame in [
            ('window', window, [5965, 4070], 0),
            ('tier', item, [18390], 0),
            ('current', item, [18390, 12193, 3817], 1),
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
