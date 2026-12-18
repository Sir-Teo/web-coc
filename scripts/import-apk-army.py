#!/usr/bin/env python3
"""Read the Army overview and training controls from the supplied UI attachment."""
import argparse
import json
import re
from zipfile import ZipFile

import numpy as np

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.ui_atlas import extent, frame_layers, pixel_bounds, stretch, ui_renderer


OVERVIEW_LABELS = {
    'edit': 'TID_TROOP_TRAINING_INFO_TAP_TO_EDIT',
    'heroes': 'TID_ARMY_OVERVIEW_HINT_HEROES',
    'spells': 'TID_ARMY_OVERVIEW_HINT_SPELLS',
    'factory': 'TID_ARMY_OVERVIEW_HINT_SPELLS_BUILD_SPELLFACTORY',
    'siege': 'TID_ARMY_OVERVIEW_HINT_SIEGE',
    'workshop': 'TID_ARMY_OVERVIEW_HINT_SIEGE_BUILD_WORKSHOP',
}

RECIPE_LABELS = {
    'use': 'TID_BUTTON_USE_PRESET',
    'edit': 'TID_BUTTON_EDIT_PRESET',
    'share': 'TID_SHARE_DIALOG_TITLE',
    'create': 'TID_BUTTON_TRAINING_CREATE_NEW_PRESET',
    'saveArmy': 'TID_BUTTON_ARMY_PRESET_SAVE_HERE',
    'cancel': 'TID_BUTTON_CANCEL_PRESET',
    'save': 'TID_BUTTON_SAVE_PRESET',
    'editing': 'TID_EDIT_ARMY_RECIPE_HEADER',
    'rename': 'TID_ARMY_TRAINING_RENAME_LOADOUT_POPUP_TITLE',
    'remove': 'TID_POPUP_CONFIRM_DELETE_RECIPE',
    'confirm': 'TID_POPUP_CONFIRM_DELETE_RECIPE_TEXT',
    'imported': 'TID_ARMY_IMPORT_CONFIRM',
    'castleHint': 'TID_ARMY_OVERVIEW_HINT_CLAN_CASTLE',
}


def recipe_cards(ui, meta, draw, asset, labels):
    item = ui.exports['army_preset_item_2025']
    empty = ui.exports['army_preset_item_empty_2025']
    slots, vacant = placements(ui, item), placements(ui, empty)
    actions = [slots['button_'+name] for name in ('load', 'edit', 'share')]
    require(len({(a['id'], a['x']) for a in actions}) == 1 and
            actions[0]['y'] < actions[1]['y'] < actions[2]['y'], 'Review recipe actions')
    badge = placements(ui, slots['troop_capacity']['id'])['icon']['id']
    require(ui.clip(badge)['labels'] == ['troop', 'potion', 'siege', 'cc'], 'Review capacity poses')
    meta['recipe'] = dict(item=item, empty=empty, handle=slots['reorder'],
        hint=labels['TID_INFO_ARMY_PRESET_DRAG'], labels={k: labels[v] for k, v in RECIPE_LABELS.items()},
        slots={k: slots[k] for k in ('bounds', 'title_edit', 'trash_preset', 'button_load',
            'button_edit', 'button_share', 'button_save_army', 'troop_capacity', 'spell_capacity',
            'siege_capacity', 'cc_capacity', 'scroll_area_army', 'scroll_area_heroes', 'scroll_area_cc')},
        vacant={k: vacant[k] for k in ('bounds', 'button_create', 'button_save_army')})
    hero = ui.exports['hero_item_army_preset']
    pet = ui.exports['hero_item_army_preset_pet']
    plain, paired = placements(ui, hero), placements(ui, pet)
    require(plain['hero'] == paired['hero'] and
            plain['gear1']['id'] == plain['gear2']['id'] == paired['gear1']['id'] == paired['gear2']['id'],
            'Review recipe hero layout')
    outer = placements(ui, plain['gear1']['id'])['background']['id']
    gear = placements(ui, outer)['background']['id']
    require(ui.clip(gear)['labels'] == ['tier1', 'tier2', 'tier3', 'empty'], 'Review recipe equipment')
    meta['recipe']['heroes'] = dict(plain=plain, paired=paired, gear=gear)
    for name, clip, layers, frame in [
        ('recipe-hero', plain['hero']['id'], [15544], 0),
        ('recipe-pet', pet, [5284], 0),
        ('gear-common', gear, [5284], 0),
        ('gear-epic', gear, [5288], 1),
        ('gear-legendary', gear, [5289], 2),
        ('gear-empty', gear, [5290], 3),
        ('reorder', slots['reorder']['id'], [21083], 0),
        ('recipe', item, [5965], 0),
        ('empty', empty, [5965], 0),
        ('rename', slots['title_edit']['id'], [5413], 0),
        ('create', vacant['button_create']['id'], [18054, 5413], 0),
        ('store', vacant['button_save_army']['id'], [13170, 21081], 0),
        ('replace', slots['button_save_army']['id'], [13170, 21082], 0),
        ('siege', badge, [20931], 2),
        ('castle', badge, [15376], 3),
        ('castle-row', item, [20946], 0),
        ('roster', item, [20939], 0),
        ('heroes', item, [20947], 0),
    ]:
        image = draw(frame_layers(ui, name, clip, layers, frame))
        yield asset(name, image, dict(clip=clip, frame=frame, layers=layers))
    # Three copies of the inset. Use the long first row as a resizable strip.
    lanes = frame_layers(ui, 'recipe rows', item, [22222]*3)
    require(len(lanes) == 27, 'Review recipe rows')
    yield asset('lane', draw(lanes[:9]), dict(clip=item, frame=0, layer=22222, instance=0))

    # The authored height is smaller than the fixed top and bottom combined.
    # Stretch horizontally, then scale the complete button down vertically.
    yield from short_button(ui, draw, asset, actions[0]['id'], 4073, 'recipe-action')


