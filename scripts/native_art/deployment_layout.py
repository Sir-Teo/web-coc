"""Register exported card layers and slot text against the painted face."""
import json

import numpy as np

from .bundle import ROOT
from .sc6 import require
from .ui_atlas import extent, frame_layers, pixel_bounds


def crop(draws):
    return list(map(int, pixel_bounds(np.array([extent(d) for d in draws]))))


def placement(ui, clip, name, frame=0):
    layer, = [p for p in ui.instances(clip, frame) if p['name'] == name]
    return layer['matrix']


def project(matrix, bounds):
    require(matrix[0, 1] == matrix[1, 0] == 0, 'Review rotated card layer')
    l, t, r, b = bounds
    return [round(float(v), 4) for x, y in [(l, t), (r, b)] for v in (matrix @ [x, y, 1])[:2]]


def rect(box, parent):
    x, y, right, bottom = parent
    w, h = right - x, bottom - y
    l, t, r, b = box
    return (f'left: {(l-x)*100/w:.4f}%; top: {(t-y)*100/h:.4f}%; '
            f'width: {(r-l)*100/w:.4f}%; height: {(b-t)*100/h:.4f}%;')


def meter_layout(ui, meta, lines):
    # Each exported icon carries its own live health track. Preserve the empty
    # space above the cropped portrait, particularly for Workshop machines.
    track = crop(frame_layers(ui, 'track', 9151, [8738]))
    fill = crop(frame_layers(ui, 'fill', 9151, [9150], len(ui.clip(9151)['frames'])-1))
    meters = meta['meters'] = dict(track=track, fill=fill, portraits={})
    siege = json.loads((ROOT/'reference/hud/siege-controls-19.json').read_bytes())
    require(siege['displaySha256'] == meta['displaySha256'], 'Refresh siege controls first')

    def meter(key, selector, kind, asset):
        source = asset['source']
        clip = source['clip']
        art = crop(frame_layers(ui, key, clip, source['layers']))
        bar = project(placement(ui, clip, kind+'_health_bar'), track)
        require(list(asset['size']) == [art[2]-art[0], art[3]-art[1]], 'Review '+key+' portrait')
        require(np.allclose(np.subtract(bar[2:], bar[:2]), np.subtract(track[2:], track[:2])),
                'Review meter scale')
        meters['portraits'][key] = dict(clip=clip, art=art, bar=bar)
        l, t, r, b = [op(x, y) for op, x, y in zip((min, min, max, max), art, bar)]
        lines.extend([
            f'#deployment-cards {selector} {{',
            f'  --content-w: {r-l:g}; --content-h: {b-t:g};',
            f'  --image-x: {art[0]-l:g}; --image-y: {art[1]-t:g};',
            f'  --image-w: {art[2]-art[0]}; --image-h: {art[3]-art[1]};',
            f'  --meter-x: {bar[0]-l:g}; --meter-y: {bar[1]-t:g};', '}'])

    for key, ability in meta['abilities'].items():
        meter(key, f"[data-deploy-hero='{key}']", 'hero', meta['assets'][ability['asset']])
    for name, controls in siege['machines'].items():
        key = 'skywagon' if name == 'Air Troop Launcher' else name.lower().replace(' ', '')
        meter(key, f"[data-siege-kind='{key}']", 'siege', siege['assets'][controls['release']['asset']])
    w, h = track[2]-track[0], track[3]-track[1]
    # The live width is the HP fraction. Scale it into the track's authored fill region.
    lines += ['#deployment-cards {', f'  --meter-w: {w}; --meter-h: {h};',
              '  .hero-health i {',
              f'    left: {100*(fill[0]-track[0])/w:.4f}%; top: {100*(fill[1]-track[1])/h:.4f}%;',
              f'    height: {100*(fill[3]-fill[1])/h:.4f}%; transform: scaleX({(fill[2]-fill[0])/w:.6f});',
              '  }', '}']


def warden_layout(ui, meta, lines):
    """Register the switch to the card and the locked mode to each portrait."""
    assets = meta['assets']
    for key in ('swap', 'stance'):
        require(assets[key+'-air']['source']['crop'] == assets[key+'-ground']['source']['crop'],
                'Review Warden mode crops')
    face = assets['hero']['source']['crop']
    swap = project(placement(ui, meta['clips']['hero_slot'], 'swap_button'),
                   assets['swap-ground']['source']['crop'])
    emblem = assets['stance-ground']['source']['crop']
    normal = assets['warden']['source']
    art = crop(frame_layers(ui, 'warden', normal['clip'], normal['layers']))
    mode = project(placement(ui, normal['clip'], 'alt_mode'), emblem)
    active = meta['meters']['portraits']['warden']
    ability = project(placement(ui, active['clip'], 'alt_mode'), emblem)
    meta['registration']['warden'] = dict(swap=swap, art=art, mode=mode, ability=ability)

    # The ordinary portrait is contained inside the standard fixed-aspect icon.
    l, t, r, b = meta['slots']['hero_slot']['icon']['bounds']
    scale = min((r-l)/(art[2]-art[0]), (b-t)/(art[3]-art[1]))
    x = (l+r-scale*(art[0]+art[2]))/2
    y = (t+b-scale*(art[1]+art[3]))/2
    box = project(np.array([[scale, 0, x], [0, scale, y]]), mode)
    # Ability cards can be compressed into a second row. Use the portrait's
    # fitted unit in CSS so the emblem follows the art at either aspect.
    x = ability[0] - min(active['art'][0], active['bar'][0])
    y = ability[1] - min(active['art'][1], active['bar'][1])
    lines += [
        '#deployment-cards .warden-slot {',
        '  .warden-stance { '+rect(box, face)+' }',
        "  [data-hero-state='ability-ready'] .warden-stance {",
        f'    left: calc(var(--x) + {x:g} * var(--unit));',
        f'    top: calc(var(--y) + {y:g} * var(--unit));',
        f'    width: calc({ability[2]-ability[0]:g} * var(--unit));',
        f'    height: calc({ability[3]-ability[1]:g} * var(--unit));',
        '  }',
        '  &:has(.warden-swap:not([hidden])) .warden-stance { '+rect(swap, face)+' }',
        '}']


