#!/usr/bin/env python3
"""Compare runtime upgrade quotes directly to the supplied APK, without regenerating any files."""
import argparse
import json
from pathlib import Path
import subprocess
from zipfile import ZipFile

from native_art.source_csv import decoded_rows, inherited_levels, records


def levels(rows, group):
    # The source row sells the upgrade. Its destination row holds the gate.
    prices = []
    for current, target in zip(rows, rows[1:]):
        resource = current.get('UpgradeResource', 'Elixir')
        price = dict(cost=int(current.get('UpgradeCost', 0)),
                     seconds=int(current.get('UpgradeTimeH', 0))*3600 +
                             int(current.get('UpgradeTimeM', 0))*60,
                     resource={'Elixir': 'elixir', 'DarkElixir': 'dark'}.get(resource, resource))
        if group != 'heroes':
            price['laboratory'] = int(target.get('LaboratoryLevel', 0))
        prices.append(price)
    return dict(upgrades=prices, firstGate=int(rows[0].get('LaboratoryLevel', 0)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    args = parser.parse_args()
    with ZipFile(args.apk) as apk:
        data = {'version': json.loads(apk.read('assets/fingerprint.json'))['version']}
        for group in ('characters', 'spells', 'heroes', 'pets'):
            table = records(decoded_rows(apk.read(f'assets/logic/{group}.csv')))
            data[group] = {name: levels(inherited_levels(rows), group)
                           for name, rows in table.items() if len(rows) > 1}
    subprocess.run(['node', 'scripts/check-upgrade-quotes.mjs'], input=json.dumps(data),
                   text=True, cwd=Path(__file__).resolve().parents[1], check=True)