def short_button(ui, draw, asset, action, grid, name):
    clip = ui.clip(action)
    slot, transform, tint = clip['frames'][0][0]
    require(clip['children'][slot] == grid, 'Review recipe action background')
    f, table = ui.clips[grid]
    shape, = f.values(table, 5, 'H')
    commands = list(ui.commands(shape))
    matrix = ui.matrix(clip['bank'], transform)
    height = matrix[1, 1]
    require(0 < height < 1, 'Review recipe action scale')
    matrix[1, 1] = 1
    stretch(commands, matrix)
    matrix[1, 1] = height
    color = ui.color(clip['bank'], tint)
    face = draw([(idx, vertices, matrix, color) for idx, vertices in commands])
    yield asset(name, face, dict(clip=action, frame=0, layer=grid))


def cookbook(ui, meta, draw, asset, labels):
    root = ui.exports['army_preset_item_community']
    slots = placements(ui, root)
    meta['cookbook'] = dict(clip=root, slots=slots, guide=labels['TID_BUTTON_GUIDE'])
    for key in ('button_load', 'button_save_army', 'button_share'):
        require(slots[key]['id'] == meta['assets']['recipe-action']['source']['clip'],
                'Review Cookbook buttons')
    yield asset('community', draw(frame_layers(ui, 'community', root, [5965])),
                dict(clip=root, layer=5965))
    for key, bg, emblem in [('event', 22312, 20945), ('creator', 22309, 20943)]:
        clip = slots['header_'+key]['id']
        fields = placements(ui, clip)
        title = ui.text_field(fields['army_title']['id'])
        require(title['font'] == 'Supercell-Magic' and title['fontSize'] == 14,
                'Review Cookbook title')
        for part, layer in [('header', bg), ('icon', emblem)]:
            yield asset('community-'+key+'-'+part, draw(frame_layers(ui, key, clip, [layer])),
                        dict(clip=clip, layer=layer))
    yield from short_button(ui, draw, asset, slots['button_guide']['id'], 4413, 'community-guide')


