#!/usr/bin/env python3
"""Bake the Classic Home leaderboard and the two local Ranked league views."""
import argparse
import json
from io import BytesIO

from PIL import Image

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_frame import FrameRenderer

ASSETS = ROOT / 'public/assets/leagues'
CATALOG = ROOT / 'reference/leagues/ranked-ui.json'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    def output(path, data):
        if check:
            require(path.is_file() and path.read_bytes() == data, f'League output differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)

    def asset(name, image):
        data = BytesIO()
        image.save(data, 'WEBP', lossless=True, method=6)
        output(ASSETS / (name + '.webp'), data.getvalue())

    pins = {r['path']: r['sha256'] for r in json.loads((ROOT/'reference/full-client/manifest.json').read_text())['files']}
    art = FrameRenderer('sc/ui.sc', pins)
    scene = art.scene
    ranked = records(decoded_rows(source('logic/league_tiers.csv', pins)))
    text = {r[0]: r[1] for r in decoded_rows(source('localization/texts.csv', pins)) if len(r) >= 2}
    minimum = int(records(decoded_rows(source('logic/globals.csv', pins)))['RANKED_MIN_TH'][0]['NumberValue'])
    # Both HUD frames keep identical bounds, including the asymmetric transparent gutters.
    face = art.frame(23173, (64, 65), (-34, -34), omit={4428, 22638})
    asset('home-locked', art.frame(23173, face.size, (-34, -34), omit={22638}))
    empty = scene.exports[ranked['Unranked'][0]['LeagueBannerIconHUD']]
    badge = art.frame(empty, (44, 52), (-22, -26))
    # Fit the authored artwork in the 47 x 48 league_badge registration field.
    badge.thumbnail((47, 48), Image.Resampling.LANCZOS)
    face.alpha_composite(badge, ((face.width-badge.width)//2, (face.height-badge.height)//2-1))
    asset('home-unranked', face)
    asset('ranking-info', art.frame(12234, (1200, 120), (0, 0), omit={12226, 12229, 12233}))
    asset('ranking-field', art.frame(12226, (1200, 395), (-600, -235)))
    asset('overview-field', art.frame(12224, (1200, 505), (-600, -235)))
    # The cost text and icons are supplied at runtime from the player's TH row.
    asset('card', art.frame(12189, (268, 464), (0, 0),
                            omit={12171, 12175, 5019}))
    for name, node in [('line', 12159), ('gold-elixir', 12175), ('dark', 5019),
                       ('modifier-info', 11699), ('ranking-guide', 11742), ('shiny', 11116), ('glowy', 11112), ('starry', 10561)]:
        asset(name, art.art.sprite(scene.draw_list(node, 0)))

    labels = {key: text['TID_'+tid] for key, tid in {
        'ranking':'BUTTON_LEAGUE_RANKING', 'overview':'BUTTON_LEAGUE_OVERVIEW',
        'locked':'LEAGUE_OVERVIEW_TOWN_HALL_REQUIREMENT', 'unranked':'LEAGUE_TIER_UNRANKED',
        'signup':'LEAGUE_OVERVIEW_SIGN_UP_INSTRUCTION', 'tournament':'LEAGUE_OVERVIEW_BATTLES_PER_SEASON',
        'daily':'LEAGUE_OVERVIEW_BATTLES_PER_SEASON_LEGENDS', 'bonus':'LEAGUE_BONUS',
        'star':'MULTIPLAYER_STAR_BONUS', 'unlockTitle':'LEAGUE_UNLOCK_TITLE',
        'intro':'JOIN_LEAGUE_TITLE_INFO', 'modifier':'BATTLE_MODE_MODIFIER',
        'shiny':'GEAR_RESOURCE_COMMON', 'glowy':'GEAR_RESOURCE_RARE', 'starry':'GEAR_RESOURCE_EPIC'
    }.items()}
    modifiers = records(decoded_rows(source('logic/battle_modifiers.csv', pins)))
    families, tiers, badges = [], [], {}
    for key, (row, *more) in ranked.items():
        if key == 'Unranked':
            continue
        family = text[row['TIDLeague']]
        export = row['LeagueBannerIcon']
        if export not in badges:
            name = export.removeprefix('icon_2025_league_')
            badges[export] = name
            asset(name, art.frame(scene.exports[export], (160, 164), (-80, -82)))
        if not any(f['name'] == family for f in families):
            families.append(dict(name=family, badge=badges[export]))
        rewards = []
        for index, r in enumerate(more, minimum):
            require(int(r['TH']) == index and r['GoldReward'] == r['ElixirReward'] and
                    r['GoldRewardStarBonus'] == r['ElixirRewardStarBonus'], 'Unexpected league reward schema')
            rewards.append([int(r[k]) for k in ('GoldReward','DarkElixirReward','GoldRewardStarBonus',
                            'DarkElixirRewardStarBonus','CommonOreRewardStarBonus','RareOreRewardStarBonus','EpicOreRewardStarBonus')])
        name = text[row['TIDShort']] if key.startswith('Legendary') else text[row['TID']]
        tier = dict(name=name, badge=badges[export], battles=int(row['MaxBattleCount']),
                    daily=key=='Legendary1', rewards=rewards)
        if 'BattleModifier' in row:
            effects = []
            for effect in modifiers[row['BattleModifier']]:
                if effect.get('Heroes') or effect.get('Guardians'):
                    require(effect['HPMultiplier'] == effect['DamageMultiplier'], 'Unexpected split hero modifier')
                    unit = 'ATK_HERO' if effect.get('Attacker') else 'DEF_GUARDIAN' if effect.get('Guardians') else 'DEF_HERO'
                    label = unit + '_DAMAGE_HP'
                else:
                    require(effect.get('BuildingClass') == 'Any Building', 'Unexpected modifier target')
                    label = 'DEFENSE_DAMAGE'
                change = int(effect['DamageMultiplier']) - 100
                tid = 'TID_MODIFIER_' + label + ('_UP' if change > 0 else '_DOWN')
                effects.append(text[tid].replace('<value>', str(abs(change))))
            tier['effects'] = effects
        else:
            tier['number'] = int(text[row['TIDShort']].rsplit(' ', 1)[1])
        tiers.append(tier)
    require(len(families)==12 and len(tiers)==36, 'League progression changed')
    catalog = dict(minimumTH=minimum, labels=labels, families=families, tiers=tiers)
    output(CATALOG, (json.dumps(catalog, ensure_ascii=False, separators=(',', ':'))+'\n').encode())
    print('Verified league art and 36 divisions from 12 source families.')


if __name__ == '__main__':
    main()
