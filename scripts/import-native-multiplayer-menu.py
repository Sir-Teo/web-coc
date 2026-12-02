"""Extract Classic Home's two multiplayer cards, their controls and star counter from 18.400.21."""
import argparse
import json
from io import BytesIO

from native_art.bundle import BUNDLE, ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_frame import FrameRenderer


def build():
    files = {}
    paths = ('sc/map.sc', 'localization/texts.csv', 'sc/ui.sc', 'logic/league_tiers.csv')
    pins = {f['path']: f['sha256'] for f in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files'] if f['path'] in paths}
    r = FrameRenderer(paths[0], pins)
    scene = r.scene

    def save(name, image):
        out = BytesIO()
        image.save(out, 'WEBP', lossless=True, method=6)
        files[ROOT / f'public/assets/hud-native/multiplayer/{name}.webp'] = out.getvalue()

    def parts(node):
        clip = scene.clip(node)
        return dict(zip(clip['names'], clip['children']))

    def layer(node, omit):
        return r.frame(node, (900, 700), (-450, -350), omit=omit)

    images = set()
    layouts = {}
    for name, export in [('battle', 'casual_mode_default'), ('wide', 'casual_mode_large_card'),
                         ('ranked', 'ranked_mode_default'), ('locked', 'ranked_mode_locked_card')]:
        node = scene.exports[export]
        clip = scene.clip(node)
        children = parts(node)
        base = layer(node, {child for label, child in zip(clip['names'], clip['children']) if label})
        x, y, right, bottom = base.getbbox()
        save(name, base.crop((x, y, right, bottom)))
        w, h = right - x, bottom - y
        layout = {'size': [w, h]}
        for key, target in [('info', 'info'), ('log', 'button_log'), ('search', 'button_attack')]:
            if target not in children or (name == 'ranked' and key == 'search'):
                continue
            child = children[target]
            omit = set(clip['children']) - {child}
            if key in ('log', 'search'):
                omit |= {v for k, v in parts(child).items() if k in ('notification', 'coin_cost')}
            face = layer(node, omit)
            a, b, c, d = face.getbbox()
            layout[key] = [round(100 * f, 4) for f in ((a-x)/w, (b-y)/h, (c-a)/w, (d-b)/h)]
            if key not in images:
                save(key, face.crop((a,b,c,d)))
                images.add(key)
        layouts[name] = layout

    league = records(decoded_rows(source('logic/league_tiers.csv', pins)))['Unranked'][0]
    ui = FrameRenderer(league['IconSWF'], pins)
    badge = ui.frame(ui.scene.exports[league['LeagueBannerIcon']], (400, 400), (-200, -200))
    save('unranked', badge.crop(badge.getbbox()))

    stage = scene.exports['attack_menu_2025']
    panel = parts(stage)['background']
    wood = r.frame(stage, (1600, 1000), (-1000, -500),
                   omit=set(scene.clip(stage)['children']) - {panel})
    save('wood', wood.crop(wood.getbbox()))

    node = scene.exports['attack_menu_2025_footer']
    footer = parts(node)
    face = r.frame(node, (1000, 200), (-800, -110), omit={v for k, v in footer.items() if k})
    save('footer', face.crop(face.getbbox()))
    star = footer['star0']
    filled = parts(star)['star']
    for name, clip, idx in [('empty-star', star, 0), ('star', filled, len(scene.clip(filled)['frames']) - 1)]:
        frame = r.frame(clip, (120, 120), (-60, -60), frame=idx)
        save(name, frame.crop(frame.getbbox()))
    strings = {k:v for k,v,*_ in decoded_rows(source(paths[1], pins))[2:]}
    text = {key:strings['TID_'+tid] for key,tid in dict(battle='MODE_SELECT_CASUAL', ranked='MODE_SELECT_RANKED',
        find='PVP_BUTTON', bonus='MULTIPLAYER_STAR_BONUS', lock='FORGE_SLOT_UNLOCKS', nextHint='BATTLE_MODE_INFO_OVERVIEW_2',
        trophyHint='BATTLE_MODE_INFO_OVERVIEW_3').items()}
    data = dict(bundle=BUNDLE, sources=pins, cards=layouts, text=text)
    files[ROOT/'reference/hud/multiplayer-menu.json'] = (json.dumps(data, indent=2)+'\n').encode()
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for path, data in build().items():
        if args.check:
            require(path.read_bytes() == data, f'Output differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