def shared_army(ui, meta, draw, asset, labels):
    # The single- and multi-row streams share the same button and counter strip.
    layouts = {}
    for pose in ('singlerow', 'multirow'):
        root = ui.exports['iphone_stream_shared_army_' + pose]
        slots = placements(ui, root)
        lane = slots['shared_army']['id']
        contents = placements(ui, lane)
        layouts[pose] = dict(root=root, slots=slots, contents=contents)
        background = contents['background']['id']
        yield asset('shared-'+pose, draw(frame_layers(ui, pose, lane, [background])),
                    dict(clip=lane, layer=background))
    single, double = [row['slots'] for row in layouts.values()]
    for control in ['army_size', 'button_copy_previous']:
        require(single[control]['id'] == double[control]['id'] and
                single[control]['x'] == double[control]['x'], 'Review shared ' + control)
    button = single['button_copy_previous']['id']
    badges = placements(ui, single['army_size']['id'])
    require(list(badges) == ['troops', 'spells', 'siege', 'cc'], 'Review shared capacities')
    for name, layers in [('troops', [20373, 19613]), ('spells', [20373, 19494]),
                         ('siege', [20373, 19614]), ('cc', [20373, 15376])]:
        clip = badges[name]['id']
        badges[name]['amount'] = placements(ui, clip)['amount']
        yield asset('shared-'+name, draw(frame_layers(ui, name, clip, layers)),
                    dict(clip=clip, layers=layers))
    yield asset('shared-copy', draw(frame_layers(ui, 'copy', button, [20258])),
                dict(clip=button, layer=20258))
    cards = {}
    for kind, layer in [('troop', 16025), ('spell', 16026)]:
        clip = ui.exports['army_preset_'+kind]
        cards[kind] = placements(ui, clip)
        yield asset('shared-'+kind, draw(frame_layers(ui, kind, clip, [layer])),
                    dict(clip=clip, layer=layer))
    require(cards['troop'] == cards['spell'], 'Review preset card geometry')
    meta['shared'] = dict(layouts=layouts, capacities=badges, card=cards['troop'],
                          copy=labels['TID_COPY_ACTION_BUTTON'])


def navigation(archive, ui, meta, draw, asset):
    root = ui.exports['training_screen_2025']
    slots = placements(ui, root)
    tabs = [slots[f'tab_{i}'] for i in range(1, 4)]
    poses = ['active', 'inactive']
    titles = ['TID_TRAINING_TAB_TITLE_' + key for key in ('ARMY', 'PRESETS', 'COMMUNITY_PRESETS')]
    texts = archive.read('assets/localization/texts.csv')
    keys = {'TID_BUTTON_GUIDE', *titles, *OVERVIEW_LABELS.values(), *RECIPE_LABELS.values(), 'TID_INFO_ARMY_PRESET_DRAG', 'TID_COPY_ACTION_BUTTON'}
    labels = {row[0]: row[1] for row in decoded_rows(texts) if row and row[0] in keys}
    meta['overviewLabels'] = {k: labels[v] for k, v in OVERVIEW_LABELS.items()}
    for i, tab in enumerate(tabs):
        tab['label'] = labels[titles[i]]
        tab['source'] = 'army_title' if i == 0 else titles[i]
        clip = tab['id']
        require(ui.clip(clip)['labels'] == poses, 'Review Army tab poses')
        tab['title'] = placements(ui, clip)[tab['source']]
    save = placements(ui, tabs[0]['id'])['button_save']
    require('button_save' not in placements(ui, tabs[0]['id'], 1), 'Review Army save visibility')
    upgrade = json.loads((ROOT/'reference/hud/upgrade-window-19.json').read_text())
    close = upgrade['assets']['close']
    require(close['source'] == slots['close_button']['id'] and
            digest((ROOT/'public'/close['path']).read_bytes()) == close['sha256'], 'Review shared close')
    yield from recipe_cards(ui, meta, draw, asset, labels)
    yield from cookbook(ui, meta, draw, asset, labels)
    yield from shared_army(ui, meta, draw, asset, labels)
    meta['navigation'] = dict(root=root, tabs=tabs, save=save, close=slots['close_button'],
                              bounds=slots['bounds']['bounds'], content=slots['content']['bounds'],
                              closePath=close['path'], textsSha256=digest(texts))
    for frame, pose in enumerate(poses):
        layers = [22581 if frame == 0 else 22583, 6347, 6347]
        def face(tab):
            return draw(frame_layers(ui, pose, tab['id'], layers, frame))
        # Both recipe tabs share identical artwork, including the highlight layers.
        recipes = face(tabs[1])
        other = face(tabs[2])
        require(recipes.size == other.size and recipes.tobytes() == other.tobytes(), 'Review recipe tab')
        for index, image in enumerate([face(tabs[0]), recipes]):
            name = ('tab-' if index == 0 else 'recipes-') + pose
            yield asset(name, image, dict(clip=tabs[index]['id'], frame=frame, layers=layers))
    yield asset('save', draw(frame_layers(ui, 'save', save['id'], [13170, 21158])),
                dict(clip=save['id'], frame=0, layers=[13170, 21158]))
    layers = [7922]*6 + [7924, 7923]
    commands = frame_layers(ui, 'header', root, layers)
    wood = draw(commands)
    top = min(extent(command)[0, 1] for command in commands)
    height = round(slots['content']['bounds'][1] - top)
    require(wood.size == (1242, 142) and height == 63, 'Review training header bounds')
    yield asset('header', wood.crop((0, 0, wood.width, height)),
                dict(clip=root, frame=0, layers=layers, height=height))


