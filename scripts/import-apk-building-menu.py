#!/usr/bin/env python3
"""Capture the supplied village action faces, keeping live labels and prices separate."""
import argparse
from io import BytesIO
import json
from zipfile import ZipFile

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, rasterize, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import Atlas, extent, frame_layers, pixel_bounds, ui_renderer

# Only static children. Resource choices, timers, notifications and text stay live.
FACES = {
    'magic_item_upgrade': [], 'info': [23154], 'upgrade': [23114], 'speed_up': [23144],
    'train': [23115], 'upgrade_troop': [23107, 23135], 'treasury': [16140], 'rotate': [23184],
    'collect_gold': [24221], 'collect_elixir': [23033], 'collect_dark_elixir': [23031],
    'blacksmith': [7930], 'pets': [23186], 'villager': [7971], 'chiefs_journey': [23189],
    'upgrade_weapon': [23179], 'upgrade_mini_level': [23114, 10451], 'gearup': [23187, 23076],
    'spelltower': [23143], 'seasonal_defence': [11562], 'cancel': [11560],
}
# The game inserts content in placeholders at runtime. Keep our adaptations
# separate from the complete published controls above.
GUARDIANS = {
    'longshot': ('icon_unit_guardian_ranged', 8758),
    'smasher': ('icon_unit_guardian_melee', 8759),
    'logger': ('icon_unit_guardian_logger', 8736),
}
ARROWS = ['move_arrow_' + direction for direction in ('up_left', 'up_right', 'down_left', 'down_right')]
# iPhone exports sometimes use a different static symbol, even for
# controls sharing a label and a background. Preserve repeated placements.
PHONE_LAYERS = {
    'rotaterow': [23148], 'edit_remove': [23156], 'upgrade_multi': [23136],
    'rotate': [23149], 'collect_gold': [24221, 24221], 'collect_elixir': [24222],
    'pets': [23151], 'chiefs_journey': [23157], 'upgrade_weapon': [23134], 'gearup': [23076],
}
CELL = 100
PHONE_CELL = 114
COLUMNS = 5


def load_textures(archive, sc, manifest, textures, draws):
    for texture, *_ in draws:
        if texture not in textures:
            name = sc.textures[texture]['external']
            _, data = attachment_source(archive, 'sc/' + name)
            textures[texture] = Atlas(data)
            textures[texture].source_digest = digest(data)
        manifest['textures'][sc.textures[texture]['external']] = textures[texture].source_digest


def charge_markers(archive, sc, manifest, textures):
    # The mini-level menu chooses one row and one frame per earned or empty slot.
    group = manifest['miniMenu']['mini_levels']['id']
    transform = next(p['matrix'] for p in sc.instances(sc.exports['building_menu_mini_level'], 0)
                     if p['id'] == group)
    require(np.allclose(transform[:2, :2], np.eye(2) * .8, atol=.001), 'Review charge scale')
    rows = placements(sc, group)
    marker = rows['mini_levels_1']['id']
    clip = placements(sc, marker)['mini_level_01']['id']
    require(sc.clip(clip)['labels'] == ['mini_level', 'no_mini_level'], 'Review charge frames')
    for count in (1, 2, 3):
        slots = placements(sc, rows[f'mini_levels_{count}']['id'])
        require(len(slots) == count and all(
            s['id'] == clip and abs(s['x'] - 14 - 31 * i) < .1
            for i, s in enumerate(slots.values())), 'Review charge spacing')
    sheet = Image.new('RGBA', (64, 32))
    for frame in range(2):
        draws = list(sc.draw_list(clip, frame))
        load_textures(archive, sc, manifest, textures, draws)
        sheet.paste(rasterize(draws, textures, [-16, -16, 16, 16]), (frame * 32, 0))
    encoded = BytesIO()
    sheet.save(encoded, format='PNG')
    png = encoded.getvalue()
    path = 'assets/hud-native/v19/building-charges.png'
    manifest['charges'] = dict(path=path, rows=rows, clip=clip, frames=sc.clip(clip)['labels'],
                               sha256=digest(png))
    return ROOT/'public'/path, png


