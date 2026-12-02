"""Extract Classic Home's two multiplayer cards, their controls and star counter from 18.400.21."""
import argparse
import json
from io import BytesIO

from native_art.bundle import BUNDLE, ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_frame import FrameRenderer


def info_pages(ui, strings, save):
    scene = ui.scene
    shell = scene.exports['battle_mode_info_window']
    clip = scene.clip(shell)
    children = dict(zip(clip['names'], clip['children']))
    origin = (-600, -400)
    def shell_layer(omit, frame=0):
        return ui.frame(shell, (1200, 800), origin, omit=omit, frame=frame)
    base = shell_layer({children['previous'], children['next'], children['tab_1']})
    left, top, right, bottom = base.getbbox()
    save('info-window', base.crop((left, top, right, bottom)))

    def rect(x, y, w, h):
        return [round(n, 4) for n in ((x-origin[0]-left)*100/(right-left), (y-origin[1]-top)*100/(bottom-top),
                                      w*100/(right-left), h*100/(bottom-top))]
    def positions(frame, idx=0):
        return {name: scene.matrix(frame['bank'], matrix)[:2, 2]
                for i, matrix, _ in frame['frames'][idx] if (name := frame['names'][i])}

    tab = children['tab_1']
    for idx, state in enumerate(('selected', 'deselected')):
        face = ui.frame(tab, (400, 200), (-200, -100), frame=idx)
        x, y, r, b = face.getbbox()
        save('info-tab-'+state, face.crop((x,y,r,b)))
    tab_width, tab_height = r-x, b-y
    # The source Close face is already painted into the window.
    face = shell_layer(set(clip['children'])-{children['close_button']})
    x1, y1, x2, y2 = face.getbbox()
    info = {'guideLabel':strings['TID_BUTTON_GUIDE'], 'close':rect(x1+origin[0], y1+origin[1], x2-x1, y2-y1)}
    for frame, (mode, topics) in enumerate([('battle', ['overview', 'shield', 'revenge']),
                                            ('ranked', ['overview', 'prep', 'battle', 'results'])]):
        tabs = positions(clip, frame)
        pages = []
        for i, topic in enumerate(topics):
            name = f'info_content_{mode}_{topic}'
            node = scene.exports[name]
            body = scene.clip(node)
            placed = positions(body)
            art_origin = (-600, -360)
            # Keep the guide control separate from the portrait so it can be activated.
            guides = {body['children'][j] for j,label in enumerate(body['names']) if label == 'button_guide'}
            face = ui.frame(node, (1200, 720), art_origin, omit=guides)
            l, t, r, b = face.getbbox()
            save(f'info-{mode}-{topic}', face.crop((l,t,r,b)))
            marker = next(scene.matrix(body['bank'], matrix)[:2,2] for j,matrix,_ in body['frames'][0]
                          if body['children'][j] == children['content_area'])
            dx, dy = tabs['content_area'] - marker
            rows = []
            for label, field in zip(body['names'],body['children']):
                if not label.startswith('TID_'):
                    continue
                fx, fy = placed[label]
                attr = scene.text_field(field)
                a, q, z, w = attr['bounds']
                rows.append({'text':strings[label], 'rect':rect(fx+a+dx,fy+q+dy,z-a,w-q)})
            tx, ty = tabs[f'tab_{i+1}']
            label = 'PREPARATION' if topic == 'prep' else topic.upper()
            page = {'key':topic, 'label':strings['TID_LEAGUE_INFO_POPUP_TAB_'+label],
                    'tab':rect(tx+x-200,ty+y-100,tab_width,tab_height), 'art':rect(l+art_origin[0]+dx,t+art_origin[1]+dy,r-l,b-t),
                    'rows':rows}
            if guides:
                guide = ui.frame(next(iter(guides)), (400,200), (-200,-100))
                gx, gy = placed['button_guide']
                a,q,z,w = guide.getbbox()
                page['guide'] = rect(a-200+gx+dx,q-100+gy+dy,z-a,w-q)
                save('info-guide', guide.crop((a,q,z,w)))
            pages.append(page)
        info[mode] = {'title':strings['TID_'+mode.upper()+'_MODE_INFO_TITLE'], 'pages':pages}
    return info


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
    data = dict(bundle=BUNDLE, sources=pins, cards=layouts, text=text, info=info_pages(ui, strings, save))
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