def castle_plans(archive):
    """Verify the independently pinned recipe and garrison data against this package."""
    sources = {}

    def table(name):
        data = archive.read(f'assets/logic/{name}.csv')
        sources[name] = digest(data)
        return decoded_rows(data)

    catalog = json.loads((ROOT/'reference/army-recipes/catalog.json').read_text())
    codes = json.loads((ROOT/'tests/fixtures/native-army-codes.json').read_text())
    recipes = table('cookbook_armies')
    require({r[recipes[0].index('ArmyType')] for r in recipes[2:]} == {'Event'},
            'Review Cookbook header variants')
    column = recipes[0].index('ArmyCode')
    require({r[0]: r[column] for r in recipes[2:]} == codes and
            sources['cookbook_armies'] == catalog['sources']['logic/cookbook_armies.csv'],
            'Review changed Cookbook codes')
    for name, family, section, base in [
        ('characters', 'troops', 'i', 4000000), ('spells', 'spells', 'd', 26000000)
    ]:
        rows = table(name)
        column = rows[0].index('GlobalID')
        names = {int(r[column])-base: r[0] for r in rows[2:] if r[0] and r[column]}
        for recipe in catalog['recipes']:
            parts = dict(re.findall(r'([hidus])([^hidus]+)', codes[recipe['id']]))
            entries = re.findall(r'(\d+)x(\d+)', parts.get(section, ''))
            units = [[names[int(kind)], int(count)] for count, kind in entries]
            require(units == recipe['castle'][family], 'Review Castle units for '+recipe['id'])
    rows = inherited_levels(records(table('buildings'))['Clan Castle'])
    garrison = json.loads((ROOT/'reference/garrison/catalog.json').read_text())
    levels = garrison['castles']['Clan Castle']
    capacities = [[int(r[k]) for k in ('HousingSpace', 'HousingSpaceAlt', 'HousingSpaceSiege')]
                  for r in rows]
    require(capacities[:len(levels)] == [[r['housing'], r['spellHousing'], r['siegeHousing']]
                                         for r in levels], 'Review supported Castle capacities')
    return dict(sources=sources, codes=len(codes), capacities=capacities)


