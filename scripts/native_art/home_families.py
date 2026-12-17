"""Resolve APK names, web building keys and playable levels for Home Village imports."""
import json

from .bundle import ROOT
from .sc6 import require


def home_families(pins):
    families = json.loads((ROOT / 'reference/full-client/progression.json').read_bytes())['buildings']
    families['eagleartillery'] = families.pop('eagle')
    families['helperhut'] = dict(name='Helper Hut', levels=[dict(townhall=9)])
    families['craftingstation'] = dict(name='Crafting Station', levels=[dict(townhall=17)])
    additions = json.loads((ROOT / 'reference/full-client/home-19.json').read_bytes())
    require(all(additions['sources'][path] == pins[path] for path in
                ('logic/buildings.csv', 'logic/traps.csv', 'logic/townhall_levels.csv')),
            'Refresh the Town Hall expansion first')
    for kind, entry in additions['levels'].items():
        family = families.setdefault(kind, dict(name=entry['name'], levels=[]))
        require(family['name'] == entry['name'] and len(family['levels']) + 1 == entry['level'],
                'Noncontiguous expansion for ' + kind)
        family['levels'].append(entry)
    for kind, family in additions['families'].items():
        require(kind not in families, 'Duplicate family ' + kind)
        families[kind] = family
    return families
