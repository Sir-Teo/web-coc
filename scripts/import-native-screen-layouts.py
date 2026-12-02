#!/usr/bin/env python3
"""Retain the original starting home, opening missions and named first-frame UI placements."""
import argparse
import json

from native_art.bundle import ROOT, source
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records


# Level files are served alongside the client fingerprint's art and logic files.
HOME = 'level/starting_home.json'
HOME_SHA256 = '047de0e43be1c2e7222f13229e4b05503fff1abba281c924f32bf205c25c7a2f'
SCREENS = {
    'sc/hud.sc': ['hud_button_fight', 'hud_button_home', 'hud_button_train_craft'],
    'sc/map.sc': [
        'attack_menu_2025', 'attack_menu_2025_header', 'attack_menu_2025_footer',
        'content_singleplayer_2025', 'content_practice_2025', 'inactive_hotspot',
        'active_hotspot', 'locked_hotspot', 'locked_hotspot_selected',
    ],
    'sc/shop.sc': [
        'shop', 'shop2', 'iphone_shop2', 'iphone5_shop2', 'shop_category',
        'shop2_item', 'shop2_item_info', 'shop2_item_merge', 'shop_item_red',
    ],
    'sc/ui.sc': [
        'ui_top_left', 'ui_top_right', 'ui_top_right2', 'ui_bottom_right', 'ui_bottom_left',
        'tutorial_friendly', 'tutorial_friendly_scared', 'tutorial_enemy',
        'village_object_info', 'info_screen_new', 'layouts_window', 'layouts_content',
        'iphone_training_screen', 'training_screen_2025', 'content_army_2025', 'army_training_troop_2025',
        'content_army_presets_2025', 'army_preset_item_community', 'army_preset_item_2025', 'army_preset_item_empty_2025',
        'hero_edit_bubble_pets', 'hero_edit_bubble_no_pets', 'hero_edit_assign_slot', 'hero_edit_assign_slot_gear',
        'hero_item_army_preset', 'hero_item_army_preset_pet', 'edit_army_content_2024', 'train_item_2025', 'troop_info',
        'attack_menu', 'attack_confirm', 'ui_top_left_visit', 'ui_top_right_visit',
        'ui_top_right_attack', 'attack_time', 'end_of_battle_screen',
        'end_of_battle_screen_training', 'end_of_replay_screen', 'replay_hud', 'replay_hud_bottom_left',
        'button_replay_pause', 'button_replay_speed',
        'battle_log', 'tab_attack_log', 'battle_log_2025', 'attack_log_item_2025', 'defence_log_item_2025', 'battle_log_2026',
        'settings', 'settings_window', 'settings_content',
        'new_research_screen_2', 'research_content_2', 'window_achievements',
        'starbonus_info_popup', 'treasury_window', 'treasury_resources_content',
        'magic_item_selection', 'pop_up_gem_purchase_new', 'pop_up_merge_confirmation',
        'blacksmith_inventory_popup', 'pet_hero_assign_window_03', 'name_popup',
        'popup_template_buildingblocks', 'pop_up_window_ok_close',
        'ui_top', 'upgrade_window', 'infobubble_builder', 'infobubble_builder_title',
        'infobubble_builder_item', 'infobubble_builder_item_available', 'infobubble_builder_item_free',
    ],
}


def scene_record(sc, path, name):
    clip = sc.clip(sc.exports[name])
    slots = []
    for child, transform, _ in clip['frames'][0]:
        slot = clip['names'][child]
        if not slot:
            continue
        target = clip['children'][child]
        matrix = sc.matrix(clip['bank'], transform)[:2].tolist()
        row = dict(name=slot, child=target, matrix=matrix)
        if target in sc.textfields:
            row['textField'] = sc.text_field(target)
        slots.append(row)
    return dict(file=path, export=name, clip=clip['id'], fps=clip['fps'],
                frames=len(clip['frames']), labels={i: s for i, s in enumerate(clip['labels']) if s},
                firstFrame=slots)


def opening_missions(pins):
    table = records(decoded_rows(source('logic/missions.csv', pins)))
    english = dict(decoded_rows(source('localization/texts.csv', pins))[2:])
    chain = []
    seen = set()
    name = 'step13 show builder menu'
    while name:
        require(name not in seen, 'Cycle in opening mission dependencies')
        seen.add(name)
        rows = table[name]
        for row in rows:
            for key in ('TutorialText', 'ButtonText'):
                if row.get(key):
                    row[key + 'English'] = english[row[key]]
        chain.append(dict(name=name, rows=rows))
        name = rows[0].get('Dependencies')
    return list(reversed(chain))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    pins = {r['path']: r['sha256'] for r in manifest['files']}

    def save(name, content):
        path = ROOT / 'reference/hud' / name
        data = content.encode()
        if check:
            require(path.read_bytes() == data, f'Reference differs: {name}')
        else:
            path.write_bytes(data)

    home = json.loads(source(HOME, {HOME: HOME_SHA256}))
    active_home = {key: home[key] for key in ('buildings', 'obstacles', 'decos', 'traps', 'active_layout')}
    save('starting-home.json', json.dumps(active_home, indent=2) + '\n')
    save('opening-missions.json', json.dumps(opening_missions(pins), indent=2) + '\n')

    layouts = []
    for path, names in SCREENS.items():
        sc = SC6(source(path, pins), max_decompressed_bytes=512 * 1024**2)
        layouts.extend(scene_record(sc, path, name) for name in names)
    save('screen-layouts.jsonl', ''.join(json.dumps(r, separators=(',', ':')) + '\n' for r in layouts))


if __name__ == '__main__':
    main()