def overview(ui, layout, meta, draw, asset):
    # Each watermark precedes its own nine-slice recess in the display list.
    # Split the recesses so each lane can scroll without moving its artwork.
    meta['areas'] = {}
    names = ['troops', 'spells', 'siege', 'clan_castle']
    for mode in ('default', 'wide'):
        clip = layout['scroll_areas_'+mode]['id']
        slots = placements(ui, clip)
        meta['areas'][mode] = dict(clip=clip, bounds=slots['bounds']['bounds'],
            **{k: slots[k+'_area']['bounds'] for k in names+['hero']})
        for group in ('spells', 'siege'):
            hint = ui.text_field(slots[OVERVIEW_LABELS[group]]['id'])
            require((hint['font'], hint['fontSize'], hint['fontColor']) ==
                    ('CCBackBeat Light', 16, 0xffab9384), 'Review Army unlock hint')
        for group in ('troops', 'spells', 'siege'):
            prompt = placements(ui, slots['empty_'+group]['id'])[OVERVIEW_LABELS['edit']]
            field = ui.text_field(prompt['id'])
            require((field['font'], field['fontSize'], field['fontColor']) ==
                    ('Supercell-Magic', 13, 0xffab9384), 'Review Army edit prompt')
        layers = frame_layers(ui, mode, clip, [20910, 20911, 20912, 20913]+[22222]*4)
        require(len(layers) == 4+4*9, 'Review Army lane slices')
        for index, name in enumerate(names):
            if mode == 'wide' and name == 'siege':
                continue  # The siege column retains its width.
            start = 4+9*index
            lane = [layers[index], *layers[start:start+9]]
            x0, y0, x1, y1 = slots[name+'_area']['bounds']
            for layer in lane:
                (left, top), (right, bottom) = extent(layer)
                require(left >= x0-6 and right <= x1+6 and top >= y0-6 and bottom <= y1+6,
                        'Review Army lane order')
            key = 'area-'+name.replace('_', '-')+('-wide' if mode == 'wide' else '')
            yield asset(key, draw(lane), dict(clip=clip, watermark=20910+index, frame=22222))
    clip = layout['button_attack']['id']
    layers = [13170, 20907]
    yield asset('attack', draw(frame_layers(ui, 'attack', clip, layers)), dict(clip=clip, layers=layers))
    slots = placements(ui, meta['areas']['default']['clip'])
    for name, layer in [('siege', 20914), ('heroes', 11351)]:
        clip = slots['title_'+name]['id']
        yield asset('title-'+name, draw(frame_layers(ui, name, clip, [layer])), dict(clip=clip, layer=layer))


def overview_items(ui, meta, draw, asset):
    # The editable variants reserve the top right for minus and the lower
    # left for level. The compact training cards use the opposite corners.
    items = {}
    for key, name, layer in [('troop', 'overview_item_troop_2024', 5331),
                             ('spell', 'overview_item_spell_2024', 5370),
                             ('hero', 'overview_item_hero_no_sleep', 5190)]:
        clip = ui.exports[name]
        slots = placements(ui, clip)
        items[key] = dict(export=name, clip=clip, slots=slots)
        yield asset('summary-'+key, draw(frame_layers(ui, key, clip, [layer])),
                    dict(clip=clip, layer=layer))
    # The tall hero slots share a backplate, light rays and lower shading.
    for size in ('small', 'medium'):
        clip = ui.exports['hero_item_'+size]
        slots = placements(ui, clip)
        layers = [22557, 14104, 4621, 22560]
        yield asset('hero-panel-'+size, draw(frame_layers(ui, size, clip, layers)),
                    dict(clip=clip, layers=layers, bounds=slots['bounds']['bounds'],
                         gear=[slots['gear1'], slots['gear2']]))
    meta['overviewItems'] = items
    troop, spell, hero = [v['slots'] for v in items.values()]
    require(troop['level'] == spell['level'] == hero['level'] and
            troop['minus_button'] == spell['minus_button'], 'Review overview badge placement')
    gear = placements(ui, ui.exports['hero_slot_gear'])['slot1']['id']
    tier = placements(ui, gear)['feature_bg']['id']
    require(ui.clip(tier)['labels'] == ['tier1', 'tier2', 'tier3'], 'Review hero gear')
    for frame, (name, layer) in enumerate([('common', 6163), ('epic', 6164), ('legendary', 6165)]):
        yield asset('summary-'+name, draw(frame_layers(ui, name, tier, [layer], frame)),
                    dict(clip=tier, layer=layer, frame=frame))
    for key, clip, layer in [('pet', hero['pet_icon']['id'], 567),
                             ('minus', troop['minus_button']['id'], 21105),
                             ('upgrade', hero['upgrading']['id'], 22085),
                             ('silver', items['troop']['clip'], troop['bg2']['id'])]:
        yield asset('summary-'+key, draw(frame_layers(ui, key, clip, [layer])),
                    dict(clip=clip, layer=layer))


