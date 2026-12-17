"""Read a post-18.400 equipment record and verify its linked ability."""
import json

from .bundle import ROOT
from .catalog_entry import verified_tables
from .sc6 import require
from .source_csv import inherited_levels


def equipment(archive, name):
    table, profile = verified_tables(archive)
    items = table('character_items')
    index = list(items).index(name)
    original = json.loads((ROOT/'reference/army-codes/index.json').read_bytes())['items']
    require(index >= len(original) and all(
        old == new or (old, new) == ('Piercing Arrow', 'Giant Arrow')
        for old, new in zip(original, items)), 'Review equipment code indices')
    levels = inherited_levels(items[name])
    item = levels[0]
    ability = item['MainAbilities']
    tiers = inherited_levels(table('special_abilities')[ability])
    require(all(r['MainAbilities'] == ability and int(r['Level']) == i and
                1 <= int(r['MainAbilityLevels']) <= len(tiers) and
                r['Claimable'] == 'TRUE' and r.get('Deprecated') != 'TRUE'
                for i, r in enumerate(levels, 1)), 'Review equipment levels')
    return levels, ability, tiers, table, dict(**profile, index=index)
