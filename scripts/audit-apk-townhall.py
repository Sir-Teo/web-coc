#!/usr/bin/env python3
"""Build a local, self-contained comparison for a Home Village tier."""
import argparse
from base64 import b64encode
from html import escape
from io import BytesIO
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.static_icon import IconTextures, static_pose


def report(archive, tier):
    def table(name):
        return records(decoded_rows(archive.read('assets/logic/' + name + '.csv')))

    halls = table('townhall_levels')
    current = tier - 1
    require(1 <= current < len(halls), 'Expected an available tier above Town Hall 1')
    before, after = inherited_levels([halls[str(i)][0] for i in range(1, tier+1)])[-2:]
    buildings = {**table('buildings'), **table('traps')}
    labels = {r[0]: r[1] for r in decoded_rows(archive.read('assets/localization/texts.csv'))[2:]
              if len(r) > 1}
    version = json.loads(archive.read('assets/fingerprint.json'))['version']
    sheet = 'sc/buildings.sc'
    scene = SC6(attachment_source(archive, sheet)[1])
    textures = IconTextures(archive, scene, dict(textures={}))
    cards = []
    def slots(row, key):
        return 1 if key == 'Town Hall' else int(row.get(key, 0))

    for key, rows in buildings.items():
        old, new = slots(before, key), slots(after, key)
        if not new:
            continue
        for i, row in enumerate(inherited_levels(rows), 1):
            if key == 'Town Hall':
                if i != tier:
                    continue
            elif int(row['TownHallLevel']) != tier and not (old == 0 and i == 1):
                continue
            export = row['ExportName']
            require(row['SWF'] == sheet, 'Review scene for ' + key)
            # Composite additive highlights against the final white card.
            # Their black source pixels otherwise obscure the page behind a PNG.
            image, _ = static_pose(scene, export, textures, 144, background=1)
            png = BytesIO()
            image.save(png, format='PNG')
            src = 'data:image/png;base64,' + b64encode(png.getvalue()).decode()
            title = escape(labels[row['TID']])
            cost = int(row['BuildCost'])
            price = f"{cost:,} {row['BuildResource'].replace('DarkElixir', 'Dark Elixir')}" if cost else 'Free'
            time = ' '.join(f"{row['BuildTime'+u]}{u.lower()}" for u in 'DHMS'
                            if int(row.get('BuildTime'+u, 0))) or 'Instant'
            # Merge inputs and weapon links do not carry into later rows.
            merge = rows[i-1].get('MergeRequirement', '')
            inputs = ' + '.join(f'{name} L{level}' for name, level, _ in
                                (part.split(':') for part in merge.split(';') if part))
            note = f'<b>Merge {escape(inputs)}</b>' if inputs else ''
            if row.get('HousesGuardians') == 'TRUE':
                note += '<b>Houses Guardians</b>'
            count = (f'{old} → ' if old != new else '') + f'{new} slot' + ('s' if new != 1 else '')
            group = 0 if key == 'Town Hall' else 1 if not old else 2 if old != new else 3
            cards.append((group, title, i, f"""
<article><img alt="" src="{src}"><div><small>Level {i} · {count}</small>
<h2>{title}</h2><strong>{price}</strong><p>{time}</p>{note}</div>
<code>{escape(export)}</code></article>"""))
    content = ''.join(card for *_, card in sorted(cards))
    return f"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Town Hall {tier} · APK {escape(version)}</title>
<style>
body{{margin:3vw auto;padding:0 3vw;max-width:1200px;background:#f5f2ea;color:#26251e;font:16px/1.4 system-ui}}
main{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(335px,100%),1fr));gap:14px}}
article{{border:1px solid #dfd8ca;border-radius:14px;background:white;padding:16px;display:grid;
grid-template-columns:31% 1fr;align-items:center;gap:10px}}
img{{width:100%}}h1,h2,p{{margin:0}}h2{{font-size:1.15rem;margin-bottom:8px}}
strong,small{{color:#23596c}}b{{display:block;color:#8b481b;font-size:.9rem}}
code{{grid-column:span 2;overflow-wrap:anywhere;color:#6d675a;font-size:12px}}
header p{{max-width:76ch;margin:10px 0 22px}}
</style><header><small>APK {escape(version)} · HOME VILLAGE</small>
<h1>Town Hall {current} → {tier}</h1>
<p>New building and trap levels and first placements in the package. Slot counts precede merges.
Artwork shows the first pose from {sheet}. These source records do not indicate whether the web game supports a particular upgrade.</p>
</header><main>{content}</main></html>"""


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--tier', type=int, default=19)
    args = parser.parse_args()
    target = ROOT/'output/menu-evidence'/f'townhall-{args.tier}-source.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(args.apk) as archive:
        target.write_text(report(archive, args.tier), encoding='utf8')
    print(target)