def lineup_geometry(ui, meta, spell):
    """Register the nested icon, counter and controls inside each artwork crop."""
    def crop(name):
        source = meta['assets'][name]['source']
        layers = frame_layers(ui, name, source['clip'], [source['layer']], source.get('frame', 0))
        return pixel_bounds(np.array([extent(layer) for layer in layers]))

    def transform(parent, name):
        clip = ui.clip(parent)
        (slot, t), = [(s, t) for s, t, _ in clip['frames'][0] if clip['names'][s] == name]
        return clip['children'][slot], ui.matrix(clip['bank'], t)

    def place(matrix, bounds):
        require(matrix[0, 1] == matrix[1, 0] == 0, 'Review rotated lineup art')
        return [float(n) for x, y in (bounds[:2], bounds[2:]) for n in (matrix @ [x, y, 1])[:2]]

    def pct(ratio):
        return f'{ratio*100:.5f}'.rstrip('0').rstrip('.') + '%'

    css = ['/* Generated by scripts/import-apk-army.py from sc/ui.sc. */']
    for kind in ('troop', 'spell'):
        name = 'shared-'+kind
        source = meta['assets'][name]['source']
        x, y, right, bottom = crop(name)
        w, h = right-x, bottom-y
        fields = meta['shared']['card']
        badge_id, badge = transform(source['clip'], 'lvlbadge')
        require(ui.clip(badge_id)['children'][0] == 562 and
                ui.text_field(fields['amount']['id'])['fontSize'] == 12, 'Review preset counters')
        css.append(f'.preset-unit-face.{kind} {{')
        css.append(f'  aspect-ratio: {w} / {h};')
        for selector, bounds in [('img', fields['troop_icon']['bounds']),
                                 ('.preset-amount', fields['amount']['bounds']),
                                 ('.preset-level', place(badge, crop('level')))]:
            l, t, r, b = bounds
            css.append(f'  {selector} {{')
            css.append(f'    left: {pct((l-x)/w)};')
            css.append(f'    top: {pct((t-y)/h)};')
            css.append(f'    width: {pct((r-l)/w)};')
            css.append(f'    height: {pct((b-t)/h)};')
            css.append('  }')
        css.append('}')
    items = meta['overviewItems']
    require(crop('summary-troop') == crop('summary-spell') == crop('summary-silver')
            and crop('troop-card') == crop('spell-card'), 'Review lineup backgrounds')
    for name in ('icon', 'lvlbadge', 'minus_button', 'count'):
        first, a = transform(items['troop']['clip'], name)
        second, b = transform(items['spell']['clip'], name)
        require(first == second and np.array_equal(a, b), 'Review shared overview ' + name)
    for selector, parent, frame in [
        ('.army-overview-bar .army-chip:not(.hero)', meta['troop'], 'troop-card'),
        ('.army-overview-bar .army-chip.spell', spell, 'spell-card'),
        ('#drawer .army-summary .army-chip', items['troop']['clip'], 'summary-troop'),
    ]:
        x, y, right, bottom = crop(frame)
        w, h = right-x, bottom-y
        icon, outer = transform(parent, 'icon')
        field, inner = transform(icon, '')
        image = place(outer @ inner, ui.text_field(field)['bounds'])
        badge, matrix = transform(parent, 'lvlbadge')
        require(badge == meta['assets']['level']['source']['clip'], 'Review lineup badge')
        level = place(matrix, crop('level'))
        grouped = frame == 'summary-troop'
        count = placements(ui, parent)['count' if grouped else 'troop_donate_count']['bounds']
        css.append(f"""{selector} {{
  --art-ratio: {w} / {h};
  img {{
    left: {pct((image[0]-x)/w)};
    top: {pct((image[1]-y)/h)};
    width: {pct((image[2]-image[0])/w)};
    height: {pct((image[3]-image[1])/h)};
  }}
  small {{
    left: {pct(((level[0]+level[2])/2-x)/w)};
    top: {pct(((level[1]+level[3])/2-y)/h)};
    width: {pct((level[2]-level[0])/w)};
  }}
  b {{
    left: {pct((count[0]-x)/w)};
    top: {pct(((count[1]+count[3])/2-y)/h)};
  }}""")
        if grouped:
            _, matrix = transform(parent, 'minus_button')
            l, t, r, b = place(matrix, crop('summary-minus'))
            css.append(f"""  .army-chip-minus {{
    left: {pct(((l+r)/2-x)/w)};
    top: {pct(((t+b)/2-y)/h)};
    width: {pct((r-l)/w)};
    aspect-ratio: {r-l:g} / {b-t:g};
  }}""")
        css.append('}')
    hero = items['hero']['clip']
    x, y, r, b = crop('summary-hero')
    w, h = r-x, b-y
    pet, pet_matrix = transform(hero, 'pet_icon')
    _, level_matrix = transform(hero, 'lvlbadge')
    _, upgrade_matrix = transform(hero, 'upgrading')
    frame = crop('summary-pet')
    bounds = placements(ui, pet)['pet_icon_bounds']['bounds']
    gear = ui.exports['hero_slot_gear']
    slot, first = transform(gear, 'slot1')
    second_slot, second = transform(gear, 'slot2')
    tier, bg = transform(slot, 'feature_bg')
    require(slot == second_slot and first[1, 2] < second[1, 2]
            and tier == meta['assets']['summary-common']['source']['clip'],
            'Review equipment slots')
    gl, gt, gr, gb = place(bg, crop('summary-common'))
    css.append('#drawer .summary-hero {')
    for selector, box, base in [
        ('.summary-portrait > img', items['hero']['slots']['icon']['bounds'], (x, y, w, h)),
        ('.summary-portrait b', place(level_matrix, crop('hero-level')), (x, y, w, h)),
        ('.summary-pet', place(pet_matrix, frame), (x, y, w, h)),
        ('.summary-pet img', bounds, (frame[0], frame[1], frame[2]-frame[0], frame[3]-frame[1])),
        ('&.upgrading .summary-portrait::after', place(upgrade_matrix, crop('summary-upgrade')), (x, y, w, h)),
        ('.summary-gear img', placements(ui, slot)['icon']['bounds'], (gl, gt, gr-gl, gb-gt)),
    ]:
        l, t, right, bottom = box
        left, top, width, height = base
        # Anchor the upgrade marker to the right so its readable minimum stays inside.
        horizontal = (f'right: {pct((left+width-right)/width)}' if 'upgrading' in selector
                      else f'left: {pct((l-left)/width)}')
        css.append(f"""  {selector} {{
    {horizontal};
    top: {pct((t-top)/height)};
    width: {pct((right-l)/width)};
    height: {pct((bottom-t)/height)};
  }}""")
    css.append('}')
    return ROOT/'src/ui/lineup-geometry.css', ('\n'.join(css)+'\n').encode()