def layout_css(ui, meta):
    slots, clips = meta['slots'], meta['clips']
    face = meta['assets']['unit']['source']['crop']
    sw, sh = meta['assets']['unit']['size']
    require(face == [-40, -52, 40, 54], 'Review card reference area')
    lines = ['/* Generated by scripts/import-apk-deployment.py from sc/ui.sc. */',
             '#deployment-cards, .size-preview {']
    badge = placement(ui, clips['unit_slot'], 'lvlbadge')
    for kind in ('spell', 'siege', 'hero'):
        require(np.array_equal(badge, placement(ui, clips[kind+'_slot'], 'lvlbadge')),
                'Review badge scale')
    for name, field in meta['fields'].items():
        lines.append(f"  --{name}-size: calc(var(--slot-width) * {field['fontSize']} / {sw});")

    def asset_box(key):
        return meta['assets'][key]['source']['crop']

    troop = project(badge, asset_box('level-troop'))
    hero = project(badge, asset_box('level-hero'))
    level = slots['unit_slot']['level']['bounds']
    # pet_icon and hero are siblings. Remove the hero offset before referring to its face.
    pet = np.linalg.inv(placement(ui, clips['hero_slot_with_pet'], 'hero')) @ placement(
        ui, clips['hero_slot_with_pet'], 'pet_icon')
    highlight = placement(ui, ui.exports['unit_highlight'], 'yellow', 1)
    boxes = meta['registration'] = dict(troop=troop, hero=hero,
        pet=project(pet, asset_box('pet')), highlight=project(highlight, asset_box('highlight')))
    lines += [
        '  .deployment-face {',
        '    > img { '+rect(slots['unit_slot']['icon']['bounds'], face)+' }',
        '    .troop-count { '+rect(slots['unit_slot']['text']['bounds'], face)+' }',
        '    .troop-key { '+rect(slots['unit_slot']['hotkey']['bounds'], face)+' }',
        '    .troop-level { '+rect(troop, face)+' }',
        '    .slot-rank { '+rect(level, troop)+' }',
        '    .slot-pet { '+rect(boxes['pet'], face)+' }',
        "    &[data-slot='hero'] .troop-level { "+rect(hero, face)+' }',
        "    &[data-slot='hero'] .slot-rank { "+rect(level, hero)+' }',
    ]
    require(slots['hero_slot']['icon']['bounds'] == slots['unit_slot']['icon']['bounds'],
            'Review normal hero icon')
    for kind in ('spell', 'siege'):
        fields = slots[kind+'_slot']
        for name, selector in [('text', '.troop-count'), ('icon', '> img')]:
            if fields[name]['bounds'] != slots['unit_slot'][name]['bounds']:
                lines.append(f"    &[data-slot='{kind}'] {selector} {{ "+rect(fields[name]['bounds'], face)+' }')
    lines.extend(['  }', '}'])
    for kind, selector in [('hero', "[data-hero-state='ability-ready']"), ('siege', '.siege-release-card')]:
        active = asset_box(kind+'-active')
        h = active[3]-active[1]
        l, t, r, b = slots[kind+'_slot']['icon_ability']['bounds']
        x, y = (l+r)/2 - active[0], (t+b)/2 - active[1]
        lines += [
            f"#deployment-cards:not([data-rows='2']) {selector} {{",
            f'  height: calc(var(--slot-height) * {h} / {sh});', '}',
            f'#deployment-cards {selector} .deployment-face {{',
            f'  --center-x: {100*x/sw:.5f}%; --center-y: {100*y/h:.5f}%;',
            f'  --icon-w: {100*(r-l)/sw:.5f}cqw; --icon-h: {100*(b-t)/h:.5f}cqh;',
            '  .troop-level { '+rect(hero if kind == 'hero' else troop, active)+' }',
            '  .troop-key { '+rect(slots['unit_slot']['hotkey']['bounds'], active)+' }',
            '  .slot-pet { '+rect(boxes['pet'], active)+' }', '}']
    lines += [
        '#deployment-cards .troop-card.selected:not(:disabled) .deployment-face::after {',
        '  '+rect(boxes['highlight'], face), '}']
    meter_layout(ui, meta, lines)
    warden_layout(ui, meta, lines)
    return ('\n'.join(lines)+'\n').encode()


def shadow_poses(ui, anim):
    # 5193 is a separate sibling of the scaling face. Its baked alpha is the selected state.
    poses = []
    for i in range(15):
        parts = [p for p in ui.instances(anim, i) if p['id'] == 5193]
        if not parts:
            poses.append([1, 0])
            continue
        layer, = parts
        m = layer['matrix']
        require(m[0, 2] == 0 and m[1, 2] == 33 and m[1, 1] == 1, 'Review selection shadow')
        poses.append([float(m[0, 0]), float(layer['color'][0][3])])
    scale, opacity = poses[9]
    return [[round(x/scale, 5), round(a/opacity, 5)] for x, a in poses]
