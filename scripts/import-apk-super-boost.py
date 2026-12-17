"""Extract the Super Troop purchase choices and their common dialog artwork."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import frame_layers, ui_renderer


def extract(apk):
    _, display = attachment_source(apk, 'sc/ui.sc')
    ui = SC6(display)
    loc = apk.read('assets/localization/texts.csv')
    texts = {r[0]: r[1] for r in decoded_rows(loc)[2:] if len(r) > 1}
    data = apk.read('assets/logic/super_licences.csv')
    terms = {name: dict(hours=int(row[0]['DurationH']), price=int(row[0]['ResourceCost']),
                        resource=row[0]['Resource']) for name, row in records(decoded_rows(data)).items()}
    require(all(t['resource'] == 'DarkElixir' for t in terms.values()), 'Check payment types')
    model = dict(version=json.loads(apk.read('assets/fingerprint.json'))['version'],
                 display=digest(display), language=digest(loc), licenses=digest(data),
                 texts={key: texts['TID_CONFIRM_SUPER_TROOP_' + key] for key in
                        ['PURCHASE_TITLE', 'PURCHASE_TEXT', 'CANCEL_TITLE', 'CANCEL_TEXT']},
                 terms=terms, dialogs={}, assets={}, textures={})
    draw, asset = ui_renderer(apk, ui, model, 'super-boost')
    frame = [12292, 7540, 4377, 8665, 8665, 12027, 12308]
    common = None
    for role, suffix in [('dark', ''), ('potion', '_booster'), ('both', '_booster_elixir')]:
        name = 'pop_up_super_troop_purchase' + suffix
        clip = ui.exports[name]
        slots = placements(ui, clip)
        model['dialogs'][role] = dict(export=name, clip=clip, slots=slots)
        scene = ui.clip(clip)
        transforms = [(scene['children'][i], transform, tint) for i, transform, tint in
                      scene['frames'][0] if scene['children'][i] in frame]
        require(common is None or common == transforms, 'Check dialog backgrounds')
        common = transforms
    buttons = model['dialogs']['both']['slots']
    for role, slot, layers in [('panel', None, frame), ('dark', 'button', [4376, 4377]),
                               ('potion', 'button_booster', [8671, 4377])]:
        clip = buttons[slot]['id'] if slot else model['dialogs']['both']['clip']
        if slot:
            require(clip == model['dialogs'][role]['slots']['button']['id'], 'Check payment art')
        path, png = asset(role, draw(frame_layers(ui, role, clip, layers)),
                          dict(clip=clip, layers=layers))
        if role == 'potion':
            previous = 'assets/hud-native/v19/potion-button.png'
            require((ROOT / 'public' / previous).read_bytes() == png, 'Check shared potion art')
            model['assets'][role]['path'] = previous
        else:
            yield path, png
    yield ROOT / 'reference/hud/super-boost-19.json', (json.dumps(model, indent=2) + '\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, contents in extract(archive):
            if args.check:
                require(path.read_bytes() == contents, 'Different ' + path.name)
            else:
                path.write_bytes(contents)
            print(path.name, len(contents))