def generate(archive):
    _, data = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(data)
    root = ui.exports['content_army_2025']
    layout = placements(ui, root)
    normal = placements(ui, layout['scroll_areas_default']['id'])
    wide = placements(ui, layout['scroll_areas_wide']['id'])
    names = ('title_troops', 'title_spells', 'trash_troops')
    controls = {name: normal[name]['id'] for name in names}
    require(all(wide[name]['id'] == controls[name] for name in names), 'Review wide Army controls')
    troop = ui.exports['army_training_troop_2025']
    slots = placements(ui, troop)
    level = slots['lvlbadge']['id']
    spell = ui.exports['previous_army_spell']
    require(placements(ui, spell)['lvlbadge']['id'] == level, 'Review spell badge')
    spells = controls['title_spells']
    info = placements(ui, ui.exports['train_item_new'])['info_button']['id']
    meta = dict(displaySha256=digest(data), overview=root, controls=controls,
                troop=troop, slots=slots, textures={}, assets={})
    draw, asset = ui_renderer(archive, ui, meta, 'army')
    # Only the static badge states. The highlighted states include additive effects.
    for name, clip, layer, pose in [
        ('troops', controls['title_troops'], 617, None),
        ('spells', spells, 20716, 'amount'),
        ('clear', controls['trash_troops'], 20917, None),
        ('info', info, 21094, None),
        ('minus', ui.exports['minus_button_troops'], 15993, None),
        ('troop-card', troop, 15354, None),
        ('spell-card', spell, 15971, None),
        ('level', level, 562, 'troop'),
        ('hero-level', level, 5173, 'hero'),
    ]:
        frame = ui.clip(clip)['labels'].index(pose) if pose else 0
        image = draw(frame_layers(ui, name, clip, [layer], frame))
        yield asset(name, image, dict(clip=clip, frame=frame, layer=layer))
    yield from overview(ui, layout, meta, draw, asset)
    yield from overview_items(ui, meta, draw, asset)
    yield from navigation(archive, ui, meta, draw, asset)
    yield lineup_geometry(ui, meta, spell)
    meta['castlePlans'] = castle_plans(archive)
    yield ROOT/'reference/hud/army-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Army export differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data), 'bytes')
