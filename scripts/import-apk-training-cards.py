"""Read layered Army training buttons from the supplied UI attachment."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.ui_atlas import frame_layers, ui_renderer


def extract(apk):
    _, display = attachment_source(apk, 'sc/ui.sc')
    ui = SC6(display)
    meta = dict(version=json.loads(apk.read('assets/fingerprint.json'))['version'],
                display=digest(display), cards={}, assets={}, textures={})
    draw, asset = ui_renderer(apk, ui, meta, 'training')
    for key, name in [('troop', 'train_item_2025'), ('spell', 'train_item_new_spell'),
                      ('siege', 'train_item_siege_2025')]:
        clip = ui.exports[name]
        slots = placements(ui, clip)
        require(slots['lvlbadge']['id'] == 8084, 'Review level badge')
        meta['cards'][key] = dict(export=name, clip=clip, slots=slots)
    troop, spell, siege = meta['cards'].values()
    slots = troop['slots']
    require(slots['info_button']['id'] == siege['slots']['info_button']['id'] and
            slots['level'] == spell['slots']['level'], 'Review control alignment')
    # Keep the housing strip above the live portrait. For siege, the tray
    # is wider and the capacity glyph has its own placement.
    for key, clip, layers in [
        ('blue', troop['clip'], [12192]),
        ('silver', troop['clip'], [22497]),
        ('red', slots['bg3']['id'], [21099, 22077]),
        ('troop-cost', troop['clip'], [21089, 21101]),
        ('spell', spell['clip'], [18702]),
        ('spell-cost', spell['clip'], [21089, 21090]),
        ('siege', siege['clip'], [21096]),
        ('siege-cost', siege['clip'], [21097, 21098]),
        ('info', slots['info_button']['id'], [16029]),
        ('timer', slots['boost']['id'], [21091]),
    ]:
        image = draw(frame_layers(ui, key, clip, layers))
        yield asset(key, image, dict(clip=clip, layers=layers))
    yield ROOT/'reference/hud/training-cards-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, content in extract(archive):
            if args.check:
                require(path.read_bytes() == content, 'Different ' + path.name)
            else:
                path.write_bytes(content)
            print(path.name, len(content))
