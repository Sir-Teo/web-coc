"""Recover the Guardian selector, card states, banners and English labels from client 18.400.21."""
import argparse
import json
import math
from io import BytesIO

from PIL import Image

from native_art.bundle import ROOT, BUNDLE, source
from native_art.sc6 import require
from native_art.source_csv import records, decoded_rows
from native_art.ui_frame import FrameRenderer


def build():
    paths = ['ui/sc/guardians_ui.sc', 'sc/ui.sc', 'localization/texts.csv', 'logic/guardians.csv']
    pins = {r['path']: r['sha256'] for r in json.loads(
        (ROOT / 'reference/full-client/manifest.json').read_text())['files'] if r['path'] in paths}
    window = FrameRenderer(paths[0], pins)
    hud = FrameRenderer(paths[1], pins)
    hud.art = hud.art.with_straight_alpha({0, 2, 3, 5})
    scene = window.scene
    strings = {k: v for k, v, *_ in decoded_rows(source(paths[2], pins))[2:]}
    defs = records(decoded_rows(source(paths[3], pins)))
    files = {}

    def children(node):
        c = scene.clip(node)
        return dict(zip(c['names'], c['children']))

    def write(name, image):
        buf = BytesIO()
        image.save(buf, 'WEBP', lossless=True, method=6)
        files[ROOT / f'public/assets/hud-native/guardians/{name}.webp'] = buf.getvalue()

    def state(node, label):
        # FrameRenderer resolves nested timelines at frame zero. Hold this child's named state.
        c = scene.clip(node)
        c['frames'][0] = original_frames[node][c['labels'].index(label)]

    shell = scene.exports['guardians_ui']
    card = scene.exports['guardians_card']
    parts = children(card)
    currency = children(children(shell)['currency_container'])['currencies']
    switching = [currency, parts['frame_states'], parts['guardian_bg']]
    original_frames = {node: list(scene.clip(node)['frames']) for node in switching}
    state(currency, 'elixir')
    write('window', window.frame(shell, (1046, 656), (-523, -321)))
    # A fixed registration rectangle keeps the inactive portrait and hit targets stationary on selection.
    for name, border, bg in [('card', 'empty', 'not_selected'), ('selected', 'active', 'selected'),
                             ('upgrading', 'inactive', 'not_selected')]:
        state(parts['frame_states'], border)
        state(parts['guardian_bg'], bg)
        omit = [parts[k] for k in ['button_states', 'active_button_states', 'side_button_02', 'side_button_03']]
        write(name, window.frame(card, (336, 402), (-168, -202), omit=omit))
    for group, labels in [('active_button_states', ['activate', 'active', 'inactive']),
                          ('button_states', ['upgrade', 'finish', 'max_level'])]:
        node = parts[group]
        for label in labels:
            i = scene.clip(node)['labels'].index(label)
            # Keep the source alignment even for a state that consists entirely of dynamic text.
            face = window.frame(node, (310, 100), (-155, -50), frame=i)
            if face.getbbox():
                write(label, face)
    # The Info screen assigns icons and progress independently inside the 220 × 58 stat cells.
    for name, export in [('pushback', 'info_icon_wind_power'), ('post-hit', 'info_icon_hit_distance')]:
        icon = hud.frame(hud.scene.exports[export], (120, 120), (-60, -60))
        write(name, icon.crop(icon.getbbox()))
    for cell in ['info_stat_bar_half', 'info_stat_bar_half_02']:
        node = hud.scene.exports[cell]
        clip = hud.scene.clip(node)
        parts = dict(zip(clip['names'], clip['children']))
        omit = {child for key, child in parts.items() if key.startswith('mini_level') or key in ('info', 'stat_icon')}
        if 'progress_bar' not in parts:
            write('stat-plain', hud.frame(node, (220, 58), (-110, -29), omit=omit))
            continue
        bar = hud.scene.clip(parts['progress_bar'])
        segments = dict(zip(bar['names'], bar['children']))
        omit.add(segments['extra'])
        write('stat-empty', hud.frame(node, (220, 58), (-110, -29), omit=omit | {segments['fill']}))
        fill = hud.scene.clip(segments['fill'])
        fill['frames'][0] = fill['frames'][-1]
        write('stat-full', hud.frame(node, (220, 58), (-110, -29), omit=omit))
    info = hud.scene.exports['guardians_info']
    clip = hud.scene.clip(info)
    children_by_name = dict(zip(clip['names'], clip['children']))
    # Match the resting canvas of the three-panel tutorial and replay its authored 60 Hz entrance.
    stop = clip['labels'].index('anim_stop')
    css = ['/* Generated from the guardians_info timeline in sc/ui.sc. */']
    layers = [('title', 'heading'), ('info_item1', '1'), ('info_item2', '2'),
              ('info_item3', '3'), ('button_continue', 'continue')]
    for layer, name in layers:
        child = children_by_name[layer]
        face = hud.frame(info, (980, 640), (-490, -290), frame=stop,
                         omit=set(clip['children']) - {child})
        x, y, right, bottom = face.getbbox()
        write('help-' + name, face.crop((x, y, right, bottom)))
        poses = []
        for index, frame in enumerate(clip['frames'][:stop+1]):
            for i, transform, tint in frame:
                if clip['children'][i] == child:
                    matrix = hud.scene.matrix(clip['bank'], transform)
                    poses.append((index, matrix[1, 2], hud.scene.color(clip['bank'], tint)[0][3],
                                  matrix[0, 0], matrix[1, 1]))
        rest = poses[-1][1]
        while len(poses) > 1 and poses[-1][1:] == poses[-2][1:]:
            poses.pop()
        start, end = poses[0][0], poses[-1][0]
        fps = clip['fps']
        css.append(f'.gd-help .gd-help-{name} {{ left: {x/980:.4%}; top: {y/640:.4%}; '
                   f'width: {(right-x)/980:.4%}; height: {(bottom-y)/640:.4%}; '
                   f'animation: gd-help-in-{name} {(end-start)/fps:.6f}s linear {start/fps:.6f}s backwards; }}')
        css.append(f'@keyframes gd-help-in-{name} {{')
        for index, pos, alpha, sx, sy in poses:
            css.append(f'  {100*(index-start)/(end-start):.3f}% {{ opacity: {alpha:.4f}; '
                       f'transform: translateY(calc({pos-rest:.3f} * var(--hu))) scale({sx:.4f}, {sy:.4f}); }}')
        css.append('}')
        closing = clip['frames'][clip['labels'].index('anim_close'):]
        css.append(f'.gd-help.closing .gd-help-{name} {{ animation: gd-help-out-{name} {len(closing)/fps:.6f}s linear forwards; }}')
        css.append(f'@keyframes gd-help-out-{name} {{')
        for index, frame in enumerate(closing):
            part = next((part for part in frame if clip['children'][part[0]] == child), None)
            if part is None:
                css.append(f'  {100*index/(len(closing)-1):.0f}% {{ opacity: 0; }}')
                continue
            _, tr, tint = part
            m = hud.scene.matrix(clip['bank'], tr)
            alpha = hud.scene.color(clip['bank'], tint)[0][3]
            css.append(f'  {100*index/(len(closing)-1):.0f}% {{ opacity: {alpha:.4f}; '
                       f'transform: translateY(calc({m[1,2]-rest:.3f} * var(--hu))) scale({m[0,0]:.4f}, {m[1,1]:.4f}); }}')
        css.append('}')
    files[ROOT / 'src/ui/guardian-help-entry.css'] = ('\n'.join(css) + '\n').encode()
    rows = {}
    for kind, key in [('longshot', 'InfernoArtillery'), ('smasher', 'MeleeAreaaaa'), ('logger', 'Logger')]:
        row = defs[key][0]
        node = hud.scene.exports[row['BannerExportName']]
        face = hud.frame(node, (1200, 1000), (-600, -500))
        write('banner-' + kind, face.crop(face.getbbox()))
        rows[kind] = dict(name=strings[row['TID']], subtitle=strings[row['ShortInfoTID']],
                          description=strings[row['InfoTID']].replace('\\n', '\n'))
    for name, export in [('field', 'buildingbutton_guardians'), ('phone-field', 'iphone_buildingbutton_guardians')]:
        im = hud.frame(hud.scene.exports[export], (220, 220), (-110, -110))
        write(name, im.crop(im.getbbox()))
    text = {key: strings['TID_' + tid] for key, tid in dict(title='GUARDIANS_MENU_TITLE',
        active='GUARDIAN_MENU_SELECT_ACTIVE', select='GUARDIAN_MENU_SELECT_ACTIVATE',
        busy='GUARDIAN_MENU_SELECT_INACTIVE', upgrading='GUARDIAN_MENU_STATUS_UPGRADING',
        upgrade='BUTTON_UPGRADE', cancel='BUTTON_CANCEL', finish='BUTTON_SPEEDUP').items()}
    text['stats'] = {key: strings['TID_' + tid].removesuffix(' <number>') for key, tid in dict(
        hp='HITPOINTS', dps='DPS', pushback='KNOCKBACK', postHit='PIERCE_RANGE', range='INFO_RANGE',
        type='INFO_DAMAGE_TYPE', targets='INFO_TARGET_TYPE', speed='MOVEMENT_SPEED',
        splash='INFO_DAMAGE_TYPE_AOE', both='INFO_TARGET_TYPE_GROUND_AND_AIR',
        tiles='INFO_RANGE_VALUE').items()}
    text['helpTitle'] = strings['TID_GUARDIANS_INFO_SCREEN_TITLE']
    text['continue'] = strings['TID_CONTINUE']
    text['help'] = [strings['TID_GUARDIANS_INFO_SCREEN_ITEM_' + str(i)] for i in range(1, 5)]
    # Only the forward idle direction is needed on the roof. Keep the complete battle atlases deferred.
    cells, timers = [], {}
    for kind in rows:
        folder = ROOT / 'public/assets/guardians-native' / kind
        idle = json.loads((folder / 'atlas.json').read_text())['states']['idle']
        frames = idle['frames'][2]
        timers[kind] = dict(first=len(cells), count=len(frames), fps=idle['fps'])
        with Image.open(folder / frames[0]['image']) as sheet:
            for f in frames:
                x, y = f['x'], f['y']
                cells.append((sheet.crop((x, y, x + f['w'], y + f['h'])), f['anchorX'], f['anchorY']))
    ax, ay = max(x for _, x, _ in cells), max(y for _, _, y in cells)
    width = ax + max(im.width - x for im, x, _ in cells)
    height = ay + max(im.height - y for im, _, y in cells)
    columns = 8
    idle_sheet = Image.new('RGBA', (columns * width, math.ceil(len(cells) / columns) * height))
    for i, (im, x, y) in enumerate(cells):
        idle_sheet.paste(im, (i % columns * width + ax - x, i // columns * height + ay - y))
    write('roof', idle_sheet)
    roof = dict(frameWidth=width, frameHeight=height, anchorX=ax, anchorY=ay, poses=timers)
    data = dict(bundle=BUNDLE, sources=pins, text=text, guardians=rows, roof=roof)
    files[ROOT / 'reference/hud/guardians.json'] = (json.dumps(data, indent=2) + '\n').encode()
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for path, content in build().items():
        if args.check:
            require(path.read_bytes() == content, f'Output differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