def gameplay_rules(archive, sc, manifest, labels):
    table = archive.read('assets/logic/globals.csv')
    rules = records(decoded_rows(table))
    obstacle_rules = dict(version=manifest['version'], globalsSha256=digest(table),
                          textsSha256=manifest['textsSha256'],
                          growthLimit=int(rules['OBSTACLE_COUNT_MAX'][0]['NumberValue']),
                          shovelLimit=int(rules['SHOVELED_OBSTACLE_MAX_COUNT'][0]['NumberValue']),
                          full=labels['TID_TOO_MANY_SHOVELED_OBSTACLES'])
    yield ROOT / 'reference/obstacles/shovel-19.json', (json.dumps(obstacle_rules, indent=2)+'\n').encode()
    export = 'pop_up_window_small'
    root = sc.exports[export]
    slots = placements(sc, root)
    keys = dict(title='TID_POPUP_CANCEL_UPGRADE_TITLE', prompt='TID_POPUP_CANCEL_UPGRADE',
                supercharge='TID_POPUP_CANCEL_UPGRADE_MINI_LEVEL',
                cancel='TID_BUTTON_CANCEL', okay='TID_BUTTON_OKAY')
    percent = int(rules['BUILD_CANCEL_MULTIPLIER'][0]['NumberValue'])
    require(0 < percent < 100, 'Review upgrade refund multiplier')
    require(rules['ALLOW_CANCEL_BUILDING_CONSTRUCTION'][0]['BooleanValue'] == 'FALSE',
            'Review new construction cancellation')
    meta = dict(version=manifest['version'], displaySha256=manifest['displaySha256'],
                globalsSha256=digest(table), textsSha256=manifest['textsSha256'],
                refundPercent=percent, allowCancelConstruction=False,
                texts={k: labels[v] for k, v in keys.items()}, export=export, slots=slots,
                textures={}, assets={})
    draw, asset = ui_renderer(archive, sc, meta, 'decision')
    meta['fields'] = {key: sc.text_field(slots[key]['id']) for key in ('title', 'text')}
    meta['bounds'] = {}
    for name, clip_id in [('frame', root), ('cancel', slots['no_button']['id']),
                          ('okay', slots['yes_button']['id'])]:
        layers = []
        for part in sc.instances(clip_id, 0):
            if part['name']:
                continue
            require(part['blend'] == 0, 'Unexpected confirmation blend')
            layers.extend(sc.draw_list(part['id'], 0, part['matrix'], part['color']))
        box = pixel_bounds(np.array([extent(layer) for layer in layers]))
        x = y = 0
        if name != 'frame':
            slot = slots['no_button' if name == 'cancel' else 'yes_button']
            x, y = slot['x'], slot['y']
            label = placements(sc, clip_id)['TID_BUTTON_' + name.upper()]
            meta['fields'][name] = sc.text_field(label['id'])
        meta['bounds'][name] = [int(edge + offset) for edge, offset in zip(box, (x, y, x, y))]
        path, png = asset(name, draw(layers), clip_id)
        if name == 'okay':
            # Both windows use the same green face. Verify byte identity.
            existing = path.with_name('upgrade-buy.png')
            require(existing.read_bytes() == png, 'Review shared confirmation button')
            meta['assets'][name]['path'] = str(existing.relative_to(ROOT/'public'))
        else:
            yield path, png
    yield ROOT/'reference/hud/building-cancellation-19.json', (json.dumps(meta, indent=2)+'\n').encode()


