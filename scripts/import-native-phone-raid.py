#!/usr/bin/env python3
"""Export the phone deployment rail and unit-slot faces from the pinned UI scene."""
import argparse
from io import BytesIO

from PIL import Image

from native_art.bundle import ROOT
from native_art.sc6 import require
from native_art.ui_artwork import Artwork


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    check = parser.parse_args().check
    art = Artwork('sc/ui.sc', {'sc/ui.sc': '200abb4f7e79b0cc78b829e891b644d21653168ec4892dc864cb6d81c30109b0'})
    scene = art.scene

    def child(clip, name):
        return next(node['id'] for node in scene.instances(clip, 0) if node['name'] == name)

    menu = scene.exports['iphone5_attack_menu']
    slot = scene.exports['unit_slot']
    # The magnifier and coin are part of the Next face. The translated label
    # and the dynamic search price are separate text nodes in the original.
    next_face = next(node['id'] for node in scene.instances(child(menu, 'next_match'), 0)
                     if node['id'] in scene.shapes)
    faces = {'rail': child(menu, 'item_area_bg'), 'next': next_face,
             'siege': child(slot, 'attack_button_4'), 'selected': child(child(slot, 'highlight'), 'white')}
    faces['hero'] = child(scene.exports['hero_slot'], 'attack_button')
    pet_slot = child(scene.exports['hero_slot_with_pet'], 'pet_icon')
    faces['pet-frame'] = next(node['id'] for node in scene.instances(pet_slot, 0) if node['id'] in scene.shapes)
    fast_forward = child(scene.exports['fast_forward_item'], 'fast_forward_button')
    faces['fast-forward'] = next(node['id'] for node in scene.instances(fast_forward, 0) if node['id'] in scene.shapes)

    def save(name, image):
        encoded = BytesIO()
        image.save(encoded, format='WEBP', lossless=True, method=6)
        target = ROOT / 'public/assets/hud-native' / f'{name}.webp'
        if check:
            require(target.read_bytes() == encoded.getvalue(), f'Phone raid face differs: {name}')
        else:
            target.write_bytes(encoded.getvalue())

    for name, clip in faces.items():
        save(f'raid-{name}', art.sprite(scene.draw_list(clip, 0)))

    # Mirrored end caps and the stretchable center are separate instances.
    end = child(scene.exports['end_battle_item'], 'end_battle')
    pieces = [node['id'] for node in scene.instances(end, 0) if node['id'] in scene.shapes]
    save('raid-end', art.sprite(art.layers(end, pieces)))
    tutorial = child(scene.exports['tutorial_item'], 'disable_tutorial')
    plates = {node['id'] for node in scene.instances(tutorial, 0) if node['id'] in scene.shapes}
    require(plates == {5222, 5223}, 'Exit Tutorial button layers changed')
    save('practice-exit', art.sprite(art.layers(tutorial, plates)))

    # The same black hero badge underlies the Army book and deployment card.
    # Each has a different authored purple overlay clock and alpha timeline.
    book = child(scene.exports['army_training_troop_2025'], 'lvlbadge')
    raid = child(slot, 'lvlbadge')
    labels = scene.clip(raid)['labels']
    normal, = scene.instances(raid, labels.index('hero'))
    save('hero-level', art.sprite(scene.draw_list(normal['id'], 0)))
    for name, clip, fps in [('army', book, 60), ('raid', raid, 24)]:
        frame = scene.clip(clip)['labels'].index('hero_boost')
        layers = list(scene.instances(clip, frame))
        require(all(layer['blend'] == 0 for layer in layers), 'Unexpected hero badge blend')
        pulse = scene.clip(layers[-1]['id'])
        require(pulse['fps'] == fps and len(pulse['frames']) == 30, 'Hero badge clock changed')
        strip = None
        for tick in range(30):
            draws = [draw for layer in layers for draw in scene.draw_list(
                layer['id'], tick, layer['matrix'], layer['color'])]
            badge = art.sprite(draws)
            if strip is None:
                strip = Image.new('RGBA', (badge.width * 30, badge.height))
            strip.paste(badge, (tick * badge.width, 0))
        save(f'{name}-hero-level-boost', strip)


if __name__ == '__main__':
    main()
