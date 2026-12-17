"""Keep Laboratory prices current without changing battle or replay statistics."""
import argparse
import json
from zipfile import ZipFile

from native_art.bundle import ROOT, digest
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, inherited_levels, records

BASE = ROOT / 'reference/troops/catalog.json'
OUTPUT = BASE.with_name('research-19.json')


def generate(archive):
    catalog = json.loads(BASE.read_bytes())
    result = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                  base=catalog['clientVersion'], sources={})
    for table, group in [('characters', 'roster'), ('spells', 'spellRoster')]:
        source = archive.read(f'assets/logic/{table}.csv')
        result['sources'][table] = digest(source)
        rows = records(decoded_rows(source))
        changes = result[group] = {}
        for name, entry in catalog[group].items():
            if entry.get('superTroop'):
                continue
            current = inherited_levels(rows[name])
            levels = entry['levels']
            require(len(current) >= len(levels), f'Missing {name} levels')
            for index, level in enumerate(levels[1:], 1):
                # The current row sells the next level. Its gate is on the destination row.
                price = current[index - 1]
                target = current[index]
                resource = {'Elixir': 'elixir', 'DarkElixir': 'dark', 'Gold': 'gold'}[
                    price.get('UpgradeResource', 'Elixir')]
                require(level['level'] == index + 1 and level['resource'] == resource and
                        level['laboratory'] == int(target.get('LaboratoryLevel', 0)),
                        f'Review {name} level {index + 1} gate or currency')
                cost = int(price.get('UpgradeCost', 0))
                seconds = int(price.get('UpgradeTimeH', 0))*3600 + int(price.get('UpgradeTimeM', 0))*60
                if (level['cost'], level['seconds']) != (cost, seconds):
                    changes.setdefault(name, {})[index + 1] = dict(cost=cost, seconds=seconds)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        result = generate(archive)
    data = (json.dumps(result, indent=2) + '\n').encode()
    if args.check:
        require(OUTPUT.read_bytes() == data, 'Laboratory research differs from the package')
    else:
        OUTPUT.write_bytes(data)
    for group in ('roster', 'spellRoster'):
        print(group, sum(map(len, result[group].values())), 'updated levels')