def helper_timers(archive, sc, sheet, textures, labels):
    """The cooldown and boost poses share their portrait and background."""
    names = ['villager', 'villager_lab', 'villager_alchemist', 'villager_prospector']
    cell = sheet['cell']
    strip = Image.new('RGBA', (cell * len(names), cell))
    path = sheet['path'].replace('building-menu.png', 'helper-timers.png')
    meta = sheet['helperTimers'] = dict(path=path, faces={}, fields={}, labels={})
    for index, name in enumerate(names):
        action = sheet['faces'][name]
        export = action['export']
        root = sc.exports[export]
        clip = sc.clip(root)
        require(clip['labels'] == ['ready', 'cooldown', 'inactive'] and
                clip['frames'][1][:2] == clip['frames'][2][:2], 'Review helper timer ' + name)
        layers = [clip['children'][i] for i, _, _ in clip['frames'][1][:2]]
        require(layers[1] == action['layers'][1], 'Review helper portrait ' + name)
        draws = frame_layers(sc, export, root, layers, 1)
        load_textures(archive, sc, sheet, textures, draws)
        art = rasterize(draws, textures, [-cell//2, -cell//2, cell//2, cell//2])
        strip.paste(art, (cell * index, 0))
        meta['faces'][name] = dict(index=index, layers=layers)
        for frame, state, caption, value in [
            (1, 'resting', 'TID_BUTTON_TIMER_AVAILABLE_IN', 'time'),
            (2, 'working', 'TID_BOOST_TIME_LEFT', 'time_left'),
        ]:
            slots = placements(sc, root, frame)
            fields = {}
            for key in (caption, value):
                field = sc.text_field(slots[key]['id'])
                fields[key] = dict(bounds=slots[key]['bounds'], fontSize=field['fontSize'],
                                   color='#%06x' % (field['fontColor'] & 0xffffff), font=field['font'])
            require(meta['fields'].setdefault(state, fields) == fields, 'Review helper timer slots')
            meta['labels'][state] = labels[caption]
    output = BytesIO()
    strip.save(output, format='PNG')
    png = output.getvalue()
    meta.update(sha256=digest(png), rgbaSha256=digest(strip.tobytes()))
    return ROOT / 'public' / path, png


def helper_clock(sc, sheet, textures):
    """Rasterize the active interval at the same parent transform as the static cell."""
    action = sheet['faces']['villager_prospector']
    badge = sheet['helperBadges']['cooldown']
    parent = sc.clip(sc.exports[action['export']])
    [(transform, tint)] = [(t, c) for i, t, c in parent['frames'][0]
                           if parent['children'][i] == badge['layer']]
    matrix = sc.matrix(parent['bank'], transform)
    color = sc.color(parent['bank'], tint)
    clip = sc.clip(badge['layer'])
    labels = [(n, s) for n, s in enumerate(clip['labels']) if s]
    count = len(clip['frames']) - 1
    require(labels == [(0, 'clock_active'), (count, 'clock_inactive')], 'Review helper clock labels')
    frames = [list(sc.draw_list(badge['layer'], n, matrix, color)) for n in range(count)]
    l, t, r, b = map(int, pixel_bounds(np.array([extent(d) for frame in frames for d in frame])))
    # Transparent gutters prevent filtering a neighboring frame at fractional scales.
    box = [l-1, t-1, r+1, b+1]
    width, height = r-l+2, b-t+2
    strip = Image.new('RGBA', (count * width, height))
    for n, frame in enumerate(frames):
        strip.paste(rasterize(frame, textures, box), (n * width, 0))
    path = sheet['path'].replace('building-menu.png', 'helper-clock.png')
    output = BytesIO()
    strip.save(output, format='PNG')
    png = output.getvalue()
    sheet['helperClock'] = dict(path=path, bounds=box, frames=count, fps=clip['fps'],
                                sha256=digest(png), rgbaSha256=digest(strip.tobytes()))
    return ROOT / 'public' / path, png


def action_sheet(archive, sc, manifest, textures, controls, cell, prefix=''):
    sheet = Image.new('RGBA', (cell * COLUMNS, cell * manifest['rows']))
    bounds = [-cell // 2, -cell // 2, cell // 2, cell // 2]
    scale = np.diag([cell / CELL, cell / CELL, 1])
    for index, (key, (base, layers)) in enumerate(controls.items()):
        export = base if base == 'button_cc_defend' else 'buildingbutton_' + base
        if prefix:
            export = prefix + export
            layers = PHONE_LAYERS.get(key, layers)
        root = sc.exports[export]
        used = [24218, *layers]
        draws = frame_layers(sc, export, root, used)
        background = frame_layers(sc, export, root, [24218])
        # Several backgrounds have an authored left offset. Preserve the clip origin
        # so the symbols and text stay registered with the rest of the strip.
        shifted = key.startswith('villager') or key in ('blacksmith', 'chiefs_journey', 'spelltower', 'seasonal_defence')
        expected = ([-59, -57, 56, 57] if prefix else [-51, -50, 49, 50]) if shifted else bounds
        require(list(pixel_bounds(np.array([extent(d) for d in background]))) == expected,
                'Review action registration ' + export)
        background_count = len(background)
        inserts = []
        if key == 'move':
            # Reuse the four directional placement arrows as the web Move glyph.
            for arrow in ARROWS:
                draws.extend(sc.draw_list(sc.exports[arrow], 0, scale @ np.array([[1, 0, 0], [0, 1, -10], [0, 0, 1]])))
                inserts.append(arrow)
        if key in GUARDIANS:
            portrait, shape = GUARDIANS[key]
            require(sc.clip(sc.exports[portrait])['children'] == [8422, shape], 'Guardian portrait changed')
            # Exclude the text field. Place the portrait beneath the switch symbol.
            matrix = np.array([[.4, 0, 0], [0, .4, -12], [0, 0, 1]])
            draws[background_count:background_count] = list(sc.draw_list(shape, 0, scale @ matrix))
            inserts.append(portrait)
        if key == 'guardians':
            # The menu export leaves the icon slot empty. Group all three portraits
            # so this action stays distinct from the single-defender cycle control.
            for who, x, y in [('longshot', -17, -17), ('logger', 17, -17), ('smasher', 0, -8)]:
                portrait, shape = GUARDIANS[who]
                matrix = np.array([[.28, 0, x], [0, .28, y], [0, 0, 1]])
                draws.extend(sc.draw_list(shape, 0, scale @ matrix))
                inserts.append(portrait)
        load_textures(archive, sc, manifest, textures, draws)
        face = rasterize(draws, textures, bounds)
        x, y = index % COLUMNS, index // COLUMNS
        sheet.paste(face, (x * cell, y * cell))
        manifest['faces'][key] = dict(x=x, y=y, export=export, layers=used,
                                      slots=placements(sc, root), rgbaSha256=digest(face.tobytes()))
        if inserts:
            manifest['faces'][key]['inserts'] = inserts
    # Use the spare cells for live state overlays. The native badges extend
    # past the button. Pack them inside a cell and undo the inset in the layout.
    export = prefix + 'buildingbutton_villager_prospector'
    root = sc.exports[export]
    manifest['helperBadges'] = {}
    for index, name in enumerate(('ready', 'cooldown', 'gold_pass'), len(controls)):
        slot = manifest['faces']['villager_prospector']['slots'][name]
        if name != 'gold_pass':
            for key in ('villager', 'villager_lab', 'villager_alchemist'):
                require(manifest['faces'][key]['slots'][name] == slot, 'Review helper slot ' + key)
        draws = frame_layers(sc, export, root, [slot['id']])
        load_textures(archive, sc, manifest, textures, draws)
        dx = -8 if name == 'gold_pass' else 8
        region = [bounds[0]+dx, bounds[1]-8, bounds[2]+dx, bounds[3]-8]
        box = pixel_bounds(np.array([extent(d) for d in draws]))
        require(all(a <= b for a, b in zip(region[:2], box[:2])) and
                all(a >= b for a, b in zip(region[2:], box[2:])), 'Cropped badge ' + name)
        badge = rasterize(draws, textures, region)
        x, y = index % COLUMNS, index // COLUMNS
        sheet.paste(badge, (x * cell, y * cell))
        manifest['helperBadges'][name] = dict(x=x, y=y, dx=dx, dy=-8, layer=slot['id'],
                                              rgbaSha256=digest(badge.tobytes()))
    encoded = BytesIO()
    sheet.save(encoded, format='PNG')
    png = encoded.getvalue()
    manifest.update(sha256=digest(png))
    return png


# Plain action captions. Move reuses the Info face without its painted icon.
CAPTIONS = {
    'info': 'TID_BUTTON_INFO', 'move': 'TID_BUTTON_INFO', 'train': 'TID_BUTTON_TRAIN',
    'upgrade_troop': 'TID_BUTTON_UPGRADE_TROOPS', 'treasury': 'TID_BUTTON_TREASURY',
    'rotate': 'TID_BUTTON_ROTATE', 'blacksmith': 'TID_FEATURE_HERO_GEAR',
    'pets': 'TID_BUTTON_PET_SHOP', 'cancel': 'TID_BUTTON_CANCEL',
    'store': 'TID_BUTTON_STORE_DECO', 'chiefs_journey': 'text',
    'castle_guard': 'Text', 'castle_sleep': 'Text', 'spelltower': 'text',
    'villager': 'text', 'villager_lab': 'text', 'villager_alchemist': 'text',
    'villager_prospector': 'text',
}


def upgrade_layout(sc, standard, phone, meta):
    """Register the independent labels and currency against the square menu cells."""
    title = sc.text_field(standard['menu']['selected_name']['id'])
    meta['title'] = title
    css = ['/* Generated from sc/ui.sc by scripts/import-apk-building-menu.py. */',
           '#context .building-menu .context-info .building-caption {',
           '  color: #%06x;' % (title['fontColor'] & 0xffffff),
           f"  font-size: clamp(15px, calc(var(--tile) * {title['fontSize']} / 100), {title['fontSize']}px);",
           '}']
    for sheet in (standard, phone):
        cell = sheet['cell']
        face = sheet['faces']['upgrade']
        fields = meta.setdefault('fields', {})[face['export']] = {}
        outer = '  ' if sheet is phone else ''
        indent = outer + '  '
        if sheet is phone:
            css.append('@media (max-width: 700px), (max-height: 550px) {')
        css.append(outer + '#context .building-menu .game-btn:is([data-face="upgrade"], [data-face="upgrade_multi"]):has(.upgrade-amount) {')
        def rect(selector, bounds, size=None):
            l, t, r, b = bounds
            css.extend([indent + selector + ' {',
                        f'{indent}  left: calc(100% * {l+cell/2:g} / {cell});',
                        f'{indent}  top: calc(var(--tile) * {t+cell/2:g} / {cell});',
                        f'{indent}  width: calc(100% * {r-l:g} / {cell});',
                        f'{indent}  height: calc(var(--tile) * {b-t:g} / {cell});'])
            if size:
                css.append(f'{indent}  --field-size: calc(var(--tile) * {size} / {cell});')
            css.append(indent + '}')
        for key, selector in [('TID_BUTTON_UPGRADE', '> span:first-child'),
                              ('amount', '.upgrade-amount'), ('amountbig', '.long-price .upgrade-amount')]:
            slot = face['slots'][key]
            field = fields[key] = sc.text_field(slot['id'])
            require(field['font'] == 'Supercell-Magic', 'Review building upgrade typeface')
            rect(selector, slot['bounds'], field['fontSize'])
        for key, icon in meta['assets'].items():
            rect(f'[data-currency="{key}"] .action-price', icon['frames'][face['export']]['bounds'])
        multi = sheet['faces']['upgrade_multi']
        require(multi['slots']['TID_BUTTON_UPGRADE'] == face['slots']['TID_BUTTON_UPGRADE'],
                'Review multi-wall caption')
        amount = multi['slots']['amount']
        field = sc.text_field(amount['id'])
        meta['fields'][multi['export']] = dict(amount=field)
        rect('&[data-face="upgrade_multi"] .upgrade-amount', amount['bounds'], field['fontSize'])
        for key in ('gold', 'elixir'):
            frames = meta['assets'][key]['frames']
            part = multi['slots'][key]['id']
            require(part == frames[face['export']]['layer'], 'Review multi-wall currency artwork')
            draws = frame_layers(sc, multi['export'], sc.exports[multi['export']], [part])
            box = list(map(int, pixel_bounds(np.array([extent(d) for d in draws]))))
            frames[multi['export']] = dict(layer=part, bounds=box)
            # Elixir moves one pixel on desktop, then returns to the shared phone slot.
            if key == 'elixir' or box != frames[face['export']]['bounds']:
                rect(f'&[data-face="upgrade_multi"] [data-currency="{key}"] .action-price', box)
        css.append(outer + '}')
        for name, selector, prefix, label in (
            ('speed_up', '[data-face="speed_up"]', 'finish', 'TID_BUTTON_SPEEDUP'),
            ('clear_gold', '[data-face^="clear_"]', 'clear', 'TID_BUTTON_CLEAR'),
        ):
            action = sheet['faces'][name]
            fields = meta['fields'][action['export']] = {}
            css.append(outer + '#context .building-menu .game-btn' + selector + ' {')
            for key, suffix in [('amount', 'price'), (label, 'caption')]:
                slot = action['slots'][key]
                field = fields[key] = sc.text_field(slot['id'])
                require(field['font'] == 'Supercell-Magic', f'Review {name} typeface')
                rect(f'.{prefix}-{suffix}', slot['bounds'], field['fontSize'])
            css.append(outer + '}')
        # Group equal label rectangles to avoid repeating the same CSS per action.
        groups = {}
        for name, key in CAPTIONS.items():
            slot = sheet['faces'][name]['slots'][key]
            field = sc.text_field(slot['id'])
            require(field['font'] == 'Supercell-Magic', f'Review {name} caption')
            groups.setdefault((*slot['bounds'], field['fontSize']), []).append(name)
        for (l, t, r, b, size), names in groups.items():
            selectors = ', '.join(f'[data-face="{name}"]' for name in names)
            css.append(outer + '#context .building-menu .game-btn:is(' + selectors + ') {')
            rect('> .action-caption', [l, t, r, b], size)
            css.append(outer + '}')
        for name, badge in sheet['helperBadges'].items():
            css.extend([outer + f'#context .building-menu [data-helper-badge="{name}"] {{',
                        f"{indent}left: calc(100% * {badge['dx']} / {cell});",
                        f"{indent}top: calc(var(--tile) * {badge['dy']} / {cell});",
                        outer + '}'])
        timers = sheet['helperTimers']
        css.append(outer + '#context .building-menu [data-hut-role] {')
        css.append(f"{indent}--timer-art: url('/{timers['path']}');")
        for name, face in timers['faces'].items():
            pos = face['index'] * 100 / (len(timers['faces']) - 1)
            css.append(f'{indent}&[data-face="{name}"] {{ --timer-position: {pos:.6g}%; }}')
        for state, fields in timers['fields'].items():
            for key, field in fields.items():
                selector = '.hut-label' if key.startswith('TID_') else '.hut-time'
                target = f'&[data-hut-state="{state}"] {selector}'
                rect(target, field['bounds'], field['fontSize'])
                if field['color'] != '#ffffff':
                    css.append(f"{indent}{target} {{ color: {field['color']}; }}")
        css.append(outer + '}')
        clock = sheet['helperClock']
        badge = sheet['helperBadges']['cooldown']
        offsets = [badge['dx'], badge['dy']] * 2
        css.append(outer + '#context .building-menu [data-helper-badge="cooldown"] {')
        rect('> .helper-clock', [v-d for v, d in zip(clock['bounds'], offsets)])
        css.extend([f"{indent}--clock-strip: url('/{clock['path']}');",
                    f"{indent}--clock-frames: {clock['frames']};",
                    f"{indent}--clock-period: calc({clock['frames']}s / {clock['fps']});",
                    outer + '}'])
        if sheet is phone:
            css.append('}')
    return ('\n'.join(css + [''])).encode()


def action_prices(archive, sc, textures, standard, phone):
    # Neither building sheet includes the price. Only the game knows which
    # currency to show. Both layouts use identical texels in different slots.
    meta = dict(version=standard['version'], displaySha256=standard['displaySha256'],
                textures={}, assets={})
    for kind in ('gold', 'elixir', 'dark_elixir'):
        frames = {}
        image = None
        for sheet in (standard, phone):
            face = sheet['faces']['upgrade']
            clip = sc.exports[face['export']]
            layer = face['slots'][kind]['id']
            draws = frame_layers(sc, face['export'], clip, [layer])
            load_textures(archive, sc, meta, textures, draws)
            box = list(map(int, pixel_bounds(np.array([extent(d) for d in draws]))))
            icon = rasterize(draws, textures, box)
            require(icon.size == (16, 19) and (image is None or image.tobytes() == icon.tobytes()),
                    'Review action price ' + kind)
            frames[face['export']] = dict(layer=layer, bounds=box)
            image = icon
        path = 'assets/hud-native/v19/action-price-' + kind + '.png'
        output = BytesIO()
        image.save(output, format='PNG')
        png = output.getvalue()
        meta['assets'][kind] = dict(path=path, frames=frames, sha256=digest(png))
        yield ROOT / 'public' / path, png
    yield ROOT / 'src/ui/building-upgrade-layout.css', upgrade_layout(sc, standard, phone, meta)
    yield ROOT / 'reference/hud/action-prices-19.json', (json.dumps(meta, indent=2)+'\n').encode()


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    sc = SC6(display)
    source = archive.read('assets/localization/texts.csv')
    labels = {r[0]: r[1] for r in decoded_rows(source)[2:] if len(r) > 1}
    require(labels['TID_ITEM_LEVEL'].startswith('<item> ') and '<number>' in labels['TID_ITEM_LEVEL'],
            'Review selected building title')
    path = 'assets/hud-native/v19/building-menu.png'
    controls = {key: (key, ids) for key, ids in FACES.items()}
    controls.update(utility=('info', []), move=('info', []))
    controls.update({key: ('cycle_guardians', [23199]) for key in GUARDIANS})
    # Resource and effect variants have their own placement in the same 100px grid.
    controls.update(store=('store', [23142]), clear_gold=('clear', [24221]),
                    clear_elixir=('clear', [24222]), clear_dark=('clear', [24220]),
                    deco_vfx=('deco_vfx', [23198]), deco_vfx_toggle=('deco_vfx_toggle', [23198]))
    # The client selects one of two named siblings on the same button.
    defend = placements(sc, sc.exports['button_cc_defend'])
    for state, layer in [('guard', 'icon_patrol'), ('sleep', 'icon_zzz')]:
        controls['castle_' + state] = ('button_cc_defend', [defend[layer]['id']])
    controls['guardians'] = ('guardians', [])
    controls.update(select_more=('select_more', [23146]), rotaterow=('rotaterow', [23183]),
                    upgrade_multi=('upgrade_multi', [23180]), edit_remove=('edit_remove', [23188]))
    controls.update(villager_lab=('villager_lab', [7973]),
                    villager_alchemist=('villager_alchemist', [7972]),
                    villager_prospector=('villager_prospector', [7974]))
    rows = (len(controls) + 3 + COLUMNS - 1) // COLUMNS
    manifest = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                    textsSha256=digest(source), title=labels['TID_ITEM_LEVEL'],
                    chargeAction=labels['TID_BUTTON_UPGRADE_MINI_LEVEL'],
                    displaySha256=digest(display), textures={}, path=path,
                    cell=CELL, columns=COLUMNS, rows=rows,
                    menu=placements(sc, sc.exports['building_menu']),
                    miniMenu=placements(sc, sc.exports['building_menu_mini_level']), faces={})
    manifest['captions'] = {name: labels[key] if key.startswith('TID_') and name != 'move' else ''
                            for name, key in CAPTIONS.items()}
    manifest['helperNames'] = dict(builder=labels['TID_BUTTON_VILLAGERS'],
                                   lab=labels['TID_RESEARCHER_APPRENTICE'],
                                   alchemist=labels['TID_ALCHEMIST_APPRENTICE'],
                                   prospector=labels['TID_PROSPECTOR_APPRENTICE'])
    manifest['wall'] = dict(select=labels['TID_BUTTON_SELECT_MORE'],
                            rotate=labels['TID_BUTTON_ROTATE_MORE'],
                            remove=labels['TID_EDIT_MODE_REMOVE_BUTTON'])
    manifest['castle'] = dict(guard=labels['TID_CLAN_CASTLE_DEFEND'],
                              sleep=labels['TID_CLAN_CASTLE_SLEEP'],
                              troops=labels['TID_UNIT_STORAGE_CAPACITY'].split(':')[0],
                              spells=labels['TID_SPELL_STORAGE_CAPACITY'].split(':')[0],
                              siege=labels['TID_SIEGE_MACHINE_STORAGE_CAPACITY'].split(':')[0])
    object_keys = dict(stash='TID_BUTTON_STORE_DECO', stashTitle='TID_POPUP_STORE_DECORATION',
                       stashText='TID_POPUP_TEXT_STORE_DECORATION', remove='TID_BUTTON_CLEAR',
                       shovel='TID_BOOSTER_MOVE_OBSTACLE', shovelTitle='TID_SHOVEL_OBSTACLE_CONFIRM_TITLE',
                       shovelText='TID_SHOVEL_OBSTACLE_CONFIRM',
                       storeTitle='TID_POPUP_STORE_OBSTACLE',
                       storeText='TID_POPUP_TEXT_STORE_OBSTACLE',
                       removeTitle='TID_CLEAR_SHOVELED_OBSTACLE_CONFIRM_TITLE',
                       removeText='TID_CLEAR_SHOVELED_OBSTACLE_CONFIRM')
    manifest['objects'] = {k: labels[v] for k, v in object_keys.items()}
    textures = {}
    png = action_sheet(archive, sc, manifest, textures, controls, CELL)
    timers = helper_timers(archive, sc, manifest, textures, labels)
    clock = helper_clock(sc, manifest, textures)
    markers = charge_markers(archive, sc, manifest, textures)
    yield ROOT / 'public' / path, png
    yield ROOT / 'reference/hud/building-menu-19.json', (json.dumps(manifest, indent=2)+'\n').encode()
    # Keep the same grid and keys, so switching device sheets does not rebuild the menu.
    phone = dict(version=manifest['version'], displaySha256=manifest['displaySha256'],
                 textures={}, path='assets/hud-native/v19/phone-building-menu.png',
                 cell=PHONE_CELL, columns=COLUMNS, rows=rows, faces={})
    # Use a common texture cache and record the texture digests used by the second sheet.
    data = action_sheet(archive, sc, phone, textures, controls, PHONE_CELL, 'iphone_')
    for name, face in phone['faces'].items():
        standard = manifest['faces'][name]
        require(face['export'] == 'iphone_' + standard['export']
                and (face['x'], face['y']) == (standard['x'], standard['y']),
                'Review phone export ' + name)
        if name.startswith('collect_'):
            require(face['slots']['TID_BUTTON_COLLECT']['bounds'] == [-50, 13, 53, 49]
                    and standard['slots']['TID_BUTTON_COLLECT']['bounds'] == [-44, 12, 46, 44],
                    'Review Collect label ' + name)
    yield timers
    yield helper_timers(archive, sc, phone, textures, labels)
    yield clock
    yield helper_clock(sc, phone, textures)
    yield ROOT / 'public' / phone['path'], data
    yield ROOT / 'reference/hud/phone-building-menu-19.json', (json.dumps(phone, indent=2)+'\n').encode()
    yield markers
    yield from action_prices(archive, sc, textures, manifest, phone)
    yield from gameplay_rules(archive, sc, manifest, labels)


def check_shipped_actions(manifest):
    path = (ROOT / 'dist' / manifest['path']).with_suffix('.webp')
    size = manifest['cell']
    with Image.open(path) as image:
        require(image.size == (manifest['columns'] * size, manifest['rows'] * size),
                f'Unexpected sheet dimensions: {path}')
        sheet = image.convert('RGBA')
    for name, face in {**manifest['faces'], **manifest['helperBadges']}.items():
        x, y = face['x'] * size, face['y'] * size
        pixels = sheet.crop((x, y, x + size, y + size)).tobytes()
        require(digest(pixels) == face['rgbaSha256'], f'Shipped pixels differ: {path.name} {name}')
    for asset in ('helperClock', 'helperTimers'):
        art = manifest[asset]
        with Image.open((ROOT / 'dist' / art['path']).with_suffix('.webp')) as image:
            require(digest(image.convert('RGBA').tobytes()) == art['rgbaSha256'],
                    'Shipped pixels differ: ' + asset)
    print(path.name, len(manifest['faces']), 'shipped actions verified')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--check-dist', action='store_true',
                        help='Check source files and compare each built WebP cell to the APK render')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        outputs = list(generate(archive))
    for path, data in outputs:
        if args.check or args.check_dist:
            require(path.read_bytes() == data, f'Building action differs: {path}')
            if args.check_dist and path.name.endswith('building-menu-19.json'):
                check_shipped_actions(json.loads(data))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print(len(json.loads(outputs[1][1])['faces']), 'actions per sheet and upgrade confirmation,',
          sum(len(data) for path, data in outputs if path.suffix == '.png'), 'PNG bytes')
