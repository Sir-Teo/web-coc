#!/usr/bin/env python3
"""Bake the Classic Home leaderboard and the two local Ranked league views."""
import argparse
import json
import struct
from io import BytesIO

import numpy as np
from PIL import Image, ImageChops

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_artwork import Artwork

ASSETS = ROOT / 'public/assets/leagues'
CATALOG = ROOT / 'reference/leagues/ranked-ui.json'


def pixel_bounds(draws):
    xy = np.concatenate([v[:, :2] @ m[:2, :2].T + m[:2, 2] for _, v, m, _ in draws])
    return np.floor(xy.min(0)).astype(int), np.ceil(xy.max(0)).astype(int)


def composite(image, layer, blend):
    if blend == 0:
        image.alpha_composite(layer)
        return
    require(blend in (3, 4, 8), f'Unknown league blend {blend}')
    box = layer.getbbox()
    if not box:
        return
    dst = np.asarray(image.crop(box), dtype=np.float32) / 255
    src = np.asarray(layer.crop(box), dtype=np.float32) / 255
    a, b = src[:, :, 3:], dst[:, :, 3:]
    s, d = src[:, :, :3] * a, dst[:, :, :3] * b
    alpha = a + b * (1 - a)
    if blend == 3:
        rgb = s * d + s * (1 - b) + d * (1 - a)
    elif blend == 4:
        rgb = s + d * (1 - s)
    else:
        rgb = np.minimum(s + d, alpha)
    rgba = np.dstack([rgb / np.maximum(alpha, 1e-8), alpha])
    image.paste(Image.fromarray(np.rint(rgba.clip(0, 1) * 255).astype(np.uint8)), box)


def axis_cuts(length, near, far):
    if length < near + far:
        edge = round(length * near / (near + far))
        return (0, edge, edge, length)
    return (0, near, length - far, length)


class LeagueArt:
    def __init__(self, pins):
        self.art = Artwork('sc/ui.sc', pins)
        self.scene = self.art.scene
        self.grids = self.scene.ds.vector(self.scene.ds.ref(0), 3, 16)

    def grid(self, image, node, matrix, color, origin):
        scene = self.scene
        f, t = scene.clips[node]
        shape, = f.values(t, 5, 'H')
        draws = list(scene.draw_list(shape, 0, color=color))
        low, _ = pixel_bounds(draws)
        base = self.art.sprite(draws)
        matrix_draws = list(scene.draw_list(shape, 0, matrix, color))
        pos, end = pixel_bounds(matrix_draws)
        w, h = end - pos
        require(abs(matrix[0, 1]) < .02 and abs(matrix[1, 0]) < .02, 'Unexpected rotated league grid')
        cuts = struct.unpack('<4f', scene.ds.span(self.grids[f.scalar(t, 11)], 16))
        l, top, r, bottom = np.rint(cuts - np.tile(low, 2)).astype(int)
        sx, sy = (0, l, r, base.width), (0, top, bottom, base.height)
        dx, dy = axis_cuts(w, l, base.width-r), axis_cuts(h, top, base.height-bottom)
        face = Image.new('RGBA', (w, h))
        for i in range(3):
            for j in range(3):
                size = dx[i+1]-dx[i], dy[j+1]-dy[j]
                if min(size) > 0:
                    patch = base.crop((sx[i], sy[j], sx[i+1], sy[j+1]))
                    face.paste(patch.resize(size, Image.Resampling.BILINEAR), (dx[i], dy[j]))
        if matrix[0, 0] < 0:
            face = face.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if matrix[1, 1] < 0:
            face = face.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        image.alpha_composite(face, tuple(pos - origin))

    def paint(self, image, node, origin, matrix, color, omit):
        scene = self.scene
        if node in scene.shapes:
            self.art.paint(image, scene.draw_list(node, 0, matrix, color), origin)
            return
        if node in scene.textfields or node in omit:
            return
        f, t = scene.clips[node]
        if f.field(t, 11):
            self.grid(image, node, matrix, color, origin)
            return
        clip = scene.clip(node)
        dest = image
        mask = None
        for i, transform, tint in clip['frames'][0]:
            child = clip['children'][i]
            if child in scene.modifiers:
                command = scene.modifiers[child]
                if command == 38:
                    require(mask is None, 'Unexpected nested league mask')
                    mask = dest = Image.new('RGBA', image.size)
                elif command == 39:
                    require(mask is dest, 'Missing league mask')
                    dest = Image.new('RGBA', image.size)
                else:
                    require(command == 40 and mask is not None, 'Unexpected league mask end')
                    dest.putalpha(ImageChops.multiply(dest.getchannel('A'), mask.getchannel('A')))
                    image.alpha_composite(dest)
                    mask, dest = None, image
                continue
            mul, add = scene.color(clip['bank'], tint)
            placed = matrix @ scene.matrix(clip['bank'], transform)
            blend = clip['blending'][i]
            layer = Image.new('RGBA', image.size) if blend else dest
            self.paint(layer, child, origin, placed, (color[0]*mul, color[1]+color[0]*add), omit)
            if blend:
                composite(dest, layer, blend)
        require(mask is None, 'Unclosed league mask')

    def frame(self, node, size, origin, omit=()):
        image = Image.new('RGBA', size)
        self.paint(image, node, np.array(origin), np.eye(3), (np.ones(4), np.zeros(4)), omit)
        return image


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
    art = LeagueArt(pins)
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
